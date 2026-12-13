// Sidecar summaries never modify the source catalogue or the rows used for exports.
async function sha256(text) {
  const bytes = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, '0')).join('');
}

export function createStudyLocales(fetchFile = (...args) => fetch(...args), digest = sha256) {
  const cache = new Map();
  const checked = new WeakMap();
  let selected = 'pt';
  let pending, refresh;

  function select(language, onUpdate) {
    selected = language;
    refresh = onUpdate;
    pending?.abort();
    pending = undefined;
    if (!['en', 'es'].includes(language) || cache.has(language)) return;
    const request = new AbortController();
    pending = request;
    (async () => {
      let sidecar = null;
      try {
        const response = await fetchFile(`data/locales/${language}/summaries.json`, { signal: request.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const file = await response.json();
        if (file.language !== language || !file.summaries || typeof file.summaries !== 'object' || Array.isArray(file.summaries)) throw new Error('Invalid summary file');
        sidecar = file;
      } catch { /* the original summary stays available */ }
      if (request.signal.aborted || selected !== language) return;
      if (sidecar) cache.set(language, sidecar);
      pending = undefined;
      onUpdate?.();
    })();
  }

  // Hash only rendered rows. A result belongs to the exact source text, across languages.
  function verify(study) {
    const entry = { original: study.summary };
    checked.set(study, entry);
    digest(entry.original).catch(() => '').then(hash => {
      if (checked.get(study) !== entry) return;
      entry.hash = hash;
      if (study.summary === entry.original && cache.has(selected)) refresh?.(study.id);
    });
    return entry;
  }

  function summary(study) {
    const fallback = { original: study.summary, translation: '', loading: Boolean(pending) };
    const file = cache.get(selected);
    if (!file || !Object.hasOwn(file.summaries, study.id)) return fallback;
    const expected = file.summary_sha256?.[study.id];
    const translation = file.summaries[study.id];
    if (typeof expected !== 'string' || !/^[0-9a-f]{64}$/.test(expected) ||
        typeof translation !== 'string' || !translation.trim() || !study.summary) return fallback;
    let entry = checked.get(study);
    if (entry?.original !== study.summary) entry = verify(study);
    if (entry.hash === undefined) return { ...fallback, loading: true };
    return entry.hash === expected ? { ...fallback, translation } : fallback;
  }

  return { select, summary };
}
