import { language, locale, number, t } from './i18n.js';
import { categoryLabel } from './i18n-catalog.js';
import { initPagePreferences } from './i18n-pages.js';

const topics = [...document.querySelectorAll('[data-category]')].map(node => [node, node.textContent]);
const counters = [...document.querySelectorAll('[data-num]')];
const fallback = Object.fromEntries(counters.map(node => [node.dataset.num, Number(node.textContent.replace(/\./g, ''))]));
let counts = fallback;
let checkedAt;

function render() {
  for (const [node, original] of topics) node.textContent = categoryLabel(original, language());
  for (const counter of counters) counter.textContent = number(counts[counter.dataset.num]);
  if (checkedAt) {
    const date = new Date(checkedAt.slice(0, 10) + 'T00:00:00Z');
    if (!Number.isNaN(date.valueOf())) {
      const formatted = date.toLocaleDateString(locale(), { dateStyle: 'long', timeZone: 'UTC' });
      document.getElementById('updated').textContent = t('lastChecked', { date: formatted });
    }
  }
}

initPagePreferences();
document.addEventListener('research:language', render);
render();
Promise.all(['../data/coverage.json', '../data/discovery-status.json'].map(async path => {
  const response = await fetch(path);
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
})).then(([coverage, status]) => {
  counts = {
    studies: coverage.validated_studies ?? fallback.studies,
    screened: status.individually_screened_unique ?? fallback.screened,
    pool: status.operational_candidates ?? fallback.pool,
    municipalities: coverage.municipalities_linked ?? fallback.municipalities,
    fcus: coverage.fcus_linked ?? fallback.fcus,
  };
  checkedAt = status.checked_at;
  render();
}).catch(() => { /* fallback counts are part of the original page */ });
