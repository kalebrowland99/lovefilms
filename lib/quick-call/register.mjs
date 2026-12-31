import {ORG, EVENT, URL_BOOK, SALES, MAIN, HOSTS, QUO_EVENTS, CAL_EVENTS, ORIGIN} from './config.mjs'
import {signingKey} from './ledger.mjs'
import {currentSalesHosts} from './booking.mjs'
const same = (a,b) => Array.isArray(a) && a.length === b.length && b.every(id=>a.includes(id))
const base = ORIGIN + '/api/quick-call/'
export async function connectCalendly(c,store) {
  const url = base+'calendly'
  const [owner, type, members] = await Promise.all([
    c.get('/users/me'), c.get(EVENT), currentSalesHosts(c)
  ])
  if(owner.current_organization!==ORG || type.uri!==EVENT || !type.active ||
    type.scheduling_url!==URL_BOOK || type.pooling_type!=='round_robin' ||
    !members.length) return 'host-mismatch'
  const find = async () => (await c.list('/webhook_subscriptions',{scope:'organization',organization:ORG})).filter(w=>w.callback_url===url)
  const previous = await store.get('calendly')
  let rows=await find()
  if (!rows.length && !previous) {
    if(!await store.insert('cal-register',{at:Date.now()})) return 'check-registration'
    const created=await c.post('/webhook_subscriptions',{scope:'organization',organization:ORG,url,events:CAL_EVENTS,signing_key:signingKey()})
    await store.put('calendly',{id:created.uri})
    rows=await find()
  }
  const saved=await store.get('calendly')
  if(!saved || !saved.id || rows.length!==1 || rows[0].uri!==saved.id ||
      rows[0].state!=='active' || rows[0].retry_started_at || !same(rows[0].events,CAL_EVENTS)) return 'check-subscription'
  return 'active'
}
export async function connectQuo(q,store,resolveInbox,activeHosts=Object.keys(HOSTS)) {
  const url=base+'quo', approved=[...SALES,MAIN]
  const routes=[]
  if(!Array.isArray(activeHosts)||!activeHosts.length||activeHosts.some(h=>!Object.hasOwn(HOSTS,h)))return 'assignment-mismatch'
  for(const host of activeHosts) {
    const route=await resolveInbox(q,host)
    if(!route) return 'assignment-mismatch'
    routes.push(route.pn)
  }
  if(new Set(routes).size!==routes.length||routes.some(pn=>!SALES.includes(pn)))return 'assignment-mismatch'
  let saved=await store.get('quo')
  const find=async()=> (await q.list('/webhooks')).filter(w=>w.url===url)
  let rows=await find()
  if(!saved && !rows.length) {
    if(!await store.insert('quo-register',{at:Date.now()}))return 'check-registration'
    const created=await q.post('/webhooks',{url,events:QUO_EVENTS,resourceIds:approved,label:'Quick Call sales routing',status:'enabled'})
    if(!created.key?.startsWith('whsec_') || !created.id)throw Error('Missing webhook key')
    saved={id:created.id,key:created.key,org:created.orgId}
    await store.put('quo',saved)
    rows=await find()
  }
  if(!saved || !saved.org || rows.length!==1 || rows[0].id!==saved.id || rows[0].status!=='enabled' ||
    rows[0].orgId!==saved.org || rows[0].apiVersion!=='2026-03-30' || !same(rows[0].events,QUO_EVENTS) || !same(rows[0].resourceIds,approved))return 'check-subscription'
  if(!await store.get('quo-test-ok') && await store.insert('quo-test-call',{at:Date.now()})){
    const test=await q.post('/webhooks/'+saved.id+'/events/test',{eventType:'call.completed'})
    if(test?.resource?.id && await store.get('signed-sample:'+test.resource.id))await store.put('quo-test-ok',{at:Date.now()})
  }
  return await store.get('quo-test-ok') ? 'active-tested' : 'waiting-for-signed-test'
}
