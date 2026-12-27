import { MAIN } from './config.mjs'
import { unseal } from './pages.mjs'
import { item } from './edge.mjs'
import { resolveLegacyBooking } from './booking.mjs'
import { resolveLegacyInbox, screenLegacy, legacyReply } from './sales.mjs'

// Prior Main appointments never enter the new-booking pipeline. A signed
// inbound message is the only trigger, and the only possible action is an
// identity reply for one of the previously verified pending questions.
const key='legacy-questions'
export async function prepareMainReply(event,ctx) {
  const {c,q,mode,store,eligible,mainBooking=resolveLegacyBooking,mainInbox=resolveLegacyInbox,
    mainHistory=screenLegacy}=ctx
  if(!MAIN || event.type!=='message.received'||event.pn!==MAIN||!/^AC[\w-]+$/.test(event.id)||
    mode?.live!==true||mode.replies!==true||!Number.isSafeInteger(mode.since)||mode.since<=0||
    !eligible)return null
  const raw=await item(key)
  if(!raw)return null
  const plan=unseal(key,raw)
  const upcoming=r=>Number.isSafeInteger(r.startMs)&&r.startMs>Date.now()
  if(!plan || !Array.isArray(plan.pending)||plan.pending.length!==2||plan.cutover!==mode.since||
    !/^[A-Za-z]+$/.test(plan.previousFirst)||!plan.pending.some(upcoming))return null
  const m=await q.get('/messages/'+event.id)
  const received=Date.parse(m.createdAt)
  const fresh=()=>received>=mode.since&&received<=Date.now()&&Date.now()-received<900000
  if(!fresh()||m.id!==event.id||m.direction!=='incoming'||m.phoneNumberId!==MAIN||
    m.to?.length!==1 || !/^\+[1-9]\d{7,14}$/.test(m.from))return null
  const matches=plan.pending.filter(r=>m.from===r.phone)
  if(matches.length!==1||!upcoming(matches[0]))return null
  const row=matches[0], uri=row.uri
  if(await store.get('cancel:'+uri)||await store.get('sms:reply:'+row.phone))return null
  const verify=async()=>{
    const booking=await mainBooking(c,uri,plan.eventType)
    if(!booking||booking.phone!==row.phone||booking.uri!==uri||booking.host!==row.host||
      booking.startMs!==row.startMs||!(booking.createdMs<mode.since))return null
    const inbox=await mainInbox(q,booking)
    if(!inbox||inbox.pn!==MAIN||inbox.number!==m.to[0]||
      !await mainHistory(q,booking,inbox,m.id,plan.previousFirst))return null
    return {booking,inbox}
  }
  const initial=await verify()
  if(!initial||!await eligible(initial.booking,event.id))return null
  const latest=await verify()
  if(!latest||latest.inbox.userId!==initial.inbox.userId||
    latest.booking.email!==initial.booking.email||latest.booking.fullName!==initial.booking.fullName||
    !await eligible(latest.booking,event.id)||await store.get('cancel:'+uri)||
    !upcoming(row)||!fresh())return null
  return {...latest,uri,step:'reply',content:legacyReply()}
}

// Read-only check on the pending threads. No message body, ID or individual
// opt-out result goes into logs, and it cannot acquire a send reservation.
export async function checkPending(q,lookup) {
  const raw=await item(key)
  if(!raw)return 'none'
  const {pending}=unseal(key,raw)
  if(pending?.length!==2)return 'held'
  const active=pending.filter(r=>r.startMs>Date.now())
  if(!active.length)return 'closed'
  for(const {phone} of active){
    const rows=await lookup(q,phone)
    if(rows.length!==1 || rows[0].phoneNumber!==phone || typeof rows[0].optedOut!=='boolean')return 'check-opt-outs'
    if(rows[0].optedOut)return 'suppressed'
    const records=await q.list('/messages',{to:phone,direction:'outgoing'})
    if(!records.some(m=>m.phoneNumberId===MAIN))return 'check-history'
  }
  return 'verified'
}
