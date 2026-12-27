import './fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { SALES } from '../lib/quick-call/config.mjs'
import {verifyLines,verifyProtection,verifyRecipientLookup} from '../lib/quick-call/readiness.mjs'
test('readiness checks only the two sales numbers and never writes',async()=>{
  const lines=SALES.map((id,i)=>({id,phoneNumber:'+1202555010'+i,restrictions:{messaging:{US:'unrestricted'}}}))
  let lookups=0
  const q={list:async (path,query)=>{
    assert.equal(path,'/phone-numbers')
    lookups++
    return lines
  }}
  assert.equal(await verifyLines(q),'ready')
  assert.equal(lookups,1)
  lines[0].restrictions.messaging.US='disabled'
  assert.equal(await verifyLines(q),'restricted')
  lines.shift()
  assert.equal(await verifyLines(q),'check-lines')
})
test('a missing or stale exclusion list cannot be reported as ready',async()=>{
  assert.equal(await verifyProtection(async()=>false),'held')
  assert.equal(await verifyProtection(async()=>undefined),'held')
  assert.equal(await verifyProtection(async(b,id)=>b.email.endsWith('.invalid')&&id==='ACreadiness'),'ready')
})

test('the alternative read checks the identical recipient, never assumes a missing entry is clear',async()=>{
  const q={list:async (path,query)=>{
    assert.equal(path,'/opt-outs')
    if(query.phoneNumber)throw Object.assign(new Error(),{status:404})
    assert.equal(query['phoneNumber[in]'],'+12025550197')
    return [{phoneNumber:query['phoneNumber[in]'],optedOut:true}]
  }}
  assert.equal(await verifyRecipientLookup(q),'ready')
  assert.equal(await verifyRecipientLookup({list:async()=>[]}), 'check-response')
})
