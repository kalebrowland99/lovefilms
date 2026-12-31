import test from 'node:test';
import assert from 'node:assert/strict';
process.env.QUICK_CALL_CONFIG=JSON.stringify({ORG:'https://api.calendly.com/organizations/example',EVENT:'https://api.calendly.com/event_types/example',HOSTS:{s:{email:'s@example.com'},p:{email:'p@example.com'}}});
const {verifiedSalesHosts,currentSalesHosts}=await import('../lib/quick-call/booking.mjs');
const {eligibleRecovery,reconcileBookings}=await import('../lib/quick-call/recovery.mjs');
const org='https://api.calendly.com/organizations/example';
const hosts={s:{email:'s@example.com'},p:{email:'p@example.com'}};
const row=(uri,email,organization=org)=>({organization,user:{uri,email}});
test('departure leaves the remaining approved identity authorized',()=>{
  assert.deepEqual(verifiedSalesHosts([row('s','s@example.com'),row('new','new@example.com')],hosts,org),['s']);
});
test('both approved reps remain routable',()=>{
  assert.deepEqual(verifiedSalesHosts([row('s','s@example.com'),row('p','p@example.com')],hosts,org),['s','p']);
});
test('unapproved, wrong-email, wrong-organization and duplicate memberships do not authorize a send',()=>{
  assert.deepEqual(verifiedSalesHosts([row('new','new@example.com'),row('s','wrong@example.com'),row('p','p@example.com','other')],hosts,org),[]);
  assert.deepEqual(verifiedSalesHosts([row('s','s@example.com'),row('s','s@example.com'),row('p','p@example.com')],hosts,org),['p']);
  assert.deepEqual(verifiedSalesHosts(null,hosts,org),[]);
});

const now=Date.parse('2026-12-31T15:30:00Z'), created=new Date(now-20*60*1000).toISOString();
const e={uri:'https://api.calendly.com/scheduled_events/example',event_type:'https://api.calendly.com/event_types/example',status:'active',created_at:created,start_time:new Date(now+3600000).toISOString(),event_memberships:[{user:'s'}]};
const i={uri:e.uri+'/invitees/example',event:e.uri,created_at:created,status:'active',rescheduled:false};
const mode={live:true,since:now-86400000};
test('recovery only after webhook window and before future call, with verified current assignee',()=>{
  assert.equal(eligibleRecovery(e,i,mode,now,['s']),true);
  for(const bad of [{...i,status:'canceled'},{...i,rescheduled:true},{...i,created_at:new Date(now-1000).toISOString()},{...i,created_at:new Date(now-91*60000).toISOString()}])assert.equal(eligibleRecovery(e,bad,mode,now,['s']),false);
  assert.equal(eligibleRecovery(e,i,mode,now,['p']),false);
  assert.equal(eligibleRecovery({...e,start_time:new Date(now-1000).toISOString()},i,mode,now,['s']),false);
  assert.equal(eligibleRecovery(e,i,{live:false,since:mode.since},now,['s']),false);
});
test('recovery scan queues a separate work item only for a verified active booking',async()=>{
  const c={async list(path){if(path==='/organization_memberships')return [row('s','s@example.com')];if(path==='/scheduled_events')return [e,{...e,event_type:'other'}, {...e,event_memberships:[{user:'p'}]}];if(path===e.uri+'/invitees')return [i,{...i,status:'canceled'}];throw Error(path)}};
  const queued=[];const store={async enqueue(key,event){queued.push({key,event})}};
  assert.equal(await reconcileBookings(c,store,mode,now),1);
  assert.deepEqual(queued,[{key:'recovery:intro:'+i.uri,event:{type:'invitee.created',id:i.uri,recovery:true}}]);
});

test('restricted production token falls back to individually verified event membership',async()=>{
  const c={async list(path){if(path==='/organization_memberships')throw Object.assign(Error('forbidden'),{status:403});if(path==='/event_type_memberships')return [{member:{uri:'s',email:'s@example.com',current_organization:org}},{member:{uri:'new',email:'new@example.com'}}];throw Error(path)}};
  assert.deepEqual(await currentSalesHosts(c),['s']);
  assert.deepEqual(await currentSalesHosts({async list(path){if(path==='/organization_memberships')return [];throw Error('must not bypass empty org roster')}}),[]);
  await assert.rejects(currentSalesHosts({async list(){throw Object.assign(Error('offline'),{status:503})}}),{status:503});
});
