import './fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { SALES } from '../lib/quick-call/config.mjs'
import {verifyLines,verifyProtection} from '../lib/quick-call/readiness.mjs'
test('readiness checks only the two sales numbers and never writes',async()=>{
  const lines=SALES.map((id,i)=>({id,phoneNumber:'+1202555010'+i,restrictions:{messaging:{US:'unrestricted'}}}))
  let lookups=0
  const q={list:async (path,query)=>{
    if(path==='/phone-numbers')return lines
    assert.equal(path,'/opt-outs')
    assert.equal(query.phoneNumber,lines[lookups++].phoneNumber)
    return [{...query,optedOut:false}]
  }}
  assert.equal(await verifyLines(q),'ready')
  assert.equal(lookups,2)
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
