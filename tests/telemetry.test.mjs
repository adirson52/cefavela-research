import test from 'node:test';
import assert from 'node:assert/strict';
import {sanitizeProperties,hasPrivacySignal,isResearchLocation,createUsageTracker,bindPage} from '../assets/telemetry.js';

function environment(extra={}) {
  const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};};
  return {location:{origin:'https://adirson52.github.io',pathname:'/cefavela-research/'},navigator:{},
    localStorage:storage(),sessionStorage:storage(),document:{documentElement:{lang:'en'}},
    crypto:globalThis.crypto,setTimeout,clearTimeout,innerWidth:390,innerHeight:844,...extra};
}

test('usage excludes search text, identities, arbitrary properties and URL queries',()=>{
  assert.deepEqual(sanitizeProperties('search',{query:'private typed search',email:'private@example.org',has_query:true,result_count:14}),{result_count:14,has_query:true});
  assert.deepEqual(sanitizeProperties('outbound_click',{destination_host:'doi.org',destination_path:'/10.123/test?token=private#person'}),{destination_host:'doi.org',destination_path:'/10.123/test'});
  assert.deepEqual(sanitizeProperties('unknown',{study_id:'abc'}),{});
});

test('GPC and DNT stop optional telemetry before identities or network calls',async()=>{
  for (const navigator of [{globalPrivacyControl:true},{doNotTrack:'1'},{doNotTrack:'yes'}]) {
    const env=environment({navigator});let requests=0;
    const tracker=createUsageTracker(env,async()=>{requests++;return {ok:true};});
    assert.equal(tracker.track('page_view'),false);assert.equal(requests,0);assert.equal(env.localStorage.getItem('cefavela.research.visitor.v1'),null);tracker.stop();
  }
  assert.equal(hasPrivacySignal({doNotTrack:'0'}),false);
});

test('only the exact Research origin and path activate collection',()=>{
  assert.equal(isResearchLocation(environment().location),true);
  for(const location of [{origin:'http://localhost:8798',pathname:'/cefavela-research/'},{origin:'https://adirson52.github.io',pathname:'/other/'},{origin:'https://adirson52.github.io',pathname:'/cefavela-research-forged/'}]) assert.equal(isResearchLocation(location),false);
});

test('opt-out clears pending data and prevents subsequent requests',async()=>{
  const env=environment();const calls=[];
  const tracker=createUsageTracker(env,async(url,options)=>{calls.push({url,options});return {ok:true};});
  assert.equal(tracker.setEnabled(false),false);assert.equal(tracker.track('study_open',{study_id:'doi-test'}),false);assert.equal(calls.length,0);
  tracker.setEnabled(true);tracker.track('page_view');await new Promise(r=>setTimeout(r,10));
  assert.equal(calls.length,2);assert.equal(calls[0].options.credentials,'omit');
  const packet=JSON.parse(calls[1].options.body);assert.equal(packet.language,'en');assert.equal(packet.path,'/cefavela-research/');
  tracker.setEnabled(false);assert.equal(tracker.queued(),0);tracker.stop();
});

test('blocked preference storage and failed requests preserve consultation and bound the queue',()=>{
  const denied={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');},removeItem(){throw Error('blocked');}};
  const env=environment({localStorage:denied,sessionStorage:denied});
  const tracker=createUsageTracker(env,()=>new Promise(()=>{}));
  for(let i=0;i<100;i++)tracker.track('search',{has_query:true,result_count:i});
  assert.ok(tracker.queued()<=40);assert.equal(tracker.setEnabled(false),false);assert.equal(tracker.track('page_view'),false);tracker.stop();
});

test('a response from before opt-out cannot discard a new session after re-enabling',async()=>{
  const env=environment(),calls=[];let completeOld;
  const tracker=createUsageTracker(env,(url,options)=>{
    calls.push(JSON.parse(options.body));
    return calls.length===1 ? new Promise(resolve=>{completeOld=()=>resolve({ok:true});}) : Promise.resolve({ok:true});
  });
  tracker.track('page_view');tracker.setEnabled(false);tracker.setEnabled(true);tracker.track('page_view');
  assert.equal(tracker.queued(),2);
  completeOld();await new Promise(resolve=>setTimeout(resolve,30));
  assert.equal(calls.length,3);assert.deepEqual(calls.slice(1).map(p=>p.event_name),['session_start','page_view']);
  assert.notEqual(calls[0].session_id,calls[1].session_id);assert.equal(tracker.queued(),0);tracker.stop();
});

test('a pending HTTP 429 backoff also applies to new events and explicit flushes',async()=>{
  const timers=[],calls=[];
  const env=environment({setTimeout:(fn,delay)=>timers.push({fn,delay})});
  const tracker=createUsageTracker(env,async(url,{body})=>{
    calls.push(JSON.parse(body).event_id);
    return {status:429,ok:false};
  });
  tracker.track('page_view'); await Promise.resolve();
  tracker.track('search'); await tracker.flush();
  assert.equal(calls.length,1);
  assert.equal(timers[0].delay,2000);
  await timers.shift().fn();
  assert.deepEqual(calls,[calls[0],calls[0]]);
  assert.equal(timers[0].delay,4000);
  tracker.stop();
});

// Deterministic browser lifecycle and local-only transport. Keep cancelled callbacks
// reachable to simulate a queued task that already left the browser's timer list.
function usagePage() {
  const events=()=>{
    const handlers=new Map();
    return {
      addEventListener(name,fn){handlers.set(name,fn);},
      emit(name,event={}){handlers.get(name)?.(event);}
    };
  };
  let clock=0;
  const timers=new Map(),intervals=new Set(),packets=[],preference=events();
  const document={...events(),visibilityState:'visible',getElementById:id=>id==='usage-consent'?preference:null};
  const env=environment({...events(),document,Date:{now:()=>clock},
    setTimeout(fn,delay){timers.set(fn,delay);return fn;},clearTimeout:fn=>timers.delete(fn),
    setInterval(fn){intervals.add(fn);return fn;},clearInterval:fn=>intervals.delete(fn),
    fetch:async(url,{body})=>{packets.push(JSON.parse(body));return {ok:true};}
  });
  const drain=async()=>{
    await Promise.resolve();
    for(const [fn,delay] of timers) if(!delay){timers.delete(fn);await fn();await Promise.resolve();}
  };
  bindPage(env);
  return {env,document,preference,timers,intervals,packets,drain,
    tick:ms=>{clock+=ms;},
    toggle:checked=>{preference.checked=checked;preference.emit('change');},
    input:()=>document.emit('input',{target:{id:'q',value:'ineligible'}})};
}

test('opt-out cancels deferred searches, ignores disabled actions and syncs the latest stored preference without echo',async()=>{
  const {env,document,preference,timers,packets,drain,toggle,input}=usagePage();
  const key='cefavela.research.usage.v1';
  await drain();
  const initial=packets.length;
  input();const [pending]=timers.keys();
  toggle(false);assert.equal(timers.size,0);
  input();document.emit('research:territory',{detail:{territory_level:'state',territory_id:'SP'}});
  assert.equal(timers.size,0);
  toggle(true);pending();await drain();
  assert.equal(packets.length,initial);
  input();const [remotePending]=timers.keys();
  const persist=env.localStorage.setItem;
  const writes=[];
  env.localStorage.setItem=(k,v)=>{writes.push(k);persist(k,v);};
  persist(key,'off');env.emit('storage',{key,newValue:'off'});
  assert.equal(preference.checked,false);assert.equal(timers.size,0);
  input();assert.equal(timers.size,0);
  persist(key,'on');env.emit('storage',{key,newValue:'off'}); // stale notification
  assert.equal(preference.checked,true);assert.equal(env.localStorage.getItem(key),'on');
  env.emit('storage',{key,newValue:'on'});
  assert.equal(preference.checked,true);assert.deepEqual(writes,[]);
  remotePending();await drain();assert.equal(packets.length,initial);
  document.emit('change',{target:{id:'cefavela-only'}});await drain();
  assert.equal(packets.at(-1).properties.filter,'collection');
  assert.notEqual(packets.at(-1).session_id,packets[0].session_id);
});

test('filter shortcuts count once, discard query chips and never transmit their labels or values',async()=>{
  const {document,drain,packets}=usagePage();
  const secret='typed-private@example.invalid';
  const click=(selector,dataset={})=>{
    const target={tagName:'BUTTON',dataset,textContent:secret,value:secret,
      closest:()=>target,matches:query=>query.split(',').some(part=>part.trim()===selector)};
    document.emit('click',{target});
  };
  click('[data-suggestion-kind="theme"]',{suggestionKind:'theme'});
  click('.theme-tag');
  for(const filter of ['theme','period','cefavelaOnly','q',secret])click('.filter-chip[data-filter]',{filter});
  document.emit('change',{target:{id:'cefavela-only',value:secret}});
  await drain();
  assert.deepEqual(packets.filter(p=>p.event_name==='filter').map(p=>p.properties),
    ['theme','theme','theme','period','collection','collection'].map(filter=>({filter})));
  assert.ok(!JSON.stringify(packets).includes(secret));
});

test('heartbeat counts visible time only and resumes once after a history-cache restore',async()=>{
  const {env,document,intervals,packets,drain,toggle,tick}=usagePage();
  const visible=value=>{document.visibilityState=value?'visible':'hidden';document.emit('visibilitychange');};
  const beat=async()=>{assert.equal(intervals.size,1);[...intervals][0]();await drain();};
  await drain();
  visible(false);tick(29000);visible(true);tick(1000);await beat();
  toggle(false);tick(28000);toggle(true);tick(2000);await beat();
  tick(1000);env.emit('pagehide',{persisted:true});assert.equal(intervals.size,0);
  tick(51000);env.emit('pageshow',{persisted:true});tick(2000);await beat();
  assert.deepEqual(packets.filter(p=>p.event_name==='heartbeat').map(p=>p.active_seconds),[1,2,3]);
});
