import { resolveBooking, currentSalesHosts } from './booking.mjs'
import { resolveInbox, screen, sms } from './sales.mjs'
import { ORIGIN, URL_BOOK, SALES } from './config.mjs'
import { item } from './edge.mjs'

const windowMs = 15*60000
const recoveryMs = 90*60000
const fresh = (ms,cutover,recovery=false) => Number.isFinite(ms) && ms>=cutover && ms<=Date.now() && Date.now()-ms<(recovery?recoveryMs:windowMs)
export async function websiteOk() {
  const res=await fetch(ORIGIN+'/calendly',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)})
  return res.ok && (await res.text()).includes(URL_BOOK)
}
export async function dispatch(event,ctx){
  const {c,q,store,mode,resolve=resolveBooking,inboxFor=resolveInbox,check=screen,site=websiteOk}=ctx
  const enabled=mode?.live===true && Number.isSafeInteger(mode.since) && mode.since>0
  const {type,id,pn}=event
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
  // Incoming conversations belong to a human in Quo. Even a replayed job
  // from a previous deployment must never generate a third pre-call SMS.
  if(type==='message.received')return 'manual-reply'
  let uri,step,prior=null,requiredPn,recovery=event.recovery===true
  if(type==='invitee.created'){
    uri=id
    step='intro'
  }else if(type==='message.delivered'){
    const sent=await store.get('out:'+id)
    if(!sent || sent.step!=='intro' || sent.pn!==pn || await store.get('failed:'+id))return 'ignored-delivery'
    step='question'; prior=id; uri=sent.uri;requiredPn=sent.pn;recovery=recovery||sent.recovery===true
  }else return 'ignored'
  if(await store.get('cancel:'+uri))return 'cancelled'
  const booking=await resolve(c,uri)
  if(!booking)return 'ineligible'
  // If the original intro was accepted but its delivery event was missed, use
  // the persisted provider ID to recover the second part through normal checks.
  if(recovery && step==='intro'){
    const sent=await store.get('sms:intro:'+booking.phone)
    if(sent?.state==='accepted' && sent.uri===uri && /^AC[\w-]+$/.test(sent.id) && SALES.includes(sent.pn)){
      const out=await store.get('out:'+sent.id)
      if(out?.step==='intro' && out.uri===uri && out.pn===sent.pn){
        await store.enqueue('recovery:verify:'+sent.id,{type:'message.delivered',id:sent.id,pn:sent.pn,recovery:true})
        return 'recovery-delivery-check'
      }
      return 'held-reservation'
    }
    if(sent)return 'held-reservation'
  }
  const start=booking.createdMs
  if(!fresh(start,enabled?mode.since:0,recovery))return 'outside-window'
  const inbox=await inboxFor(q,booking.host)
  if(!inbox || (requiredPn && requiredPn!==inbox.pn))return 'assignment-changed'
  if(!await site())return 'website-mismatch'
  if(!await check(q,booking,inbox,step,prior))return 'held-history'
  if(!enabled)return 'observed'
  if(recovery && step==='intro' && Date.now()-start<windowMs)return 'recovery-too-early'
  const [i,e,current,hosts]=await Promise.all([c.get(uri),c.get(booking.event),inboxFor(q,booking.host),currentSalesHosts(c)])
  if(!hosts.includes(booking.host) || !current || current.pn!==inbox.pn || current.userId!==inbox.userId || current.number!==inbox.number ||
    i.status!=='active'||i.old_invitee||i.new_invitee||i.rescheduled!==false||i.uri!==uri||
    e.status!=='active'||e.event_memberships?.length!==1||e.event_memberships[0].user!==booking.host ||
    Date.parse(e.start_time)!==booking.startMs || booking.startMs<=Date.now() ||
    !await check(q,booking,inbox,step,prior) || await store.get('cancel:'+uri) || !fresh(start,mode.since,recovery))return 'held-recheck'
  return commitSMS(q,store,{uri,booking,inbox,step,content:sms(step,booking),recovery})
}

async function commitSMS(q,store,{uri,booking,inbox,step,content,recovery}){
  if(!['intro','question'].includes(step) || !SALES.includes(inbox.pn))return 'manual-reply'
  // Atomic, non-expiring reservation. Never retry an uncertain vendor POST.
  const reservation='sms:'+step+':'+booking.phone
  if(!await store.insert(reservation,{uri,pn:inbox.pn,at:Date.now(),state:'reserved'}))return 'duplicate'
  let sent
  try{
    sent=await q.post('/messages',{content,from:inbox.pn,to:[booking.phone],senderUserId:inbox.userId})
    if(!/^AC[\w-]+$/.test(sent.id)||['failed','undelivered'].includes(sent.status))return 'uncertain-send'
    const data={step,pn:inbox.pn,uri,id:sent.id,at:Date.now(),recovery}
    await store.put('out:'+sent.id,data)
    await store.put(reservation,{...data,state:'accepted'})
  }catch{return 'uncertain-send'}
  // Delivery webhook can win the race with persistence of the new message ID.
  // A separate check uses the same non-expiring question reservation.
  if(step==='intro')await store.enqueue('verify:'+sent.id,{type:'message.delivered',id:sent.id,pn:inbox.pn,recovery})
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
