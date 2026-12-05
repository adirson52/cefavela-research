#!/usr/bin/env python3
"""Validate curated references. Standard library only; never fetch user URLs.

CLI defaults to validation. --apply is an explicit local curator decision.
The GitHub entry point adds permission and approval checks in curate_issue.py.
"""
from __future__ import annotations
import argparse
from collections import Counter
from datetime import date, datetime, timezone
from difflib import SequenceMatcher
import hashlib
import html
import ipaddress
import json
import os
from pathlib import Path
import re
import tempfile
import time
import unicodedata
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit
from urllib.request import Request, HTTPRedirectHandler, build_opener
from deduplication import possible_versions

REPO = 'adirson52/cefavela-research'
APPROVAL_LABEL = 'curadoria-aprovada'
API_HOSTS = {'api.crossref.org', 'www.ebi.ac.uk', 'api.github.com', 'api.openalex.org'}
READING = {'title': 'Título', 'abstract': 'Resumo', 'full_text': 'Texto integral',
           'methods': 'Métodos', 'repository_record': 'Registro do repositório'}
APPROACHES = {'Quantitativa', 'Qualitativa', 'Métodos mistos', 'Não identificada', 'Não se aplica'}
SCOPES = {'national': 'Nacional', 'regional': 'Regional', 'state': 'Estadual',
          'metropolitan': 'Metropolitana', 'municipality': 'Municipal',
          'fcu': 'FCU específica', 'undetermined': 'Abrangência indeterminada'}
PUBLICATION_TYPES = {'journal-article': 'Artigo científico', 'proceedings-article': 'Trabalho em anais',
                     'book-chapter': 'Capítulo de livro', 'book': 'Livro', 'posted-content': 'Preprint',
                     'dissertation': 'Tese ou dissertação', 'dataset': 'Conjunto de dados',
                     'report': 'Relatório', 'reference-entry': 'Verbete', 'monograph': 'Monografia'}


def text_field(value, name, minimum=1, maximum=2000):
    if not isinstance(value, str) or not minimum <= len(value.strip()) <= maximum:
        raise ValueError(f'{name}: texto obrigatório entre {minimum} e {maximum} caracteres')
    if re.search(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', value):
        raise ValueError(f'{name}: caracteres de controle inválidos')
    return value.strip()


def normalize_doi(value):
    value = text_field(value, 'DOI', 6, 255)
    value = re.sub(r'^https?://(?:dx\.)?doi\.org/', '', value, flags=re.I)
    value = re.sub(r'^doi:\s*', '', value, flags=re.I).lower()
    if not re.fullmatch(r'10\.\d{4,9}/[^\s<>"\\?#]+', value):
        raise ValueError('DOI inválido: informe 10.xxxx/sufixo ou o link doi.org')
    return value


def safe_url(value):
    value = text_field(value, 'URL', 9, 2000)
    if re.search(r'[\s\\<>"\x00-\x1f]', value):
        raise ValueError('URL contém caracteres inválidos')
    p = urlsplit(value)
    try:
        host = (p.hostname or '').encode('idna').decode('ascii').lower().rstrip('.')
        port = p.port
    except (ValueError, UnicodeError) as exc:
        raise ValueError('URL inválida') from exc
    if p.scheme != 'https' or p.username is not None or p.password is not None or port not in (None, 443):
        raise ValueError('URL deve ser HTTPS, sem credenciais e sem porta alternativa')
    if not host or host in {'localhost', 'localhost.localdomain'} or host.endswith(('.local', '.internal', '.localhost', '.test', '.invalid', '.example')):
        raise ValueError('URL deve apontar para um domínio público')
    try:
        ip = ipaddress.ip_address(host)
    except ValueError:
        if '.' not in host or not re.fullmatch(r'[a-z0-9.-]+', host) or any(not part or part.startswith('-') or part.endswith('-') for part in host.split('.')):
            raise ValueError('Domínio público inválido')
    else:
        if not ip.is_global:
            raise ValueError('URL de rede local ou reservada não permitida')
    return value


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError('Redirecionamento de API recusado')


def fetch_json(url, *, headers=None, method='GET', data=None, retries=3):
    """Fixed public API allowlist, bounded reads, timeout and no redirect leakage."""
    safe_url(url)
    if urlsplit(url).hostname not in API_HOSTS:
        raise ValueError('Host fora da lista de APIs permitidas')
    request_headers = {'User-Agent': f'CEFAVELA-Research/2.0 (https://github.com/{REPO})', 'Accept': 'application/json'}
    request_headers.update(headers or {})
    body = None if data is None else json.dumps(data, ensure_ascii=False).encode('utf-8')
    if body is not None:
        request_headers['Content-Type'] = 'application/json'
    for attempt in range(retries):
        try:
            req = Request(url, data=body, headers=request_headers, method=method)
            with build_opener(NoRedirect()).open(req, timeout=45) as response:
                raw = response.read(20_000_001)
                if len(raw) > 20_000_000:
                    raise ValueError('Resposta da API excede 20 MB')
                return json.loads(raw) if raw else None
        except HTTPError as exc:
            if exc.code not in {429, 500, 502, 503, 504} or attempt + 1 >= retries:
                raise ValueError(f'API {urlsplit(url).hostname}: HTTP {exc.code}') from None
        except (URLError, TimeoutError, ConnectionError):
            if attempt + 1 >= retries:
                raise ValueError(f'API {urlsplit(url).hostname}: indisponível após {retries} tentativas') from None
        time.sleep(2 ** attempt)
    raise ValueError('API indisponível')


def crossref_metadata(doi):
    doi = normalize_doi(doi)
    data = fetch_json('https://api.crossref.org/works/' + quote(doi, safe=''))
    if not isinstance(data, dict) or data.get('status') != 'ok' or not isinstance(data.get('message'), dict):
        raise ValueError('Crossref não retornou um registro válido')
    return data['message']


def plain(value):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', str(value)))).strip()


def normalized_title(value):
    return re.sub(r'[^\w]+', ' ', ''.join(c for c in unicodedata.normalize('NFKD', plain(value).lower()) if not unicodedata.combining(c))).strip()


def metadata_fields(meta):
    titles = [plain(t) for t in meta.get('title', []) if plain(t)]
    authors = [plain(a.get('name') or ' '.join(filter(None, [a.get('given'), a.get('family')]))) for a in meta.get('author', [])]
    authors = [a for a in authors if a]
    year = None
    date_keys = ('published-print', 'published', 'issued', 'published-online', 'posted')
    # Crossref dissertations may register only the defense/approval date.
    if meta.get('type') == 'dissertation':
        date_keys += ('approved',)
    for key in date_keys:
        parts = meta.get(key, {}).get('date-parts', [[]])
        if parts and parts[0] and isinstance(parts[0][0], int):
            year = parts[0][0]
            break
    if not titles or not authors or not year or not 1800 <= year <= date.today().year:
        raise ValueError('Crossref sem título, autoria completa ou ano válido; exige conferência editorial')
    if any(re.search(r'\bet\s+al\b', author, re.I) for author in authors):
        raise ValueError('Crossref retornou autoria truncada')
    return titles, authors, year


def parse_issue(body):
    text_field(body, 'Corpo da indicação', 1, 60000)
    fences = re.findall(r'```json\s*\n(.*?)\n```', body, re.S)
    if len(fences) != 1:
        raise ValueError('A indicação precisa de um único bloco JSON de ficha')
    try:
        obj = json.loads(fences[0])
    except (json.JSONDecodeError, RecursionError):
        raise ValueError('JSON da indicação inválido') from None
    if not isinstance(obj, dict) or obj.get('schema_version') != 1:
        raise ValueError('Versão de ficha inválida')
    return obj


def require_curator(permission):
    if permission not in {'write', 'maintain', 'admin'}:
        raise ValueError('A aprovação exige permissão write, maintain ou admin no repositório')


def validate_territories(rows, catalog, checked_at):
    if not isinstance(rows, list) or not 1 <= len(rows) <= 30:
        raise ValueError('Informe de 1 a 30 relações territoriais documentadas')
    cities = {r['id']: r for r in catalog['municipalities']}
    fcus = {r['id']: r for r in catalog['fcus']}
    states = {r['uf']: r for r in catalog['states']}
    result, seen = [], set()
    for row in rows:
        if not isinstance(row, dict) or row.get('level') not in SCOPES:
            raise ValueError('Nível territorial inválido')
        level = row['level']
        kind = row.get('evidence_kind')
        if kind not in READING:
            raise ValueError('A evidência territorial precisa vir de título, resumo ou texto, nunca de afiliação')
        item = {'level': level, 'evidence_url': safe_url(row.get('evidence_url')),
                'evidence_excerpt': text_field(row.get('evidence_excerpt'), 'Evidência territorial', 15, 500),
                'evidence_kind': kind, 'note': text_field(row.get('note') or 'Vínculo documental conferido pela curadoria; não representa a delimitação da amostra.', 'Nota', 1, 800)}
        city_id, fcu_id = row.get('municipality_id'), row.get('fcu_id')
        if level == 'fcu':
            if fcu_id not in fcus or city_id != fcus[fcu_id]['municipality_id']:
                raise ValueError('FCU desconhecida ou incompatível com o município')
            official = fcus[fcu_id]
            item.update(fcu_id=fcu_id, municipality_id=city_id, uf=official['uf'], name=official['name'],
                        match_method='Correspondência documental aprovada + código oficial IBGE',
                        cartographic_reference_year=catalog['reference_year'], linked_at=checked_at)
        elif level == 'municipality':
            if city_id not in cities or fcu_id:
                raise ValueError('Município desconhecido ou FCU informada em nível municipal')
            item.update(municipality_id=city_id, uf=cities[city_id]['uf'], name=cities[city_id]['name'])
        else:
            if city_id or fcu_id:
                raise ValueError('Códigos municipais/FCU só podem estar nos respectivos níveis')
            if level == 'state':
                if row.get('uf') not in states:
                    raise ValueError('UF desconhecida')
                item.update(uf=row['uf'], name=states[row['uf']]['name'])
            else:
                item['name'] = 'Brasil' if level == 'national' else text_field(row.get('name'), 'Nome do território', 1, 200)
        if row.get('uf') and row['uf'] != item.get('uf'):
            raise ValueError('UF incompatível com o catálogo')
        key = (level, item.get('fcu_id'), item.get('municipality_id'), item['name'])
        if key in seen:
            raise ValueError('Relação territorial duplicada')
        seen.add(key)
        result.append(item)
    return result


def build_study(payload, meta, catalog, checked_at=None, *, approval=None):
    checked_at = checked_at or date.today().isoformat()
    if payload.get('mode') == 'suggestion':
        raise ValueError('Indicação simples: a curadoria precisa completar e conferir a ficha de inclusão')
    if payload.get('schema_version') != 1 or payload.get('mode', 'inclusion') != 'inclusion':
        raise ValueError('Correções exigem revisão específica; esta rotina só inclui referências novas')
    for field in ('metadata_confirmed', 'brazil_favela_confirmed'):
        if payload.get(field) is not True:
            raise ValueError(f'Curadoria precisa confirmar {field}')
    doi = normalize_doi(payload.get('doi'))
    if normalize_doi(meta.get('DOI')) != doi:
        raise ValueError('DOI retornado pela Crossref não corresponde à indicação')
    titles, authors, year = metadata_fields(meta)
    submitted = text_field(payload.get('title'), 'título', 4, 1500)
    similarity = max(SequenceMatcher(None, normalized_title(submitted), normalized_title(t)).ratio() for t in titles)
    if similarity < .94:
        raise ValueError('O título indicado não corresponde ao DOI na Crossref')
    if payload.get('year') != year:
        raise ValueError('Ano indicado diverge da edição registrada na Crossref')
    original = safe_url(payload.get('original_url'))
    if urlsplit(original).hostname in {'doi.org', 'dx.doi.org'} and normalize_doi(original) != doi:
        raise ValueError('DOI do link original diverge da ficha')
    source = safe_url(payload.get('source_url'))
    reading = payload.get('reading_level')
    if reading not in READING:
        raise ValueError('Nível de leitura inválido')
    summary = text_field(payload.get('summary'), 'Síntese própria', 50, 1800)
    theme = text_field(payload.get('theme'), 'Tema', 2, 100)
    themes = payload.get('themes') or [theme]
    if not isinstance(themes, list) or not 1 <= len(themes) <= 8:
        raise ValueError('Lista de temas inválida')
    themes = list(dict.fromkeys([theme] + [text_field(v, 'Tema', 2, 100) for v in themes]))
    territories = validate_territories(payload.get('territories'), catalog, checked_at)
    method = {'status': 'not_assessed', 'source_url': '', 'excerpt': '', 'reading_level': ''}
    approach = payload.get('research_approach') or 'Não identificada'
    if approach not in APPROACHES:
        raise ValueError('Abordagem inválida')
    designs = payload.get('research_design') or []
    if not isinstance(designs, list) or len(designs) > 8:
        raise ValueError('Desenho de pesquisa inválido')
    designs = [text_field(v, 'Desenho', 2, 120) for v in designs]
    if approach != 'Não identificada' or designs:
        evidence = payload.get('method_evidence') or {}
        if evidence.get('reading_level') not in READING:
            raise ValueError('Nível da evidência de método inválido')
        method = {'status': 'confirmed', 'source_url': safe_url(evidence.get('source_url')),
                  'excerpt': text_field(evidence.get('excerpt'), 'Evidência de método', 20, 500),
                  'reading_level': evidence['reading_level']}
    cefavela = {'status': 'not_assessed', 'evidence_url': '', 'note': ''}
    collection = payload.get('collection') or {}
    if not isinstance(collection, dict):
        raise ValueError('Coleção inválida')
    c = collection.get('cefavela') or {}
    if c.get('status') == 'confirmed':
        cefavela = {'status': 'confirmed', 'evidence_url': safe_url(c.get('evidence_url')),
                    'note': text_field(c.get('note'), 'Vínculo CEFAVELA comprovado', 30, 600)}
    elif c.get('status') not in (None, 'candidate', 'not_assessed'):
        raise ValueError('Situação CEFAVELA inválida')
    elif c.get('status') == 'candidate':
        cefavela['status'] = 'candidate'
        cefavela['note'] = text_field(c.get('note'), 'Hipótese CEFAVELA', 10, 600)
    related = payload.get('related_versions') or []
    if not isinstance(related, list) or len(related) > 20:
        raise ValueError('Versões relacionadas devem ser uma lista de até 20 DOIs')
    related = sorted({normalize_doi(value) for value in related})
    if doi in related:
        raise ValueError('Uma obra não pode ser versão relacionada de si mesma')
    version_review = payload.get('version_review')
    if version_review is not None:
        if not isinstance(version_review, dict) or version_review.get('status') not in ('distinct_work', 'related_version'):
            raise ValueError('Decisão de versão inválida')
        version_review = {'status': version_review['status'], 'note': text_field(version_review.get('note'), 'Revisão de versão', 30, 800),
                          'evidence_url': safe_url(version_review.get('evidence_url'))}
    if related and (not version_review or version_review['status'] != 'related_version'):
        raise ValueError('Versões relacionadas exigem decisão curatorial e fonte')
    fcus = sorted({t['fcu_id'] for t in territories if t.get('fcu_id')})
    cities = sorted({t['municipality_id'] for t in territories if t.get('municipality_id')})
    levels = {t['level'] for t in territories}
    fcu_cities = {t['municipality_id'] for t in territories if t['level'] == 'fcu'}
    all_cities_have_fcu = bool(fcus) and set(cities) == fcu_cities and levels <= {'municipality', 'fcu'}
    local_scope = ('Múltiplas FCUs' if len(fcus) > 1 else 'FCU específica') if all_cities_have_fcu else 'Municipal' if cities else 'Abrangência indeterminada'
    if 'undetermined' in levels:
        local_scope = 'Abrangência indeterminada'
    scope = next((SCOPES[level] for level in ('national', 'regional', 'state', 'metropolitan') if level in levels),
                 local_scope)
    metadata_url = 'https://api.crossref.org/works/' + quote(doi, safe='/')
    record = {'id': 'doi-' + hashlib.sha256(doi.encode()).hexdigest()[:20], 'doi': doi,
              'title': titles[0], 'alternative_titles': titles[1:], 'authors_full': authors, 'authors': '; '.join(authors),
              'year': year, 'url': original, 'original_url': original, 'source_url': source,
              'bibliographic_source': 'Crossref + fonte conferida pela curadoria', 'bibliographic_status': 'Conferido na fonte',
              'publication_type': PUBLICATION_TYPES.get(meta.get('type'), 'Publicação científica'),
              'theme': theme, 'themes': themes, 'subtheme': text_field(payload.get('subtheme') or theme, 'Subtema', 2, 200),
              'summary': summary, 'scope': scope, 'territories': territories, 'municipality_ids': cities, 'fcu_ids': fcus,
              'communities': [t['name'] for t in territories if t['level'] == 'fcu'], 'related_versions': related,
              'evidence_url': territories[0]['evidence_url'],
              'territory_status': 'FCU oficial vinculada por evidência documental' if fcus else 'Abrangência documental conferida',
              'research_approach': approach, 'research_design': designs, 'method_evidence': method,
              'atlas_status': 'included', 'review_status': 'not_formally_screened', 'collection': {'cefavela': cefavela},
              'in_review_window': date.today().year - 9 <= year <= date.today().year,
              'validation': {'checked_at': checked_at, 'source_url': source, 'metadata_api_url': metadata_url,
                             'reading_level': READING[reading],
                             'method': 'Metadados atualizados pela Crossref; elegibilidade, síntese e vínculos aprovados pela curadoria. Não equivale a revisão formal ou segundo revisor independente.',
                             'validated_fields': ['title', 'authors', 'year', 'identifier', 'thematic_eligibility', 'summary', 'territory_evidence'],
                             'doi_resolution': {'doi': doi, 'returned_doi': doi, 'http_status': 200, 'title_similarity': round(similarity, 4),
                                                'source_url': metadata_url},
                             'normalized_source_record_sha256': hashlib.sha256(json.dumps(meta, sort_keys=True, ensure_ascii=False).encode()).hexdigest()}}
    if approval:
        record['validation']['approval'] = approval
    if version_review:
        record['validation']['version_review'] = version_review
    return record


def read_json(path):
    return json.loads(Path(path).read_text(encoding='utf-8-sig'))


def atomic_write(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = data if isinstance(data, bytes) else (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, prefix='.' + path.name + '.', suffix='.tmp', delete=False) as handle:
            temporary = Path(handle.name)
            handle.write(raw)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, path)
    finally:
        if temporary and temporary.exists():
            temporary.unlink()


def merge_studies(path, additions):
    """Read fresh at each call. Abort whole batch on collisions, then atomic replace."""
    current = read_json(path)
    if not isinstance(current, list):
        raise ValueError('O acervo existente não é uma lista')
    dois = {normalize_doi(s['doi']): s for s in current if s.get('doi')}
    ids = {s['id'] for s in current}
    titles = {normalized_title(s['title']) for s in current}
    added = []
    for study in additions:
        doi = normalize_doi(study['doi'])
        if doi in dois:
            if normalized_title(dois[doi]['title']) != normalized_title(study['title']):
                raise ValueError('DOI existente com título divergente: encaminhar como correção')
            continue
        if study['id'] in ids or normalized_title(study['title']) in titles:
            raise ValueError('Colisão de ID ou título: revisar versões antes de incluir')
        suspected = possible_versions(study, current + added)
        decision = study.get('validation', {}).get('version_review', {})
        if suspected and not (decision.get('status') == 'distinct_work' or
                              (decision.get('status') == 'related_version' and all(x['doi'] in study.get('related_versions', []) for x in suspected))):
            raise ValueError('Possível duplicata ou versão por título, autoria e ano: revisar antes de incluir')
        added.append(study)
        dois[doi] = study
        ids.add(study['id'])
        titles.add(normalized_title(study['title']))
    if not added:
        return False
    updated = sorted(current + added, key=lambda s: (-s['year'], s['title'].casefold(), s['id']))
    atomic_write(path, updated)
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file', type=Path, help='JSON de uma ficha ou lista de fichas curadas')
    parser.add_argument('--site-root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--apply', action='store_true', help='aprovação explícita do curador local; grava estudos e cobertura')
    args = parser.parse_args()
    payloads = read_json(args.file)
    payloads = payloads if isinstance(payloads, list) else [payloads]
    if not 1 <= len(payloads) <= 100:
        raise ValueError('Lote deve conter de 1 a 100 fichas')
    catalog = read_json(args.site_root / 'data/territories.json')
    studies = [build_study(p, crossref_metadata(p.get('doi')), catalog) for p in payloads]
    if args.apply:
        changed = merge_studies(args.site_root / 'studies.json', studies)
        from rebuild_coverage import rebuild
        rebuild(args.site_root)
        print(json.dumps({'validated': len(studies), 'changed': changed}, ensure_ascii=False))
    else:
        print(json.dumps({'validated': len(studies), 'applied': False, 'dois': [s['doi'] for s in studies]}, ensure_ascii=False))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError) as exc:
        raise SystemExit(f'Importação recusada: {exc}')
