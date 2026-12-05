/** Keep ordinary page scrolling available until the reader explicitly opens map navigation. */
export function initMobileNavigation(map) {
  const mobile = matchMedia('(max-width: 900px)');
  const panel = document.querySelector('.map-panel');
  const toggle = document.getElementById('map-interaction');
  const hint = document.getElementById('map-touch-hint');
  const handlers = ['dragging', 'touchZoom', 'doubleClickZoom', 'boxZoom', 'keyboard', 'tapHold'];
  const original = new Map(handlers.map(name => [name, Boolean(map[name]?.enabled())]));
  let active = false;
  function setActive(value) {
    active = mobile.matches && value;
    const locked = mobile.matches && !active;
    panel.dataset.mapLocked = String(locked);
    for (const name of handlers) {
      const enabled = !locked && (original.get(name) || (active && name === 'touchZoom'));
      map[name]?.[enabled ? 'enable' : 'disable']();
    }
    toggle.setAttribute('aria-pressed', String(active));
    toggle.textContent = active ? 'Voltar à rolagem' : 'Navegar no mapa';
    hint.textContent = active ? 'Arraste e amplie o mapa.' : 'Role a página sobre o mapa.';
    toggle.disabled = false;
  }
  function jump(id) {
    if (!mobile.matches) return;
    const target = document.getElementById(id);
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  function showMap() { if (!mobile.matches) return; setActive(false); jump('map-title'); }
  function showResults() {
    if (!mobile.matches) return;
    setActive(false);
    document.getElementById('advanced-filters').open = false;
    jump(document.body.dataset.studyOpen === 'true' ? 'study-title' : 'results-title');
  }
  toggle.addEventListener('click', () => setActive(!active));
  mobile.addEventListener('change', () => setActive(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) {
      setActive(false); toggle.focus({ preventScroll: true });
      event.stopImmediatePropagation();
    }
  }, true);
  for (const [id, action] of [['mobile-map-link', showMap], ['mobile-results-link', showResults], ['mobile-show-results', showResults]]) {
    document.getElementById(id).addEventListener('click', event => { event.preventDefault(); action(); });
  }
  setActive(false);
  return { get isMobile() { return mobile.matches; }, lock: () => setActive(false), showMap, showResults };
}
