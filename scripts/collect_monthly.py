#!/usr/bin/env python3
"""Collect candidate metadata, never publish studies. Standard library only."""
from __future__ import annotations
import argparse
import calendar
from collections import Counter
from datetime import date, datetime, timedelta, timezone
import csv
import hashlib
import io
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from ingestion import atomic_write, fetch_json, normalize_doi, plain, read_json
from deduplication import annotate_queue

CROSSREF_QUERIES = ['favela', 'favelas', 'aglomerados subnormais', 'comunidades urbanas',
                    'slum', 'slums', 'informal settlements', 'Paraisópolis', 'Rocinha', 'Heliópolis',
                    'Maré', 'assentamentos precários']
EPMC_QUERY = '(favela* OR (slum* AND (Brazil OR Brasil)) OR ("informal settlement" AND (Brazil OR Brasil)) OR "aglomerados subnormais" OR Paraisópolis OR Rocinha OR Heliópolis OR "Complexo da Maré" OR "assentamentos precários")'
OPENALEX_QUERIES = ['favela', '(slum OR slums OR "informal settlement" OR "informal settlements") AND (Brazil OR Brasil OR "Rio de Janeiro" OR "São Paulo" OR Salvador)',
                    'Paraisópolis', 'Rocinha', 'Heliópolis', '"Complexo da Maré"', '"assentamentos precários"', '"aglomerados subnormais"']


def now():
    return datetime.now(timezone.utc).isoformat(timespec='seconds').replace('+00:00', 'Z')


def month_window(month=None, today=None):
    today = date.fromisoformat(today) if isinstance(today, str) else today or date.today()
    if month is None or month == '':
        month = (today.replace(day=1) - timedelta(days=1)).strftime('%Y-%m')
    if not isinstance(month, str) or not re.fullmatch(r'20\d\d-(0[1-9]|1[0-2])', month):
        raise ValueError('Mês deve ser YYYY-MM')
    start = date.fromisoformat(month + '-01')
    end = start.replace(day=calendar.monthrange(start.year, start.month)[1])
    if start.year < 2017 or end >= today.replace(day=1):
        raise ValueError('Escolha um mês encerrado desde 2017')
    return {'month': month, 'publication_from': '2017-01-01', 'publication_until': end.isoformat(),
            'index_from': (start - timedelta(days=90)).isoformat(), 'index_until': today.isoformat(),
            'lookback_days': 90, 'target_month_start': start.isoformat()}


def init_report(report, source, query):
    report.update(source=source, query=query, started_at=now(), pages=0, rows_seen=0,
                  reported_total=None, status='running', page_receipts=[])


def page_signature(rows):
    identifiers = [r.get('DOI') or r.get('id') or r.get('doi') or r for r in rows]
    return hashlib.sha256(json.dumps(identifiers, sort_keys=True).encode()).hexdigest()


def crossref_pages(query, window, report, *, fetch=fetch_json, page_size=1000, max_pages=10000):
    init_report(report, 'Crossref', query)
    cursor = '*'
    seen = set()
    filters = ','.join(['from-index-date:' + window['index_from'], 'until-index-date:' + window['index_until'],
                        'from-pub-date:' + window['publication_from'], 'until-pub-date:' + window['publication_until']])
    try:
        while True:
            # Free-text terms are not a reliable Boolean AND in Crossref. Avoid
            # country/stopword combinations that expand to unrelated literature.
            # OpenAlex and Europe PMC supply complementary abstract searches.
            url = 'https://api.crossref.org/works?' + urlencode({'query.title': query, 'filter': filters, 'rows': page_size, 'cursor': cursor,
                  'select': 'DOI,title,author,issued,published-print,published-online,type,abstract,URL'})
            if report['pages'] == 0:
                report['first_url'] = url
            data = fetch(url)
            message = data.get('message', {})
            rows = message.get('items')
            if not isinstance(rows, list) or not isinstance(message.get('total-results'), int):
                raise ValueError('Resposta Crossref malformada')
            report['reported_total'] = message['total-results']
            report['pages'] += 1
            report['rows_seen'] += len(rows)
            report['page_receipts'].append({'page': report['pages'], 'received': len(rows),
                                            'cursor_sha256': hashlib.sha256(cursor.encode()).hexdigest()})
            signature = page_signature(rows)
            if rows and signature in seen:
                raise ValueError('Página Crossref repetida; rodada incompleta')
            seen.add(signature)
            yield from rows
            if len(rows) < page_size or report['rows_seen'] >= report['reported_total']:
                report['status'] = 'complete'
                break
            following = message.get('next-cursor')
            # Crossref may return the same opaque cursor for successive pages. Detect
            # repeated page content, not cursor equality, to avoid silent truncation.
            if not following:
                raise ValueError('Paginação Crossref não avançou; rodada incompleta')
            cursor = following
            if report['pages'] >= max_pages:
                raise ValueError('Limite operacional de páginas atingido; executar recuperação')
    except (ValueError, OSError, KeyError, TypeError) as exc:
        report['status'] = 'partial'
        report['error'] = str(exc)[:400]
    finally:
        report['finished_at'] = now()


def europepmc_pages(query, window, report, *, fetch=fetch_json, page_size=1000, max_pages=10000):
    query = f'({query}) AND FIRST_IDATE:[{window["index_from"]} TO {window["index_until"]}] AND FIRST_PDATE:[{window["publication_from"]} TO {window["publication_until"]}]'
    init_report(report, 'Europe PMC', query)
    cursor, seen, seen_pages = '*', set(), set()
    try:
        while True:
            url = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?' + urlencode({'query': query, 'format': 'json', 'resultType': 'lite', 'pageSize': page_size, 'cursorMark': cursor})
            if report['pages'] == 0:
                report['first_url'] = url
            data = fetch(url)
            rows = data.get('resultList', {}).get('result')
            if not isinstance(rows, list) or not isinstance(data.get('hitCount'), int):
                raise ValueError('Resposta Europe PMC malformada')
            report['reported_total'] = data['hitCount']
            report['pages'] += 1
            report['rows_seen'] += len(rows)
            report['page_receipts'].append({'page': report['pages'], 'received': len(rows),
                                            'cursor_sha256': hashlib.sha256(cursor.encode()).hexdigest()})
            signature = page_signature(rows)
            if rows and signature in seen_pages:
                raise ValueError('Página Europe PMC repetida; rodada incompleta')
            seen_pages.add(signature)
            yield from rows
            if len(rows) < page_size or report['rows_seen'] >= report['reported_total']:
                report['status'] = 'complete'
                break
            following = data.get('nextCursorMark')
            if not following or following == cursor or following in seen:
                raise ValueError('Paginação Europe PMC não avançou; rodada incompleta')
            seen.add(cursor)
            cursor = following
            if report['pages'] >= max_pages:
                raise ValueError('Limite operacional de páginas atingido; executar recuperação')
    except (ValueError, OSError, KeyError, TypeError) as exc:
        report['status'] = 'partial'
        report['error'] = str(exc)[:400]
    finally:
        report['finished_at'] = now()


def openalex_pages(query, window, report, *, fetch=fetch_json, page_size=200, max_pages=10000):
    """Public page pagination; split by publication year above the 10k ceiling.

    Updated-date/cursor access may require a key. Revisit 2017..target month to
    catch delayed indexing without credentials. A quota failure remains partial.
    """
    init_report(report, 'OpenAlex', query)
    report['retrieval_policy'] = 'Revisita 2017 até o mês-alvo; busca em título/resumo; paginação pública sem chave'
    partitions = [(window['publication_from'], window['publication_until'])]
    partition_index = 0
    try:
        while partition_index < len(partitions):
            start, end = partitions[partition_index]
            page, partition_seen, seen_pages = 1, 0, set()
            while True:
                filters = f'from_publication_date:{start},to_publication_date:{end},title_and_abstract.search:{query}'
                url = 'https://api.openalex.org/works?' + urlencode({'filter': filters, 'per-page': page_size, 'page': page,
                      'select': 'id,doi,title,publication_year,authorships', 'sort': 'publication_date:desc'})
                if report['pages'] == 0:
                    report['first_url'] = url
                data = fetch(url)
                rows, total = data.get('results'), data.get('meta', {}).get('count')
                if not isinstance(rows, list) or not isinstance(total, int):
                    raise ValueError('Resposta OpenAlex malformada')
                report['pages'] += 1
                report['page_receipts'].append({'page': page, 'received': len(rows), 'publication_from': start, 'publication_until': end})
                if report['reported_total'] is None:
                    report['reported_total'] = total
                if total > 10000:
                    first_year, last_year = int(start[:4]), int(end[:4])
                    if first_year == last_year:
                        raise ValueError('Partição anual OpenAlex excede 10.000; requer recuperação por intervalos menores')
                    partitions = [(f'{y}-01-01', min(f'{y}-12-31', end)) for y in range(first_year, last_year + 1)]
                    report['partitions'] = [{'from': a, 'until': b} for a, b in partitions]
                    partition_index = -1
                    break
                report['rows_seen'] += len(rows)
                partition_seen += len(rows)
                signature = page_signature(rows)
                if rows and signature in seen_pages:
                    raise ValueError('Página OpenAlex repetida; rodada incompleta')
                seen_pages.add(signature)
                yield from rows
                if len(rows) < page_size or partition_seen >= total:
                    break
                if report['pages'] >= max_pages:
                    raise ValueError('Limite operacional de páginas atingido; executar recuperação')
                page += 1
            partition_index += 1
        report['status'] = 'complete'
    except (ValueError, OSError, KeyError, TypeError) as exc:
        report['status'] = 'partial'
        report['error'] = str(exc)[:400]
    finally:
        report['finished_at'] = now()


def candidate(row, source, query_id):
    doi = normalize_doi(row.get('DOI') or row.get('doi'))
    if source == 'Crossref':
        title = plain((row.get('title') or [''])[0])
        authors = [plain(a.get('name') or ' '.join(filter(None, [a.get('given'), a.get('family')]))) for a in row.get('author', [])]
        year = None
        for field in ('published-print', 'published', 'issued', 'published-online'):
            parts = row.get(field, {}).get('date-parts', [[]])
            if parts and parts[0]:
                year = parts[0][0]
                break
        # Used transiently for retrieval relevance; never exported or republished.
        searchable = (title + ' ' + plain(row.get('abstract', ''))).casefold()
    elif source == 'Europe PMC':
        title = plain(row.get('title', ''))
        authors = [plain(row.get('authorString', ''))]
        try:
            year = int(row.get('pubYear'))
        except (TypeError, ValueError):
            year = None
        searchable = title.casefold()
    else:
        title = plain(row.get('title', ''))
        authors = [plain(a.get('author', {}).get('display_name', '')) for a in row.get('authorships', [])]
        year = row.get('publication_year')
        searchable = title.casefold()
    if not title:
        raise ValueError('Título ausente')
    relevant = bool(re.search(r'favela|aglomerad.{0,4} subnorma|comunidad.{0,4} urban|slum|informal settlement|assentamento.{0,4} (informa|prec)|parais[oó]polis|rocinha|heli[oó]polis|complexo da mar[eé]', searchable))
    if source == 'Crossref' and not relevant:
        return None
    return {'doi': doi, 'title': title[:1500], 'authors': [a[:250] for a in authors if a][:200],
            'year': year, 'original_url': 'https://doi.org/' + doi, 'status': 'pending',
            'sources': [source], 'query_ids': [query_id], 'first_seen_at': now(),
            'curation_required': ['correspondência DOI/título/autoria/ano', 'elegibilidade Brasil/favelas',
                                  'síntese própria e nível de leitura', 'vínculos territoriais com evidência']}


def merge_queue(previous, candidates, run, published, *, elsewhere=None, references=()):
    """Union with old queue. Failed or repeated collection never truncates it."""
    elsewhere = elsewhere or set()
    current = {normalize_doi(r['doi']): dict(r) for r in previous.get('candidates', [])}
    for item in candidates:
        doi = normalize_doi(item['doi'])
        if doi in published or (doi in elsewhere and doi not in current):
            continue
        if doi in current:
            for key in ('sources', 'query_ids'):
                current[doi][key] = sorted(set(current[doi].get(key, []) + item.get(key, [])))
        else:
            current[doi] = dict(item)
    for doi in current.keys() & published:
        current[doi]['status'] = 'already_in_atlas'
    runs = list(previous.get('runs', []))
    if not runs or runs[-1] != run:
        runs.append(run)
    return {**previous, 'schema_version': 1, 'kind': 'candidates_not_approved',
            'candidates': annotate_queue(sorted(current.values(), key=lambda r: r['doi']), references), 'runs': runs,
            'last_run_status': run['status'], 'updated_at': run['finished_at']}


def csv_bytes(queue):
    output = io.StringIO(newline='')
    writer = csv.writer(output)
    writer.writerow(['doi', 'title', 'year', 'original_url', 'status', 'sources'])
    for row in queue['candidates']:
        values = [row['doi'], row['title'], row.get('year') or '', row.get('original_url', ''), row.get('status', 'pending'), '; '.join(row.get('sources', []))]
        writer.writerow(["'" + str(v) if str(v).lstrip().startswith(('=', '+', '-', '@')) else v for v in values])
    return ('\ufeff' + output.getvalue()).encode('utf-8')


def queue_records(root, month, *, queue_dir=None):
    result = []
    for path in sorted((Path(queue_dir) if queue_dir else Path(root) / 'queue').glob('????-??.json')):
        if path.stem != month:
            data = read_json(path)
            result.extend(data.get('candidates', []))
    return result


def queue_history(root, month, *, queue_dir=None):
    return {normalize_doi(row['doi']) for row in queue_records(root, month, queue_dir=queue_dir)}


def collect(root, month=None, *, sources='all', max_pages=10000, query=None, queue_dir=None):
    root = Path(root)
    window = month_window(month)
    month = window['month']
    published_rows = read_json(root / 'studies.json')
    published = {normalize_doi(s['doi']) for s in published_rows if s.get('doi')}
    reference_rows = published_rows + queue_records(root, month)
    elsewhere = queue_history(root, month)
    if queue_dir:
        elsewhere.update(queue_history(root, month, queue_dir=queue_dir))
        reference_rows.extend(queue_records(root, month, queue_dir=queue_dir))
    reports, found, counts = [], {}, Counter()
    run = {'started_at': now(), 'window': window, 'sources': reports, 'collector_version': 1}
    sources_to_run = []
    if sources in ('crossref', 'both', 'all'):
        sources_to_run.extend(('Crossref', q, crossref_pages) for q in ([query] if query else CROSSREF_QUERIES))
    if sources in ('europepmc', 'both', 'all'):
        sources_to_run.append(('Europe PMC', query or EPMC_QUERY, europepmc_pages))
    if sources in ('openalex', 'all'):
        sources_to_run.extend(('OpenAlex', q, openalex_pages) for q in ([query] if query else OPENALEX_QUERIES))
    for index, (source, query_text, iterator) in enumerate(sources_to_run, 1):
        query_id = f'{month}-{source.lower().replace(" ", "-")}-{hashlib.sha256(query_text.encode()).hexdigest()[:10]}'
        report = {'query_id': query_id}
        reports.append(report)
        for row in iterator(query_text, window, report, max_pages=max_pages):
            counts['retrieved'] += 1
            try:
                item = candidate(row, source, query_id)
            except (ValueError, TypeError, KeyError):
                counts['no_valid_doi_or_metadata'] += 1
                continue
            if item is None:
                counts['retrieval_not_eligible_for_queue'] += 1
                continue
            doi = item['doi']
            if doi in published:
                counts['already_in_atlas'] += 1
            elif doi in elsewhere:
                counts['already_in_previous_queue'] += 1
            elif doi in found:
                counts['duplicate_in_run'] += 1
                found[doi]['sources'] = sorted(set(found[doi]['sources'] + item['sources']))
                found[doi]['query_ids'] = sorted(set(found[doi]['query_ids'] + item['query_ids']))
            else:
                found[doi] = item
        print(json.dumps({'source': source, 'query_id': query_id, 'status': report['status'],
                          'pages': report['pages'], 'rows_seen': report['rows_seen']}, ensure_ascii=False), flush=True)
    run.update(finished_at=now(), counts=dict(counts), candidates_found=len(found),
               status='complete' if all(r['status'] == 'complete' for r in reports) else 'partial')
    previous_path = (Path(queue_dir) if queue_dir else root / 'queue') / (month + '.json')
    previous = read_json(previous_path) if previous_path.exists() else {'month': month, 'candidates': [], 'runs': []}
    return merge_queue(previous, list(found.values()), run, published, elsewhere=elsewhere, references=reference_rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--month', help='mês encerrado YYYY-MM; padrão: mês anterior')
    parser.add_argument('--site-root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--output', type=Path, help='diretório de saída; padrão: queue no checkout')
    parser.add_argument('--sources', choices=['crossref', 'europepmc', 'openalex', 'both', 'all'], default='all')
    parser.add_argument('--query', help='consulta única para recuperação ou diagnóstico auditável')
    parser.add_argument('--max-pages', type=int, default=10000, help='limite operacional; se atingido, status partial')
    args = parser.parse_args()
    if not 1 <= args.max_pages <= 10000:
        raise ValueError('Limite de páginas inválido')
    output = args.output or args.site_root / 'queue'
    result = collect(args.site_root, args.month, sources=args.sources, max_pages=args.max_pages, query=args.query, queue_dir=output)
    atomic_write(output / (result['month'] + '.json'), result)
    atomic_write(output / (result['month'] + '.csv'), csv_bytes(result))
    print(json.dumps({'month': result['month'], 'status': result['last_run_status'], 'candidates': len(result['candidates'])}, ensure_ascii=False))
    # Partial rounds are intentionally saved, but signalled to the workflow after persistence.


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError) as exc:
        raise SystemExit(f'Coleta não concluída: {exc}')
