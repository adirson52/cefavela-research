// Opt-in certificate for the 2026-12-13 release. Ordinary curation may advance the catalogue.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const sha256 = data => createHash('sha256').update(data).digest('hex');
const source = read('studies.json');
const studies = JSON.parse(source);
const expectedHash = '3a8c97f378cb602c01acd157ec4e0b1f85d62efc2dd2620065cf6b20fd35bdb6';
assert.equal(sha256(source), expectedHash);
assert.equal(studies.length, 3194);
const versions = Object.fromEntries(studies.map(({id,summary}) => [id, sha256(summary)]));
assert.equal(Object.keys(versions).length, studies.length);
const report = {source_sha256: expectedHash, count: studies.length, languages: {}};
for (const language of ['en', 'es']) {
  const bytes = read('data/locales/' + language + '/summaries.json');
  const file = JSON.parse(bytes);
  assert.equal(file.language, language);
  assert.equal(file.source_sha256, expectedHash);
  assert.deepEqual(file.summary_sha256, versions);
  assert.deepEqual(Object.keys(file.summaries).sort(), Object.keys(versions).sort());
  for (const {id} of studies) assert.ok(file.summaries[id].trim(), id);
  report.languages[language] = {count: Object.keys(file.summaries).length, sha256: sha256(bytes)};
}
console.log(JSON.stringify(report, null, 2));
