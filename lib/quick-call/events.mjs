import { CAL_EVENTS, QUO_EVENTS, MAIN, SALES, EVENT } from './config.mjs'
import { verifyCalendly } from './calendly.mjs'
import { verifyQuo } from './quo.mjs'
import { signingKey, digest } from './ledger.mjs'

const validInvitee = /^https:\/\/api\.calendly\.com\/scheduled_events\/[a-zA-Z0-9_-]{1,100}\/invitees\/[a-zA-Z0-9_-]{1,100}$/
const identifier = /^AC[a-zA-Z0-9_-]{3,128}$/
export async function accept(source,headers,raw,store) {
  if(Buffer.byteLength(raw)>4_000_000)return {status:413}
  const cal=source==='calendly'
  const credentials=cal?null:await store.get('quo')
  const valid=cal?verifyCalendly(headers,raw,signingKey()):verifyQuo(headers,raw,credentials?.key)
  if(!valid)return {status:401}
  let body
  try{body=JSON.parse(raw)}catch{return {status:400}}
  let event, delivery
  if(cal) {
    const p=body?.payload
    if(!CAL_EVENTS.includes(body?.event) || !validInvitee.test(p?.uri))return {status:200}
    if(p.scheduled_event?.event_type && p.scheduled_event.event_type!==EVENT)return {status:200}
    if(body.event==='invitee.canceled'){
      await store.insert('cancel:'+p.uri,{at:Date.now()})
      return {status:200}
    }
    if(p.old_invitee || p.rescheduled || p.new_invitee || p.status!=='active')return {status:200}
    event={type:body.event,id:p.uri}
    delivery='cal:'+body.event+':'+p.uri
  }else{
    const ctx=body?.data?.context, obj=body?.data?.resource
    if(!ctx || !obj || !QUO_EVENTS.includes(body.type))return {status:200}
    if(/^ORsample/i.test(ctx.orgId)||/^PNsample/i.test(ctx.phoneNumberId)||/^ACsample/i.test(obj.id)) {
      await store.put('quo-test-ok',{at:Date.now()})
      return {status:200}
    }
    // Acknowledge Quo without storing or processing incoming text.
    if(body.type==='message.received')return {status:200}
    const pn=ctx.phoneNumberId||obj.phoneNumberId
    if(!credentials.org || credentials.org!==ctx.orgId || ![...SALES,MAIN].includes(pn)){
      if(obj.id && body.type==='call.completed')await store.insert('signed-sample:'+obj.id,{at:Date.now()})
      return {status:200}
    }
    const id=body.type.startsWith('call.') ? obj.callId||obj.id : obj.id
    if(!identifier.test(id))return {status:200}
    event={type:body.type,id,pn}
    delivery='quo:'+headers.get('webhook-id')
  }
  const business=event.type+':'+event.id
  const stamp={at:Date.now(),business:digest(business)}
  // Durable job first. The provider can retry an interrupted write safely.
  const job=await store.enqueue(business,event)
  await store.insert('receipt:'+delivery,stamp)
  return {status:200,job}
}
