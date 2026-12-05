"""Suggest possible versions; similarity never merges or validates a work."""
from difflib import SequenceMatcher
import re
import unicodedata

def normalized(value):
    value = ''.join(c for c in unicodedata.normalize('NFD', str(value or '').lower()) if not unicodedata.combining(c))
    return re.sub(r'[^\w]+', ' ', value).strip()

def authors(row):
    values = row.get('authors_full') or row.get('authors') or []
    if isinstance(values, str):
        values = re.split(r';|\s+and\s+', values)
    return {normalized(v) for v in values if isinstance(v, str) and normalized(v)}

def possible_versions(row, references):
    title, author_set = normalized(row.get('title')), authors(row)
    found = []
    if not title:
        return found
    for other in references:
        if row.get('doi') == other.get('doi'):
            continue
        other_title = normalized(other.get('title'))
        linked = (row.get('doi') in (other.get('related_versions') or []) or
                  other.get('doi') in (row.get('related_versions') or []))
        if linked:
            found.append({'doi': other['doi'],
                          'title_similarity': round(SequenceMatcher(None, title, other_title).ratio(), 4),
                          'reason': 'Relação entre versões já documentada no acervo'})
            continue
        exact = title == other_title
        if not exact:
            years = (row.get('year'), other.get('year'))
            if not all(isinstance(y, int) for y in years) or abs(years[0] - years[1]) > 1:
                continue
            if not author_set.intersection(authors(other)):
                continue
        score = 1.0 if exact else SequenceMatcher(None, title, other_title).ratio()
        if score >= .90:
            found.append({'doi': other['doi'], 'title_similarity': round(score, 4),
                          'reason': 'Título normalizado igual' if exact else 'Título próximo, autoria coincidente e ano igual ou adjacente'})
    return sorted(found, key=lambda x: x['doi'])

def annotate_queue(rows, references=()):
    # Index by exact title and full author/year to avoid comparing every pair.
    title_index, author_year_index, related_index = {}, {}, {}
    all_rows = [*references, *rows]
    doi_index = {row['doi']: row for row in all_rows}
    for row in all_rows:
        title_index.setdefault(normalized(row.get('title')), []).append(row)
        for doi in row.get('related_versions') or []:
            related_index.setdefault(doi, []).append(row)
        if isinstance(row.get('year'), int):
            for name in authors(row):
                author_year_index.setdefault((name, row['year']), []).append(row)
    result = []
    for row in rows:
        candidates = list(title_index.get(normalized(row.get('title')), []))
        candidates.extend(related_index.get(row['doi'], []))
        candidates.extend(doi_index[doi] for doi in row.get('related_versions') or [] if doi in doi_index)
        if isinstance(row.get('year'), int):
            for name in authors(row):
                for year in range(row['year']-1, row['year']+2):
                    candidates.extend(author_year_index.get((name, year), []))
        candidates = list({candidate['doi']:candidate for candidate in candidates}.values())
        result.append({**row, 'possible_versions': possible_versions(row, candidates)})
    return result
