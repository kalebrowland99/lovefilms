import test from 'node:test'
import assert from 'node:assert/strict'
import { quoClient } from '../lib/quick-call/quo.mjs'
import { quoRateGate } from '../lib/quick-call/ledger.mjs'

const ok=()=>new Response(JSON.stringify({data:{id:'fake'}}),{status:200})
const fakeGate=()=>({
  takes:0, delays:[],
  async take(){this.takes++},
  async defer(ms){this.delays.push(ms)}
})

test('transient GET retries once and obtains another slot',async()=>{
  const gate=fakeGate()
  let calls=0
  const q=quoClient('fake-key',async()=>++calls===1?new Response(null,{status:503}):ok(),gate)
  assert.deepEqual(await q.get('/calls/fake'),{id:'fake'})
  assert.equal(calls,2)
  assert.equal(gate.takes,2)
  assert.deepEqual(gate.delays,[1000])
})
test('429 honors Retry-After and leaves long cooldown to worker',async()=>{
  const gate=fakeGate()
  let calls=0
  const q=quoClient('fake-key',async()=>{
    calls++
    return new Response(null,{status:429,headers:{'Retry-After':'60'}})
  },gate)
  await assert.rejects(q.get('/calls/fake'),{status:429})
  assert.equal(calls,1)
  assert.deepEqual(gate.delays,[60000])
})
test('writes never retry, including 429, 503 and unknown response',async()=>{
  for(const status of [429,503,0]){
    const gate=fakeGate()
    let calls=0
    const q=quoClient('fake-key',async()=>{
      calls++
      if(!status)throw Error('network')
      return new Response(null,{status})
    },gate)
    await assert.rejects(q.post('/messages',{synthetic:true}))
    assert.equal(calls,1)
    assert.equal(gate.takes,1)
    if(status===429)assert.deepEqual(gate.delays,[30000])
  }
})
test('no network request when gate is unavailable',async()=>{
  let calls=0
  const q=quoClient('fake-key',async()=>{calls++;return ok()},
    {async take(){throw Error('unavailable')},async defer(){}})
  await assert.rejects(q.get('/calls/fake'),/unavailable/)
  assert.equal(calls,0)
})
test('shared gate serializes independent clients and enforces cooldown',async()=>{
  const saved=process.env.QUICK_CALL_SECRET
  process.env.QUICK_CALL_SECRET='0'.repeat(64)
  try{
    const docs=new Map()
    let clock=10000
    let chain=Promise.resolve()
    const db={
      collection(){return {doc(id){return {id}}}},
      runTransaction(run){
        const pending=chain.then(()=>run({
          async get(d){return {id:d.id,exists:docs.has(d.id),data:()=>docs.get(d.id)}},
          set(d,data){docs.set(d.id,data)}
        }))
        chain=pending.catch(()=>{})
        return pending
      }
    }
    const times=[]
    const opts={now:()=>clock,pause:async(ms)=>{clock+=ms}}
    const a=quoRateGate(db,opts), b=quoRateGate(db,opts)
    await a.take();times.push(clock)
    await b.take();times.push(clock)
    await a.take();times.push(clock)
    assert.deepEqual(times,[10000,10500,11000])
    assert.equal(docs.size,1)
    await b.defer(30000)
    await assert.rejects(a.take(),{status:429})
    clock+=30000
    await a.take()
    assert.equal(clock,41000)
    await a.defer(9000)
    await b.defer(1000)
    await b.take()
    assert.equal(clock,50000)
  }finally{
    if(saved===undefined)delete process.env.QUICK_CALL_SECRET
    else process.env.QUICK_CALL_SECRET=saved
  }
})
