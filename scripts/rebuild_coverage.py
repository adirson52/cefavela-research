#!/usr/bin/env python3
"""Recompute coverage, preserving provenance and descriptive metadata."""
import argparse
from collections import Counter
from datetime import date
import hashlib
from pathlib import Path
from ingestion import atomic_write, read_json


def rebuild(root):
    root = Path(root)
    path = root / 'studies.json'
    studies = read_json(path)
    catalog = read_json(root / 'data/territories.json')
    coverage_path = root / 'data/coverage.json'
    coverage = read_json(coverage_path) if coverage_path.exists() else {}
    cities = {m for s in studies for m in s.get('municipality_ids', [])}
    fcus = {f for s in studies for f in s.get('fcu_ids', [])}
    count = lambda key: dict(sorted(Counter(s.get(key, 'Não identificada') for s in studies).items()))
    coverage.update(checked_at=date.today().isoformat(), validated_studies=len(studies),
                    municipalities_linked=len(cities), fcus_linked=len(fcus),
                    study_fcu_links=sum(len(s.get('fcu_ids', [])) for s in studies),
                    studies_with_fcu=sum(bool(s.get('fcu_ids')) for s in studies),
                    themes=count('theme'), scopes=count('scope'), publication_types=count('publication_type'),
                    research_approaches=count('research_approach'),
                    review_window={'from_year': date.today().year - 9, 'through_year': date.today().year, 'current_year_partial': True,
                                   'studies': sum(date.today().year - 9 <= s['year'] <= date.today().year for s in studies),
                                   'fcus_linked': len({f for s in studies if date.today().year - 9 <= s['year'] <= date.today().year for f in s['fcu_ids']}),
                                   'municipalities_linked': len({m for s in studies if date.today().year - 9 <= s['year'] <= date.today().year for m in s['municipality_ids']})},
                    cefavela_confirmed=sum(s.get('collection', {}).get('cefavela', {}).get('status') == 'confirmed' for s in studies),
                    cartography={'states': len(catalog['states']), 'municipalities': len(catalog['municipalities']),
                                 'fcus': len(catalog['fcus']), 'reference_year': catalog['reference_year']},
                    studies_sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    atomic_write(coverage_path, coverage)
    return coverage


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site-root', type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    result = rebuild(args.site_root)
    print(f'Cobertura recalculada: {result["validated_studies"]} referências')
