import test from 'node:test';
import assert from 'node:assert/strict';
import {sanitizeProperties,hasPrivacySignal,isResearchLocation,createUsageTracker} from '../assets/telemetry.js';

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
