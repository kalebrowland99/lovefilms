import { classifier } from './intent.mjs'
import { resolveBooking } from './booking.mjs'
import { resolveInbox, screen, sms } from './sales.mjs'
import { prepareMainReply } from './legacy.mjs'
import { ORIGIN, URL_BOOK, SALES, MAIN } from './config.mjs'
import { item } from './edge.mjs'

const windowMs = 15*60000
const fresh = (ms,cutover) => Number.isFinite(ms) && ms>=cutover && ms<=Date.now() && Date.now()-ms<windowMs
export async function websiteOk() {
  const res=await fetch(ORIGIN+'/calendly',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)})
  return res.ok && (await res.text()).includes(URL_BOOK)
}
export async function dispatch(event,ctx){
  const {c,q,store,mode,resolve=resolveBooking,inboxFor=resolveInbox,check=screen,site=websiteOk}=ctx
  const enabled=mode?.live===true && Number.isSafeInteger(mode.since) && mode.since>0
  const {type,id,pn}=event
  const decide=classifier()
  if(type.startsWith('call.')){
    const call=await q.get('/calls/'+id,{include:'summary,voicemail'})
    if(call.id!==id || call.phoneNumberId!==pn || !call.answeredAt || !call.completedAt || !(call.duration>0) || call.voicemail)return 'no-attended-call'
    // A call alone never proves that a proposal was issued. The HoneyBook
    // smart_file.sent / notes_ready subscriber runs the gated recap workflow.
    await store.put('call:'+id,{pn,end:call.completedAt,summary:call.summary?.status==='completed'})
    return 'call-indexed'
  }
  if(type==='message.failed' || type==='message.undelivered'){
    await store.insert('failed:'+id,{at:Date.now()})
    return 'delivery-failed'
  }
  if(type==='message.received' && pn===MAIN){
    if(!enabled || mode.replies!==true)return 'legacy'
    const intent=await prepareMainReply(event,{...ctx,decide})
    if(!intent)return 'legacy-held'
    return commitSMS(q,store,intent)
  }
  let uri,step,prior=null,requiredPn,receivedMs
  if(type==='invitee.created'){
    uri=id
    step='intro'
  }else if(type==='message.delivered'){
    const sent=await store.get('out:'+id)
    if(!sent || sent.step!=='intro' || sent.pn!==pn || await store.get('failed:'+id))return 'ignored-delivery'
    step='question'; prior=id; uri=sent.uri;requiredPn=sent.pn
  }else if(type==='message.received'){
    if(!SALES.includes(pn))return 'legacy'
    const m=await q.get('/messages/'+id)
    if(m.id!==id || m.direction!=='incoming' || m.phoneNumberId!==pn || !m.from || m.to?.length!==1)return 'wrong-inbox'
    const match=await store.get('phone:'+pn+':'+m.from)
    if(!match || match.pn!==pn || match.phone!==m.from)return 'no-match'
    receivedMs=Date.parse(m.createdAt)
    uri=match.uri;step='reply';prior=id;requiredPn=pn
  }else return 'ignored'
  if(await store.get('cancel:'+uri))return 'cancelled'
  const booking=await resolve(c,uri)
  if(!booking)return 'ineligible'
  if(step==='reply' && (await store.get('phone:'+pn+':'+booking.phone))?.uri!==uri)return 'no-match'
  const start=step==='reply'?receivedMs:booking.createdMs
  if(!fresh(start,enabled?mode.since:0))return 'outside-window'
  const inbox=await inboxFor(q,booking.host)
  if(!inbox || (requiredPn && requiredPn!==inbox.pn))return 'assignment-changed'
  if(!await site())return 'website-mismatch'
  if(!await check(q,booking,inbox,step,prior,decide))return 'held-history'
  if(!enabled)return 'observed'
  if(step==='reply'){
    // Only a verified, recent HoneyBook clearance for this actual invitee
    // can release an affirmative answer. Absent evidence: leave it to recovery.
    if(!mode.replies || !ctx.eligible || !await ctx.eligible(booking,id))return 'needs-honeybook-review'
  }
  const [i,e,current]=await Promise.all([c.get(uri),c.get(booking.event),inboxFor(q,booking.host)])
  if(!current || current.pn!==inbox.pn || current.userId!==inbox.userId || current.number!==inbox.number ||
    i.status!=='active'||i.old_invitee||i.new_invitee||i.rescheduled!==false||i.uri!==uri||
    e.status!=='active'||e.event_memberships?.length!==1||e.event_memberships[0].user!==booking.host ||
    Date.parse(e.start_time)!==booking.startMs || booking.startMs<=Date.now() ||
    !await check(q,booking,inbox,step,prior,decide) || await store.get('cancel:'+uri) || !fresh(start,mode.since))return 'held-recheck'
  return commitSMS(q,store,{uri,booking,inbox,step,content:sms(step,booking)})
}

async function commitSMS(q,store,{uri,booking,inbox,step,content}){
  // Atomic, non-expiring reservation. Never retry an uncertain vendor POST.
  const reservation='sms:'+step+':'+booking.phone
  if(!await store.insert(reservation,{uri,pn:inbox.pn,at:Date.now(),state:'reserved'}))return 'duplicate'
  let sent
  try{
    sent=await q.post('/messages',{content,from:inbox.pn,to:[booking.phone],senderUserId:inbox.userId})
    if(!/^AC[\w-]+$/.test(sent.id)||['failed','undelivered'].includes(sent.status))return 'uncertain-send'
    const data={step,pn:inbox.pn,uri,id:sent.id,at:Date.now()}
    await store.put('out:'+sent.id,data)
    await store.put('phone:'+inbox.pn+':'+booking.phone,{uri,phone:booking.phone,pn:inbox.pn})
    await store.put(reservation,{...data,state:'accepted'})
  }catch{return 'uncertain-send'}
  // Delivery webhook can win the race with persistence of the new message ID.
  // A separate check uses the same non-expiring question reservation.
  if(step==='intro')await store.enqueue('verify:'+sent.id,{type:'message.delivered',id:sent.id,pn:inbox.pn})
  return 'accepted-'+step
}
export async function processJob(id,ctx){
  const job=await ctx.store.claim(id)
  if(!job)return
  let result='dependency-error'
  try{
    const mode=await item('mode')
    result=await dispatch(job.event,{...ctx,mode})
  }catch(e){
    console.warn('Quick Call API check failed',job.event.type,Number(e?.status)||0)
  }
  const again=job.attempt<5 && Date.now()-job.entered<windowMs &&
    (result==='dependency-error'||(job.event.type==='message.delivered' && ['held-history','held-recheck'].includes(result)))
  await ctx.store.finish(id,result,again)
  console.info('Quick Call event',job.event.type,result)
}
