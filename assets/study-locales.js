// Sidecar summaries never modify the source catalogue or the rows used for exports.
export function createStudyLocales(fetchFile = (...args) => fetch(...args)) {
  const cache = new Map();
  let selected = 'pt';
  let pending;

  function select(language, onUpdate) {
    selected = language;
    pending?.abort();
    pending = undefined;
    if (!['en', 'es'].includes(language) || cache.has(language)) return;
    const request = new AbortController();
    pending = request;
    (async () => {
      let summaries = null;
      try {
        const response = await fetchFile(`data/locales/${language}/summaries.json`, { signal: request.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const file = await response.json();
        if (file.language !== language || !file.summaries || typeof file.summaries !== 'object' || Array.isArray(file.summaries)) throw new Error('Invalid summary file');
        summaries = file.summaries;
      } catch { /* the original summary stays available */ }
      if (request.signal.aborted || selected !== language) return;
      if (summaries) cache.set(language, summaries);
      pending = undefined;
      onUpdate?.();
    })();
  }

  function summary(study) {
    const summaries = cache.get(selected);
    const translation = summaries && Object.hasOwn(summaries, study.id) && summaries[study.id];
    return {
      original: study.summary,
      translation: typeof translation === 'string' && translation.trim() ? translation : '',
      loading: Boolean(pending),
    };
  }

  return { select, summary };
}
