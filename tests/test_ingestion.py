"""Safety and data contracts; fixtures are reduced real records, never public data."""
import copy
import importlib.util
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))


class IngestionContract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        assert (ROOT / 'scripts/ingestion.py').is_file(), 'Missing safe ingestion implementation'
        global ing
        import ingestion as ing

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(dir=os.environ.get('CEFAVELA_TEST_TMP'))
        self.root = Path(self.tmp.name)
        (self.root / 'data').mkdir()
        self.catalog = {'reference_year': 2022, 'states': [{'id': '33', 'uf': 'RJ', 'name': 'Rio de Janeiro'}],
                        'municipalities': [{'id': '3304557', 'uf': 'RJ', 'name': 'Rio de Janeiro'}],
                        'fcus': [{'id': '33045570056', 'name': 'Morro da Providência', 'municipality_id': '3304557', 'uf': 'RJ'}]}
        (self.root / 'data/territories.json').write_text(json.dumps(self.catalog), encoding='utf-8')
        (self.root / 'studies.json').write_text('[]\n', encoding='utf-8')
        self.meta = {'DOI': '10.1590/2236-9996.2026-6672159-en',
                     'title': ['Between alleys and stairways: mobility, territory, and aging in Brazilian favelas'],
                     'author': [{'given': 'Fernando Henrique Ferreira de', 'family': 'OLIVEIRA'},
                                {'given': 'César Augusto Marques da', 'family': 'SILVA'}],
                     'published': {'date-parts': [[2026]]}, 'type': 'journal-article'}
        self.payload = {'schema_version': 1, 'doi': self.meta['DOI'], 'title': self.meta['title'][0],
                        'original_url': 'https://doi.org/' + self.meta['DOI'], 'year': 2026,
                        'summary': 'O estudo analisa mobilidade e envelhecimento em favelas do Rio de Janeiro, com atenção aos trajetos cotidianos.',
                        'theme': 'Mobilidade e acessibilidade', 'reading_level': 'abstract',
                        'source_url': 'https://api.crossref.org/works/' + self.meta['DOI'],
                        'metadata_confirmed': True, 'brazil_favela_confirmed': True,
                        'territories': [{'level': 'fcu', 'fcu_id': '33045570056', 'municipality_id': '3304557',
                                         'evidence_url': 'https://doi.org/' + self.meta['DOI'],
                                         'evidence_excerpt': 'Morro da Providência and Jacarezinho (city of Rio de Janeiro)',
                                         'evidence_kind': 'abstract'}]}

    def tearDown(self):
        self.tmp.cleanup()

    def test_dissertation_approval_date_is_scoped_and_does_not_override_publication(self):
        meta = {'title':['Uma dissertação'], 'author':[{'given':'Ana','family':'Silva'}],
                'type':'dissertation', 'issued':{'date-parts':[[None]]},
                'approved':{'date-parts':[[2021,5,28]]}}
        self.assertEqual(ing.metadata_fields(meta)[2], 2021)
        meta['published'] = {'date-parts':[[2022]]}
        self.assertEqual(ing.metadata_fields(meta)[2], 2022)
        del meta['published']
        meta['type'] = 'journal-article'
        with self.assertRaises(ValueError):
            ing.metadata_fields(meta)

    def test_doi_normalization_and_invalid_inputs(self):
        self.assertEqual(ing.normalize_doi(' https://doi.org/10.1590/ABC.123 '), '10.1590/abc.123')
        for doi in ['10.1/foo', 'http://localhost/foo', '10.1234/a\nb', '10.1234/<script>', '10.1234/a?b', '10.1234/a#b']:
            with self.subTest(doi=doi), self.assertRaises(ValueError):
                ing.normalize_doi(doi)

    def test_external_urls_reject_credentials_local_and_non_https(self):
        for url in ['http://example.org/a', 'https://user:pass@example.org', 'https://localhost/a',
                    'https://127.0.0.1/a', 'https://[::1]/a', 'https://169.254.169.254/a',
                    'https://10.2.3.4/a', 'javascript:alert(1)', 'https://example.org\\@localhost/a']:
            with self.subTest(url=url), self.assertRaises(ValueError):
                ing.safe_url(url)

    def test_title_or_doi_mismatch_rejected(self):
        other = copy.deepcopy(self.meta)
        other['DOI'] = '10.1234/unrelated'
        with self.assertRaisesRegex(ValueError, 'DOI'):
            ing.build_study(self.payload, other, self.catalog, '2026-12-04')
        other = copy.deepcopy(self.meta)
        other['title'] = ['Unrelated study on ocean chemistry']
        with self.assertRaisesRegex(ValueError, 'título'):
            ing.build_study(self.payload, other, self.catalog, '2026-12-04')

    def test_simple_suggestion_is_not_an_approved_inclusion(self):
        suggestion = {'schema_version': 1, 'mode': 'suggestion',
                      'doi': self.meta['DOI'], 'original_url': 'https://doi.org/' + self.meta['DOI'],
                      'submitter_note': 'Pode interessar ao acervo', 'territories': [],
                      'metadata_confirmed': False, 'brazil_favela_confirmed': False}
        with self.assertRaisesRegex(ValueError, 'curadoria precisa completar'):
            ing.build_study(suggestion, self.meta, self.catalog, '2026-12-04')

    def test_unknown_or_inconsistent_territory_rejected(self):
        for change in [{'fcu_id': '99999999999'}, {'municipality_id': '3550308'}, {'level': 'affiliation'}]:
            bad = copy.deepcopy(self.payload)
            bad['territories'][0].update(change)
            with self.subTest(change=change), self.assertRaises(ValueError):
                ing.build_study(bad, self.meta, self.catalog, '2026-12-04')

    def test_near_duplicate_requires_version_decision_and_preserves_relation(self):
        original = ing.build_study(self.payload, self.meta, self.catalog, '2026-12-04')
        path = self.root/'studies.json'
        ing.merge_studies(path, [original])
        payload, meta = copy.deepcopy(self.payload), copy.deepcopy(self.meta)
        payload['doi'] = meta['DOI'] = '10.1234/related-version'
        payload['original_url'] = 'https://doi.org/10.1234/related-version'
        payload['title'] = meta['title'][0] = self.payload['title'].replace('mobility', 'mobilities')
        other = ing.build_study(payload, meta, self.catalog, '2026-12-04')
        before = path.read_bytes()
        with self.assertRaisesRegex(ValueError, 'versão'):
            ing.merge_studies(path, [other])
        self.assertEqual(path.read_bytes(), before)
        payload['related_versions'] = [original['doi']]
        payload['version_review'] = {'status':'related_version', 'note':'Versão relacionada conferida pelo curador na fonte indicada.', 'evidence_url':payload['original_url']}
        other = ing.build_study(payload, meta, self.catalog, '2026-12-04')
        self.assertEqual(other['related_versions'], [original['doi']])
        self.assertTrue(ing.merge_studies(path, [other]))

    def test_partial_fcu_mapping_keeps_broader_municipal_scope(self):
        catalog = copy.deepcopy(self.catalog)
        catalog['municipalities'].append({'id': '3550308', 'name': 'São Paulo', 'uf': 'SP'})
        payload = copy.deepcopy(self.payload)
        payload['territories'].append({'level': 'municipality', 'municipality_id': '3550308',
                                       'evidence_url': 'https://doi.org/' + self.meta['DOI'],
                                       'evidence_excerpt': 'Comparação com assentamentos no município de São Paulo.', 'evidence_kind': 'abstract'})
        result = ing.build_study(payload, self.meta, catalog, '2026-12-04')
        self.assertEqual(result['scope'], 'Municipal')
        self.assertEqual(result['municipality_ids'], ['3304557', '3550308'])

    def test_known_translation_cannot_bypass_review_with_a_different_title(self):
        original = ing.build_study(self.payload, self.meta, self.catalog, '2026-12-05')
        translated_doi = '10.1590/2236-9996.2026-6672159'
        original['related_versions'] = [translated_doi]
        path = self.root/'studies.json'
        ing.merge_studies(path, [original])
        payload, meta = copy.deepcopy(self.payload), copy.deepcopy(self.meta)
        payload['doi'] = meta['DOI'] = translated_doi
        payload['original_url'] = 'https://doi.org/' + translated_doi
        payload['title'] = meta['title'][0] = 'Entre becos e escadarias: mobilidade, território e envelhecimento em favelas brasileiras'
        translated = ing.build_study(payload, meta, self.catalog, '2026-12-05')
        before = path.read_bytes()
        with self.assertRaisesRegex(ValueError, 'versão'):
            ing.merge_studies(path, [translated])
        self.assertEqual(path.read_bytes(), before)

    def test_default_unknown_method_and_no_cefavela_inference(self):
        result = ing.build_study(self.payload, self.meta, self.catalog, '2026-12-04')
        self.assertEqual(result['research_approach'], 'Não identificada')
        self.assertEqual(result['collection']['cefavela']['status'], 'not_assessed')
        self.assertEqual(result['municipality_ids'], ['3304557'])
        self.assertEqual(result['fcu_ids'], ['33045570056'])
        self.assertEqual(len(result['authors_full']), 2)

    def test_no_auth_or_missing_approval_never_imports(self):
        for permission in ['read', 'triage', 'none', '']:
            with self.subTest(permission=permission), self.assertRaises(ValueError):
                ing.require_curator(permission)
        ing.require_curator('write')
        for field in ['metadata_confirmed', 'brazil_favela_confirmed']:
            bad = copy.deepcopy(self.payload)
            bad[field] = False
            with self.assertRaises(ValueError):
                ing.build_study(bad, self.meta, self.catalog, '2026-12-04')

    def test_issue_payload_is_data_and_ambiguous_fences_rejected(self):
        payload = copy.deepcopy(self.payload)
        payload['summary'] += ' $(touch /tmp/cefavela) `echo ignored`'
        body = '<!-- cefavela-submission:v1 -->\n```json\n' + json.dumps(payload) + '\n```'
        self.assertEqual(ing.parse_issue(body)['summary'], payload['summary'])
        with self.assertRaises(ValueError):
            ing.parse_issue(body + '\n```json\n{}\n```')

    def test_idempotent_import_reloads_current_catalog(self):
        study = ing.build_study(self.payload, self.meta, self.catalog, '2026-12-04')
        self.assertTrue(ing.merge_studies(self.root / 'studies.json', [study]))
        before = (self.root / 'studies.json').read_bytes()
        self.assertFalse(ing.merge_studies(self.root / 'studies.json', [study]))
        self.assertEqual((self.root / 'studies.json').read_bytes(), before)

    def test_atomic_failure_preserves_catalog(self):
        study = ing.build_study(self.payload, self.meta, self.catalog, '2026-12-04')
        path = self.root / 'studies.json'
        before = path.read_bytes()
        with patch('ingestion.os.replace', side_effect=OSError('disk unavailable')):
            with self.assertRaises(OSError):
                ing.merge_studies(path, [study])
        self.assertEqual(path.read_bytes(), before)

    def test_api_redirects_and_unknown_hosts_are_refused(self):
        from urllib.request import Request
        with self.assertRaises(ValueError):
            ing.fetch_json('https://example.org/a')
        with self.assertRaises(ValueError):
            ing.NoRedirect().redirect_request(Request('https://api.crossref.org/works/x'), None, 302, '', {}, 'https://127.0.0.1/')


class MonthlyContract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        assert (ROOT / 'scripts/collect_monthly.py').is_file(), 'Missing monthly collector'
        global monthly
        import collect_monthly as monthly

    def test_month_window_includes_late_indexing(self):
        window = monthly.month_window('2026-11', '2026-12-05')
        self.assertEqual(window['publication_until'], '2026-11-30')
        self.assertEqual(window['index_from'], '2026-08-03')
        self.assertEqual(window['index_until'], '2026-12-05')
        with self.assertRaises(ValueError):
            monthly.month_window('2026-13', '2026-12-05')

    def test_pagination_follows_cursor_past_first_page(self):
        responses = iter([
            {'message': {'total-results': 3, 'items': [{'DOI': '10.1234/a'}, {'DOI': '10.1234/b'}], 'next-cursor': 'next'}},
            {'message': {'total-results': 3, 'items': [{'DOI': '10.1234/c'}], 'next-cursor': 'last'}},
        ])
        report = {}
        items = list(monthly.crossref_pages('favela', monthly.month_window('2026-11', '2026-12-05'), report,
                                             fetch=lambda url: next(responses), page_size=2))
        self.assertEqual([r['DOI'] for r in items], ['10.1234/a', '10.1234/b', '10.1234/c'])
        self.assertEqual(report['status'], 'complete')
        self.assertEqual(report['pages'], 2)

    def test_failed_source_is_partial_and_keeps_first_page(self):
        responses = iter([{'message': {'total-results': 4, 'items': [{'DOI': '10.1234/a'}], 'next-cursor': 'next'}}])
        def fetch(url):
            try:
                return next(responses)
            except StopIteration:
                raise ValueError('API unavailable')
        report = {}
        items = list(monthly.crossref_pages('favela', monthly.month_window('2026-11', '2026-12-05'), report,
                                             fetch=fetch, page_size=1))
        self.assertEqual(len(items), 1)
        self.assertEqual(report['status'], 'partial')
        self.assertEqual(report['reported_total'], 4)

    def test_repeated_final_page_never_claims_complete(self):
        window = monthly.month_window('2026-11', '2026-12-05')
        rows = [{'DOI':'10.1234/a','doi':'10.1234/a','id':'a'}, {'DOI':'10.1234/b','doi':'10.1234/b','id':'b'}]
        cases = [
            (monthly.crossref_pages, {'message':{'total-results':4,'items':rows,'next-cursor':'same'}}),
            (monthly.europepmc_pages, {'hitCount':4,'resultList':{'result':rows},'nextCursorMark':'same'}),
            (monthly.openalex_pages, {'meta':{'count':4},'results':rows})]
        for iterator, response in cases:
            with self.subTest(source=iterator.__name__):
                report = {}
                items = list(iterator('favela', window, report, fetch=lambda url:response, page_size=2))
                self.assertEqual(report['status'], 'partial')
                self.assertEqual(len(items), 2)

    def test_reprocess_month_deduplicates_and_preserves_prior_candidates_on_failure(self):
        old = {'candidates': [{'doi': '10.1234/a', 'title': 'First favela study', 'status': 'pending'}], 'runs': []}
        run = {'status': 'partial', 'finished_at': '2026-12-05T12:00:00Z'}
        result = monthly.merge_queue(old, [{'doi': '10.1234/a', 'title': 'First favela study'},
                                           {'doi': '10.1234/b', 'title': 'Second favela study'}], run, {'10.1234/b'})
        self.assertEqual([r['doi'] for r in result['candidates']], ['10.1234/a'])
        again = monthly.merge_queue(result, [], run, set())
        self.assertEqual([r['doi'] for r in again['candidates']], ['10.1234/a'])
        self.assertEqual(again['runs'][-1]['status'], 'partial')

    def test_queue_signals_possible_versions_without_merging(self):
        original = {'doi':'10.1234/a', 'title':'Housing conditions in Brazilian favelas', 'year':2025, 'authors_full':['Maria Silva']}
        candidate = {'doi':'10.1234/b', 'title':'Housing condition in Brazilian favelas', 'year':2025, 'authors':['Maria Silva']}
        run = {'status':'complete', 'finished_at':'2026-12-05T00:00:00Z'}
        result = monthly.merge_queue({'candidates':[]}, [candidate], run, {original['doi']}, references=[original])
        self.assertEqual(len(result['candidates']),1)
        self.assertEqual(result['candidates'][0]['possible_versions'][0]['doi'], original['doi'])

    def test_queue_keeps_known_translation_flag_when_author_strings_differ(self):
        original = {'doi':'10.1590/s0103-4014.2023.37107.002',
                    'title':'Autoconstrução e produção da cidade: outra genealogia dos estudos de infraestruturas urbanas',
                    'year':2023, 'authors_full':['Mariana Cavalcanti','Marcella Araujo'],
                    'related_versions':['10.1590/s0103-4014.2023.37107.002en']}
        candidate = {'doi':'10.1590/s0103-4014.2023.37107.002en',
                     'title':'Autoconstruction and city production: another genealogy of urban infrastructure studies',
                     'year':2023, 'authors':['M. Cavalcanti','M. Araujo']}
        run = {'status':'complete', 'finished_at':'2026-12-05T00:00:00Z'}
        result = monthly.merge_queue({'candidates':[]}, [candidate], run, {original['doi']}, references=[original])
        self.assertEqual(len(result['candidates']), 1)
        self.assertEqual([x['doi'] for x in result['candidates'][0]['possible_versions']], [original['doi']])

    def test_openalex_public_pagination_and_quota_failure_remain_auditable(self):
        responses = iter([{'meta': {'count': 3}, 'results': [{'doi': 'https://doi.org/10.1234/a'}, {'doi': 'https://doi.org/10.1234/b'}]}])
        def fetch(url):
            try:
                return next(responses)
            except StopIteration:
                raise ValueError('API api.openalex.org: HTTP 429')
        report = {}
        items = list(monthly.openalex_pages('favela', monthly.month_window('2026-11', '2026-12-05'), report,
                                           fetch=fetch, page_size=2))
        self.assertEqual(len(items), 2)
        self.assertEqual(report['status'], 'partial')
        self.assertIn('429', report['error'])

    def test_custom_output_preserves_prior_queue_when_source_fails(self):
        with tempfile.TemporaryDirectory(dir=os.environ.get('CEFAVELA_TEST_TMP')) as directory:
            root = Path(directory)
            (root / 'studies.json').write_text('[]', encoding='utf-8')
            output = root / 'review-queue'
            output.mkdir()
            previous = {'month': '2026-11', 'candidates': [{'doi': '10.1234/keep', 'title': 'Existing reference'}], 'runs': []}
            (output / '2026-11.json').write_text(json.dumps(previous), encoding='utf-8')
            def failing(query, window, report, **kwargs):
                report.update(status='partial', pages=0, rows_seen=0)
                return iter([])
            with patch('collect_monthly.europepmc_pages', side_effect=failing):
                result = monthly.collect(root, '2026-11', sources='europepmc', queue_dir=output)
            self.assertEqual([r['doi'] for r in result['candidates']], ['10.1234/keep'])


class ApprovalContract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        assert (ROOT / 'scripts/curate_issue.py').is_file(), 'Missing issue approval implementation'
        global curator
        import curate_issue as curator

    def test_changed_body_or_removed_label_cannot_use_old_approval(self):
        issue = {'number': 12, 'state': 'open', 'body': 'original', 'labels': [{'name': 'curadoria-aprovada'}]}
        curator.check_issue_snapshot(issue, 'original')
        for changes in [{'body': 'changed'}, {'labels': []}, {'state': 'closed'}, {'pull_request': {}}]:
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                curator.check_issue_snapshot({**issue, **changes}, 'original')


if __name__ == '__main__':
    unittest.main()
