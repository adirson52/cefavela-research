const allowed = { language: ['pt', 'en', 'es'], theme: ['auto', 'light', 'dark'] };
const key = name => `cefavela-research:${name}`;

export function detectLanguage(languages) {
  for (const tag of languages) {
    const code = String(tag ?? '').toLowerCase().split('-')[0];
    if (allowed.language.includes(code)) return code;
  }
  return 'pt';
}
export function loadPreference(name) {
  try {
    const value = globalThis.localStorage.getItem(key(name));
    return allowed[name]?.includes(value) ? value : null;
  } catch { return null; }
}
export function savePreference(name, value) {
  if (!allowed[name]?.includes(value)) return;
  try { globalThis.localStorage.setItem(key(name), value); } catch { /* current page still updates */ }
}
export function initAppearance() {
  const select = document.getElementById('theme-preference');
  const system = matchMedia('(prefers-color-scheme: dark)');
  let preference = loadPreference('theme') || 'auto';
  function apply() {
    document.documentElement.dataset.themePreference = preference;
    document.documentElement.dataset.theme = preference === 'auto' ? (system.matches ? 'dark' : 'light') : preference;
    if (select) select.value = preference;
  }
  system.addEventListener('change', apply);
  select?.addEventListener('change', () => {
    if (!allowed.theme.includes(select.value) || select.value === preference) return;
    preference = select.value;
    apply();
    savePreference('theme', preference);
    document.dispatchEvent(new CustomEvent('research:theme', { detail: { theme: preference } }));
  });
  apply();
}
export function initPreferencesMenu() {
  const menu = document.getElementById('preferences-menu');
  if (!menu) return;
  const summary = menu.querySelector('summary');
  menu.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !menu.open || event.defaultPrevented) return;
    event.stopPropagation();
    menu.open = false;
    summary.focus();
  });
  document.addEventListener('click', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  for (const item of menu.querySelectorAll('nav a, nav button')) item.addEventListener('click', () => { menu.open = false; });
}
