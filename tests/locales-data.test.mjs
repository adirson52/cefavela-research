import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const raw=fs.readFileSync(new URL('../studies.json',import.meta.url));
const source=JSON.parse(raw);
const sourceHash=crypto.createHash('sha256').update(raw).digest('hex');

for(const language of ['en','es']) test(`${language}: sidecar covers every original summary without unresolved placeholders`,()=>{
  const file=JSON.parse(fs.readFileSync(new URL(`../data/locales/${language}/summaries.json`,import.meta.url)));
  assert.equal(file.language,language);assert.equal(file.source_sha256,sourceHash);
  assert.deepEqual(Object.keys(file.summaries).sort(),source.map(s=>s.id).sort());
  assert.match(file.method,/automatic assistance translation/i);
  for(const study of source) {
    const translated=file.summaries[study.id];
    assert.ok(typeof translated==='string' && translated.trim(),study.id);
    assert.ok(!/XQZ\s*\d|XPN\d|947520\d|\uFFFD/.test(translated),study.id);
    assert.ok(translated.length>=study.summary.length*.55,`${study.id}: possible truncated summary`);
  }
});

test('source catalogue remains the 3,194-study publication and original records are not translated in place',()=>{
  assert.equal(source.length,3194);
  assert.equal(sourceHash,'3a8c97f378cb602c01acd157ec4e0b1f85d62efc2dd2620065cf6b20fd35bdb6');
});
