import './fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,randomBytes} from 'node:crypto'
import {signingKey,seal,open,auth} from '../lib/quick-call/ledger.mjs'
import {HOSTS,SALES,MAIN,EVENT,ORG,URL_BOOK,QUO_EVENTS,CAL_EVENTS} from '../lib/quick-call/config.mjs'
import {accept} from '../lib/quick-call/events.mjs'
import {dispatch} from '../lib/quick-call/worker.mjs'
import {connectCalendly,connectQuo} from '../lib/quick-call/register.mjs'
process.env.QUICK_CALL_SECRET=randomBytes(32).toString('hex')
const event='https://api.calendly.com/scheduled_events/fixture'
const uri=event+'/invitees/fixture',host=Object.keys(HOSTS)[0],pn=SALES[0]
const now=Date.now(),startMs=now+3600000,createdMs=now-10000
const booking={event,uri,first:'Jordan',startMs,createdMs,host,phone:'+12025550107'}
const mode={live:true,since:now-30000,replies:true}
const fake=()=>{
 const data=new Map(),writes=[]
 const store={get:async k=>data.get(k),put:async(k,v)=>data.set(k,v),insert:async(k,v)=>{
    if(data.has(k))return false;data.set(k,v);return true
 },enqueue:async(k,v)=>{await store.insert('job:'+k,v);return k}}
 return {data,store,mode,writes,resolve:async()=>booking,inboxFor:async()=>({pn,userId:'USsales',number:'+12025550101'}),
    check:async()=>true,site:async()=>true,
    c:{get:async url=>url===uri?{status:'active',uri,rescheduled:false}:{status:'active',event_memberships:[{user:host}],start_time:new Date(startMs).toISOString()}},
    q:{post:async(path,body)=>{writes.push(body);return {id:'ACsent'+writes.length}},get:async id=>({id:id.split('/').at(-1),phoneNumberId:pn,from:booking.phone,to:['+12025550101'],direction:'incoming',createdAt:new Date().toISOString()})}}
}
const intro={type:'invitee.created',id:uri}
test('sealed data requires correct key and document, cron is fail-closed',()=>{
 const x=seal('one',{phone:booking.phone});assert.ok(!x.includes(booking.phone))
 assert.deepEqual(open('one',x),{phone:booking.phone});assert.throws(()=>open('two',x))
 assert.equal(auth(null),false);process.env.CRON_SECRET=randomBytes(32).toString('hex')
 assert.equal(auth('Bearer '+process.env.CRON_SECRET),true);assert.equal(auth('Bearer bogus'),false)
})
test('Calendly retries collapse, tampering rejected, cancellation blocks subsequent action',async()=>{
 const {store,data}=fake()
 async function emit(type,tamper=false){
 const raw=JSON.stringify({event:type,payload:{uri,status:'active',scheduled_event:{event_type:EVENT}}})
 const t=Math.floor(Date.now()/1000),sig=createHmac('sha256',signingKey()).update(t+'.'+raw).digest('hex')
 return accept('calendly',new Headers({'calendly-webhook-signature':'t='+t+',v1='+sig}),tamper?raw+' ':raw,store)}
 assert.equal((await emit('invitee.created',true)).status,401)
 await emit('invitee.created');await emit('invitee.created');assert.equal([...data.keys()].filter(k=>k.startsWith('job:')).length,1)
 await emit('invitee.canceled');assert.ok(await store.get('cancel:'+uri))
})
test('Quo sample cannot become a lead; real retries dedupe by activity',async()=>{
 const {store,data}=fake()
 const key=randomBytes(32)
 await store.put('quo',{key:'whsec_'+key.toString('base64'),org:'ORlive'})
 async function emit(org,id){
 const raw=JSON.stringify({type:'message.received',data:{context:{orgId:org,phoneNumberId:pn},resource:{id:'ACincoming'}}})
 const t=Math.floor(Date.now()/1000),mac=createHmac('sha256',key).update(id+'.'+t+'.'+raw).digest('base64')
 return accept('quo',new Headers({'webhook-id':id,'webhook-timestamp':String(t),'webhook-signature':'v1,'+mac}),raw,store)}
 await emit('ORsampleorg','one');assert.ok(await store.get('quo-test-ok'))
 await emit('ORother','two');assert.equal(data.size,2)
 await emit('ORlive','three');await emit('ORlive','four');assert.equal([...data.keys()].filter(k=>k.startsWith('job:')).length,1)
})
test('no SMS in observation mode or after cancellation, reassignment, late arrival or unsafe history',async()=>{
 for(const twist of [a=>a.mode='observe',a=>a.data.set('cancel:'+uri,true),a=>a.mode={...mode,since:Date.now()},a=>a.check=async()=>false,a=>a.site=async()=>false,a=>a.inboxFor=async()=>null]){
   const a=fake();twist(a);await dispatch(intro,a);assert.equal(a.writes.length,0)
 }
})
test('duplicate concurrent callbacks reserve only one SMS and uncertain sends never retry',async()=>{
 const a=fake();await Promise.all(Array.from({length:8},()=>dispatch(intro,a)));assert.equal(a.writes.length,1)
 const b=fake();b.q.post=async()=>{b.writes.push(1);throw Error('timeout')}
 assert.equal(await dispatch(intro,b),'uncertain-send');assert.equal(await dispatch(intro,b),'duplicate');assert.equal(b.writes.length,1)
})
test('delivery leads to one question; no reply without HoneyBook check',async()=>{
 const a=fake();await dispatch(intro,a)
 const d={type:'message.delivered',id:'ACsent1',pn}
 await dispatch({...d,pn:SALES[1]},a);assert.equal(a.writes.length,1)
 await dispatch(d,a);await dispatch(d,a);assert.equal(a.writes.length,2)
 const answer={type:'message.received',id:'ACanswer',pn}
 assert.equal(await dispatch(answer,a),'needs-honeybook-review');assert.equal(a.writes.length,2)
 a.eligible=async()=>true;await dispatch(answer,a);await dispatch(answer,a);assert.equal(a.writes.length,3)
 assert.ok(a.writes.every(x=>x.from===pn && x.to.length===1 && x.to[0]===booking.phone))
})
test('registration is idempotent and preserves unrelated subscriptions',async()=>{
 const {store}=fake(),cal=[],quo=[]
 const c={get:async p=>p===EVENT?{uri:EVENT,active:true,scheduling_url:URL_BOOK,pooling_type:'round_robin'}:{current_organization:ORG},
 list:async p=>p==='/event_type_memberships'?Object.keys(HOSTS).map(uri=>({member:{uri,email:HOSTS[uri].email}})):[{callback_url:'https://example.test/other'},...cal],
 post:async (p,b)=>{cal.push({uri:'test-uri',callback_url:b.url,events:b.events,state:'active'});return cal[0]}}
 const q={list:async()=>quo,post:async(p,b)=>{if(p.endsWith('/test'))return {}
 quo.push({...b,apiVersion:'2026-03-30',id:'WHfixture',key:'whsec_fixture',orgId:'ORlive'});return quo[0]}}
 for(let n=0;n<2;n++){
 assert.equal(await connectCalendly(c,store),'active')
 assert.equal(await connectQuo(q,store,async(_,h)=>({pn:SALES[Object.keys(HOSTS).indexOf(h)]})),'waiting-for-signed-test')
 }
 assert.equal(cal.length,1);assert.equal(quo.length,1);assert.deepEqual(cal[0].events,CAL_EVENTS);assert.deepEqual(quo[0].events,QUO_EVENTS)
})
test('Main only replies to future inbound answers on two pre-cleared appointments, deduplicating by recipient',async t=>{
 const {getPublicKey,sealEnvelope}=await import('../lib/quick-call/pages.mjs')
 process.env.QUICK_CALL_EDGE_ID='ecfg_legacy'
 process.env.QUICK_CALL_EDGE_TOKEN='test'
 const old={...booking,createdMs:mode.since-1000}
 const plan={cutover:mode.since,eventType:'type',previousFirst:'Alex',pending:[old,{...old,phone:'+12025550108',uri:'other'}]}
 const blob=sealEnvelope(getPublicKey(),'legacy-questions',plan)
 t.mock.method(globalThis,'fetch',async()=>Response.json(blob))
 const input={type:'message.received',id:'ACincoming',pn:MAIN}
 const setup=()=> {
   const a=fake()
   a.mainBooking=async()=>old
   a.mainInbox=async()=>({pn:MAIN,userId:'USowner',number:'+12025550101'})
   a.mainHistory=async()=>true
   a.eligible=async()=>true
   a.q.get=async()=>({id:input.id,from:old.phone,to:['+12025550101'],phoneNumberId:MAIN,direction:'incoming',createdAt:new Date().toISOString()})
   return a
 }
 for(const change of [a=>a.mode={...mode,replies:false},a=>a.eligible=async()=>false,
   a=>a.data.set('cancel:'+uri,true),a=>a.mainHistory=async()=>false,
   a=>a.mainBooking=async()=>({...old,host:'other'}),
   a=>a.mainInbox=async()=>null,a=>a.mode={...mode,since:now},
   a=>{const get=a.q.get;a.q.get=async()=>({...await get(),from:'+12025550109'})},
   a=>{const get=a.q.get;a.q.get=async()=>({...await get(),createdAt:new Date(mode.since-1000).toISOString()})}]){
   const a=setup(); change(a);await dispatch(input,a);assert.equal(a.writes.length,0)
 }
 const a=setup()
 await Promise.all([dispatch(input,a),dispatch(input,a)])
 assert.equal(a.writes.length,1)
 assert.equal(a.writes[0].from,MAIN)
 assert.ok(a.writes[0].content.startsWith('Perfect!!'))
})
