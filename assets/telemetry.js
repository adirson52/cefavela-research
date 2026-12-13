/** Optional public usage counts. Administrative credentials and typed queries never enter this module. */
export const USAGE_ENDPOINT = 'https://preditor-fcu-master.vercel.app/api/collect-research';
const CONSENT_KEY = 'cefavela.research.usage.v1';
const VISITOR_KEY = 'cefavela.research.visitor.v1';
const SESSION_KEY = 'cefavela.research.session.v1';
const EVENTS = new Set(['session_start','page_view','search','filter','study_open','outbound_click','export','map_select','language_change','theme_change','heartbeat']);
const FILTERS = new Set(['uf','municipality','fcu','theme','year','type','approach','scope','period','collection','sort']);
const read = (storage, key) => { try { return storage?.getItem(key); } catch { return null; } };
const write = (storage, key, value) => { try { storage?.setItem(key, value); } catch { /* preferences may be blocked */ } };
const remove = (storage, key) => { try { storage?.removeItem(key); } catch { /* optional */ } };
const safeStorage = (env, key) => { try { return env[key]; } catch { return null; } };
const identifier = value => /^[a-zA-Z0-9_-]{1,100}$/.test(String(value || '')) ? String(value) : '';

export function hasPrivacySignal(navigator = {}) {
  return navigator.globalPrivacyControl === true || ['1','yes'].includes(String(navigator.doNotTrack || '').toLowerCase());
}

export function isResearchLocation(location = {}) {
  return location.origin === 'https://adirson52.github.io'
    && /^\/cefavela-research(?:\/|$)/.test(location.pathname || '');
}

export function sanitizeProperties(eventName, input = {}) {
  if (!EVENTS.has(eventName) || !input || typeof input !== 'object') return {};
  const output = {};
  for (const key of ['study_id','territory_id']) if (identifier(input[key])) output[key] = identifier(input[key]);
  if (['state','municipality','fcu'].includes(input.territory_level)) output.territory_level = input.territory_level;
  if (FILTERS.has(input.filter)) output.filter = input.filter;
  if (['json','csv'].includes(input.format)) output.format = input.format;
  if (Number.isInteger(input.result_count) && input.result_count >= 0) output.result_count = Math.min(1000000,input.result_count);
  if (typeof input.has_query === 'boolean') output.has_query = input.has_query;
  if (['pt','en','es'].includes(input.language)) output.language = input.language;
  if (['auto','light','dark'].includes(input.theme)) output.theme = input.theme;
  for (const key of ['destination_host','referral_host']) {
    if (typeof input[key] === 'string' && /^[a-z0-9.-]{1,180}$/i.test(input[key])) output[key] = input[key].toLowerCase();
  }
  if (typeof input.destination_path === 'string' && input.destination_path.startsWith('/')) {
    output.destination_path = input.destination_path.split(/[?#]/)[0].slice(0,180);
  }
  return output;
}

export function createUsageTracker(env, transport = env.fetch?.bind(env)) {
  const local = safeStorage(env,'localStorage'), session = safeStorage(env,'sessionStorage');
  const privacy = () => hasPrivacySignal(env.navigator);
  const enabled = () => isResearchLocation(env.location) && !privacy() && read(local,CONSENT_KEY) !== 'off' && memoryEnabled;
  let memoryEnabled = read(local,CONSENT_KEY) !== 'off';
  let visitor = '', visit = '', lastSessionAt = 0, sessionStarted = false, busy = false, stopped = false, retry = null, activeRequest = null;
  const queue = [];
  const id = prefix => prefix + (env.crypto?.randomUUID?.() || globalThis.crypto.randomUUID()).replaceAll('-','');
  const language = () => (env.document?.documentElement?.lang || 'pt').slice(0,2);
  const now = () => env.Date?.now?.() ?? Date.now();
  function identity() {
    if (!visitor) {
      visitor = read(local,VISITOR_KEY) || id('visitor_');
      write(local,VISITOR_KEY,visitor);
    }
    if (!visit) {
      let cached;
      try { cached = JSON.parse(read(session,SESSION_KEY)); } catch { cached = null; }
      if (cached?.id && now() - cached.at < 30*60*1000) { visit = cached.id; lastSessionAt=cached.at; }
      else { visit = id('session_'); sessionStarted = true; }
    } else if (now() - lastSessionAt > 30*60*1000) {
      visit = id('session_'); sessionStarted = true;
    }
    lastSessionAt=now();
    write(session,SESSION_KEY,JSON.stringify({id:visit,at:now()}));
  }
  function packet(name, properties, activeSeconds) {
    return {
      event_id:id('event_'),visitor_id:visitor,session_id:visit,event_name:name,
      path:env.location.pathname,occurred_at:new Date(now()).toISOString(),
      language:['pt','en','es'].includes(language()) ? language() : 'pt',
      screen_width:Math.max(0,Math.min(20000,Math.round(env.innerWidth || 0))),
      screen_height:Math.max(0,Math.min(20000,Math.round(env.innerHeight || 0))),
      active_seconds:Math.max(0,Math.min(60,Math.round(activeSeconds || 0))),
      properties:sanitizeProperties(name,properties)
    };
  }
  async function flush() {
    if (busy || retry !== null || stopped || !enabled() || !transport || !queue.length) return;
    busy = true;
    const item = queue[0];
    activeRequest = new AbortController();
    try {
      const response = await transport(USAGE_ENDPOINT,{
        method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
        body:JSON.stringify(item.packet),keepalive:true,signal:activeRequest.signal
      });
      if (response.ok || (response.status >= 400 && response.status < 500 && response.status !== 429)) {
        if (queue[0]===item) queue.shift();
      }
      else item.attempts++;
    } catch { item.attempts++; }
    finally { busy=false; activeRequest=null; }
    if (item.attempts >= 3 && queue[0] === item) queue.shift();
    if (enabled() && queue.length && !stopped) {
      const wait = queue[0] === item ? 1000 * 2 ** item.attempts : 0;
      retry = env.setTimeout(() => { retry = null; return flush(); },wait);
    }
  }
  function enqueue(name, properties = {}, activeSeconds = 0) {
    if (!EVENTS.has(name) || stopped || !enabled() || queue.length>=40) return false;
    identity();
    if (sessionStarted) {
      sessionStarted = false;
      queue.push({packet:packet('session_start',{}),attempts:0});
    }
    if (queue.length >= 40) return false;
    queue.push({packet:packet(name,properties,activeSeconds),attempts:0});
    void flush();return true;
  }
  function discard() {
    queue.length=0;
    env.clearTimeout(retry);retry=null;
    activeRequest?.abort();
    visitor='';visit='';sessionStarted=false;remove(session,SESSION_KEY);
  }
  function setEnabled(value) {
    memoryEnabled = Boolean(value);
    if (!memoryEnabled) { discard();remove(local,VISITOR_KEY); }
    write(local,CONSENT_KEY,memoryEnabled ? 'on' : 'off');
    return enabled();
  }
  function syncConsent(sawOptOut) {
    // A delayed notification must never overwrite a newer choice or visitor ID.
    memoryEnabled = read(local,CONSENT_KEY) !== 'off';
    if (sawOptOut || !memoryEnabled) discard();
    return enabled();
  }
  function stop() { stopped=true;queue.length=0;env.clearTimeout(retry);activeRequest?.abort(); }
  return {track:enqueue,enabled,setEnabled,syncConsent,flush,stop,privacy,queued:()=>queue.length};
}

export function bindPage(env) {
  if (!isResearchLocation(env.location)) return;
  const doc=env.document,tracker=createUsageTracker(env);
  const state=()=>env.CefavelaResearch?.getState?.() || {};
  const preference=doc.getElementById('usage-consent');
  const now=()=>env.performance?.now?.() ?? env.Date?.now?.() ?? Date.now();
  let searchTimer, epoch=0, visibleSince=null, visibleMs=0, heartbeat=null;
  function cancelSearch() {
    epoch++;
    env.clearTimeout(searchTimer);
  }
  function updateVisibility() {
    const time=now();
    if (visibleSince!==null) visibleMs+=Math.max(0,time-visibleSince);
    visibleSince=doc.visibilityState==='visible' && tracker.enabled() ? time : null;
  }
  function syncPreference() {
    cancelSearch();
    visibleSince=null;visibleMs=0;
    updateVisibility();
    if (!preference) return;
    preference.checked=tracker.enabled();preference.disabled=tracker.privacy();
  }
  preference?.addEventListener('change',()=>{
    tracker.setEnabled(preference.checked);
    syncPreference();
  });
  env.addEventListener('storage',event=>{
    if (event.key!==CONSENT_KEY && event.key!==null) return;
    tracker.syncConsent(event.newValue==='off');
    syncPreference();
  });
  syncPreference();
  let referral='';try { referral=new URL(doc.referrer).hostname; } catch { /* direct visit */ }
  tracker.track('page_view',{referral_host:referral});
  doc.addEventListener('research:territory',event=>{
    const {territory_level,territory_id}=event.detail || {};
    if (territory_level && territory_id) tracker.track('map_select',{territory_level,territory_id});
  });
  doc.addEventListener('input',event=>{
    if (event.target?.id!=='q') return;
    cancelSearch();
    if (!tracker.enabled()) return;
    const atInput=epoch, has_query=Boolean(event.target.value?.trim());
    searchTimer=env.setTimeout(()=>{
      if (epoch!==atInput || !tracker.enabled()) return;
      const view=state();
      tracker.track('search',{has_query,result_count:view.filteredCount ?? view.resultIds?.length ?? view.totalCount ?? 0});
    },1100);
  });
  function trackFilter(key) {
    const filter=key==='cefavela-only' || key==='cefavelaOnly' ? 'collection' : key;
    if (FILTERS.has(filter)) tracker.track('filter',{filter});
  }
  doc.addEventListener('change',event=>trackFilter(event.target?.id));
  doc.addEventListener('click',event=>{
    const target=event.target?.closest?.('button,a');
    if (!target) return;
    if (target.dataset?.studyId) tracker.track('study_open',{study_id:target.dataset.studyId});
    if (target.matches('.theme-tag,[data-suggestion-kind="theme"]')) trackFilter('theme');
    else if (target.matches('.filter-chip[data-filter]')) trackFilter(target.dataset.filter);
    if (/^export-(json|csv)$/.test(target.id)) tracker.track('export',{format:target.id.slice(7)});
    if (target.tagName==='A' && target.closest('.study-actions,#study-content')) {
      const study_id=target.closest('.study-card')?.dataset.studyId || state().selectedStudy?.id || '';
      try { const url=new URL(target.href);if (url.protocol==='https:' || url.protocol==='http:') tracker.track('outbound_click',{study_id,destination_host:url.hostname,destination_path:url.pathname}); } catch { /* no URL */ }
    }
  });
  doc.addEventListener('research:language',event=>tracker.track('language_change',{language:event.detail?.language}));
  doc.addEventListener('research:theme',event=>tracker.track('theme_change',{theme:event.detail?.theme}));
  function startHeartbeat() {
    if (heartbeat!==null) return;
    updateVisibility();
    heartbeat=env.setInterval(()=>{
      updateVisibility();
      const seconds=Math.floor(visibleMs/1000);
      if (visibleSince!==null && seconds) {
        tracker.track('heartbeat',{},seconds);
        visibleMs%=1000;
      }
    },30000);
  }
  doc.addEventListener('visibilitychange',()=>{if (heartbeat!==null) updateVisibility();});
  startHeartbeat();
  env.addEventListener('pagehide',()=>{
    updateVisibility();visibleSince=null;
    env.clearInterval(heartbeat);heartbeat=null;
    cancelSearch();void tracker.flush();
  });
  env.addEventListener('pageshow',event=>{if (event.persisted) startHeartbeat();});
}

if (typeof window!=='undefined' && typeof document!=='undefined') {
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>bindPage(window),{once:true});
  else bindPage(window);
}
