import { after } from 'next/server'
import { db } from '@/lib/firebase'
import { configured } from './config.mjs'
import { workQueue, auth } from './ledger.mjs'
import { calendlyClient } from './calendly.mjs'
import { quoClient } from './quo.mjs'
import { resolveInbox } from './sales.mjs'
import { connectCalendly, connectQuo } from './register.mjs'
import { accept } from './events.mjs'
import { processJob,websiteOk } from './worker.mjs'
import { eligible } from './protection.mjs'
import { item } from './edge.mjs'

function context(){
  if(!db || process.env.VERCEL_ENV!=='production' || !configured())throw Error('Configuration unavailable')
  return {eligible,store:workQueue(db), c:calendlyClient(process.env.QUICK_CALL_CALENDLY_TOKEN), q:quoClient(process.env.QUICK_CALL_QUO_KEY)}
}
export async function receive(request,provider) {
  if(Number(request.headers.get('content-length'))>4000000)return new Response(null,{status:413})
  try{
    const ctx=context()
    const {status,job}=await accept(provider,request.headers,await request.text(),ctx.store)
    if(job)after(()=>processJob(job,ctx))
    return new Response(null,{status})
  }catch{
    console.error('Quick Call intake unavailable',provider)
    return new Response(null,{status:503})
  }
}
async function probe(name,run){
  try{return await run()}catch(e){
    const status=Number(e?.status)||0
    console.error('Quick Call setup check failed',name,status,e?.code===7?'database-denied':'')
    return 'error-'+status
  }
}
export async function control(request){
  if(!auth(request.headers.get('authorization')))return new Response(null,{status:401})
  try{
    const ctx=context()
    const {store,c,q}=ctx
    const prior=await store.get('health')
    if(await store.lease('setup',prior?.quo==='active-tested' && prior?.calendar==='active'? 30*60000:55000)){
      const [calendar,quo,website,mode]=await Promise.all([
        probe('calendar',()=>connectCalendly(c,store)),
        probe('quo',()=>connectQuo(q,store,resolveInbox)),
        probe('website',websiteOk),
        probe('mode',async()=>{const m=await item('mode');return m==='observe'?'observe':m?.live===true?'live':'inactive'})
      ])
      console.info('Quick Call checks',calendar,quo,website,mode)
      await store.put('health',{at:Date.now(),calendar,quo,website,mode})
    }
    for(const id of await store.ready())await processJob(id,ctx)
    return new Response(null,{status:204})
  }catch(e){
    console.error('Quick Call scheduler unavailable',Number(e?.code)||0)
    return new Response(null,{status:503})
  }
}
