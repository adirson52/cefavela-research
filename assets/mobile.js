import { t } from './i18n.js';

/** Ordinary page scrolling remains available until map navigation is requested. */
export function initMobileNavigation(getMap) {
  const mobile = matchMedia('(max-width: 900px)');
  const resultsPanel = document.getElementById('results-panel');
  const mapPanel = document.getElementById('map-panel');
  const resultsTab = document.getElementById('mobile-results-link');
  const mapTab = document.getElementById('mobile-map-link');
  const toggle = document.getElementById('map-interaction');
  const hint = document.getElementById('map-touch-hint');
  const handlers = ['dragging', 'touchZoom', 'doubleClickZoom', 'boxZoom', 'keyboard', 'tapHold'];
  let initialHandlers;
  let active = false;
  let view = 'results';

  function translateControl() {
    toggle.textContent = t(active ? 'mapStopNavigate' : 'mapNavigate');
    hint.textContent = t(active ? 'mapTouchActive' : 'mapTouchHint');
  }
  function setActive(value) {
    const map = getMap();
    if (map && !initialHandlers) initialHandlers = new Map(handlers.map(name => [name, Boolean(map[name]?.enabled())]));
    active = Boolean(map && mobile.matches && view === 'map' && value);
    const locked = mobile.matches && !active;
    mapPanel.dataset.mapLocked = String(locked);
    if (map) for (const name of handlers) {
      const enabled = !locked && (initialHandlers.get(name) || (active && name === 'touchZoom'));
      map[name]?.[enabled ? 'enable' : 'disable']();
    }
    toggle.setAttribute('aria-pressed', String(active));
    toggle.disabled = !map;
    document.getElementById('map').tabIndex = locked ? -1 : 0;
    translateControl();
  }
  function syncView() {
    document.body.dataset.mobileView = view;
    for (const [panel, tab, name] of [[resultsPanel, resultsTab, 'results'], [mapPanel, mapTab, 'map']]) {
      tab.setAttribute('aria-selected', String(view === name));
      tab.tabIndex = view === name ? 0 : -1;
      if (mobile.matches) {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tab.id);
      } else {
        panel.removeAttribute('role');
        panel.setAttribute('aria-labelledby', name === 'map' ? 'map-title' : document.body.dataset.studyOpen === 'true' ? 'study-title' : 'results-title');
      }
    }
  }
  function show(next, focusHeading = true) {
    if (!mobile.matches) return;
    view = next;
    syncView();
    setActive(false);
    if (!focusHeading) return;
    const target = document.getElementById(next === 'map' ? 'map-title' : document.body.dataset.studyOpen === 'true' ? 'study-title' : 'results-title');
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  function showResults() {
    if (mobile.matches) document.getElementById('advanced-filters').open = false;
    show('results');
  }
  toggle.addEventListener('click', () => setActive(!active));
  mobile.addEventListener('change', () => { syncView(); setActive(false); });
  document.addEventListener('research:language', translateControl);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active && event.target.closest('.map-panel')) {
      setActive(false);
      toggle.focus({ preventScroll: true });
      event.stopImmediatePropagation();
    }
  }, true);
  resultsTab.addEventListener('click', showResults);
  mapTab.addEventListener('click', () => show('map'));
  document.getElementById('mobile-show-results').addEventListener('click', showResults);
  resultsTab.parentElement.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'results' : event.key === 'End' ? 'map' : view === 'results' ? 'map' : 'results';
    show(next, false);
    (next === 'map' ? mapTab : resultsTab).focus();
  });
  syncView();
  setActive(false);
  return {
    get isMobile() { return mobile.matches; },
    refresh: syncView,
    lock: () => setActive(false),
    showMap: () => show('map'),
    showResults,
  };
}
