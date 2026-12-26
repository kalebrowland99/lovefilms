import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { quoClient, verifyQuo } from '../lib/quick-call/quo.mjs'

const key = Buffer.alloc(32, 0xe5)
const secret = 'whsec_' + key.toString('base64')
const raw = ' { "message": "Hello 😊" }\n'
const now = 1800000000000
function signed(stamp = now / 1000) {
  const id = 'msg_test'
  const sig = createHmac('sha256', key).update([id, stamp, raw].join('.')).digest('base64')
  return new Headers({
    'webhook-id': id, 'webhook-timestamp': String(stamp), 'webhook-signature': 'v1,' + sig,
  })
}

test('accepts a current HMAC, exact original UTF-8 and a rotated signature set', () => {
  const h = signed()
  assert.equal(verifyQuo(h, raw, secret, now), true)
  h.set('webhook-signature', 'v2,unknown v1,' + Buffer.alloc(32).toString('base64') + ' ' + h.get('webhook-signature'))
  assert.equal(verifyQuo(h, raw, secret, now), true)
  assert.equal(verifyQuo(h, raw.trim(), secret, now), false)
  h.set('webhook-id', 'msg_other')
  assert.equal(verifyQuo(h, raw, secret, now), false)
})

test('rejects stale replays and future signatures outside the five-minute tolerance', () => {
  for (const diff of [-301, -300, 0, 300, 301]) {
    assert.equal(verifyQuo(signed(), raw, secret, now + diff * 1000), Math.abs(diff) <= 300)
  }
  for (const stamp of ['+1800000000', '1.8e9', '1800000000.0', NaN]) {
    assert.equal(verifyQuo(signed(stamp), raw, secret, now), false)
  }
})

test('fails closed on missing, duplicate, malformed or oversized inputs', () => {
  for (const name of ['webhook-id', 'webhook-timestamp', 'webhook-signature']) {
    const h = signed()
    h.append(name, 'duplicate')
    assert.equal(verifyQuo(h, raw, secret, now), false)
    h.delete(name)
    assert.equal(verifyQuo(h, raw, secret, now), false)
  }
  for (const k of [undefined, '', 'whsec_', secret + '!', key.toString('base64'), 'whsec_YWJj']) {
    assert.equal(verifyQuo(signed(), raw, k, now), false)
  }
  assert.equal(verifyQuo(null, raw, secret, now), false)
  assert.equal(verifyQuo(signed(), raw, secret, NaN), false)
  assert.equal(verifyQuo(signed(), 'x'.repeat(5 * 1024 * 1024 + 1), secret, now), false)
})

test('reads every page without mutating filters and URL-encodes E.164 and cursors', async () => {
  const calls = []
  const c = quoClient('fake', async (url, options) => {
    calls.push([new URL(url), options])
    return Response.json({ data: [{ id: 'AC' + calls.length }], nextCursor: calls.length === 1 ? 'cursor+/=' : null })
  })
  const query = Object.freeze({ from: '+15555555555', direction: 'incoming', 'createdAt[gte]': '2026-12-26T00:00:00Z' })
  assert.deepEqual(await c.list('/messages', query), [{ id: 'AC1' }, { id: 'AC2' }])
  assert.equal(calls.length, 2)
  for (const [url, options] of calls) {
    assert.equal(url.origin + url.pathname, 'https://api.quo.com/messages')
    assert.match(url.search, /from=%2B15555555555/)
    assert.equal(url.searchParams.get('limit'), '50')
    for (const [name, value] of Object.entries(query)) assert.equal(url.searchParams.get(name), value)
    assert.equal(options.headers.Authorization, 'fake')
    assert.equal(options.headers['Quo-Api-Version'], '2026-03-30')
    assert.equal(options.method, 'GET')
    assert.equal(options.redirect, 'manual')
    assert.ok(options.signal instanceof AbortSignal)
  }
  assert.equal(calls[0][0].searchParams.get('after'), null)
  assert.equal(calls[1][0].searchParams.get('after'), 'cursor+/=')
})

test('unpaginated lists omit limit and accept omitted cursor', async () => {
  const urls = []
  const c = quoClient('test', async url => {
    urls.push(url)
    return Response.json({ data: [] })
  })
  assert.deepEqual(await c.list('/webhooks'), [])
  assert.deepEqual(await c.list('/opt-outs', { phoneNumber: '+15555550123' }), [])
  assert.deepEqual(urls, ['https://api.quo.com/webhooks', 'https://api.quo.com/opt-outs?phoneNumber=%2B15555550123'])
})

test('GET and POST unwrap data and send only the specified JSON body', async () => {
  const requests = []
  const c = quoClient('test', async (url, options) => {
    requests.push({ url, options })
    return Response.json({ data: { id: 'AC1' } }, { status: options.method === 'POST' ? 202 : 200 })
  })
  assert.deepEqual(await c.get('/calls/AC1', { include: 'summary,voicemail' }), { id: 'AC1' })
  const body = { content: 'test', from: 'PN123', to: ['+15555550123'], senderUserId: 'US1' }
  assert.deepEqual(await c.post('/messages', body), { id: 'AC1' })
  assert.equal(requests[0].url, 'https://api.quo.com/calls/AC1?include=summary%2Cvoicemail')
  assert.equal(requests[1].url, 'https://api.quo.com/messages')
  assert.equal(requests[1].options.method, 'POST')
  assert.equal(requests[1].options.headers['Content-Type'], 'application/json')
  assert.deepEqual(JSON.parse(requests[1].options.body), body)
})

test('rejects unsafe paths, invalid parameters and missing credentials before any request', async () => {
  let count = 0
  const c = quoClient('test', async () => { count++ })
  for (const path of ['https://example.org', '//example.org', '/users/../messages', '/users/%2e', '/a?b', '/a#b', '/x\\y', 'users', '/']) {
    await assert.rejects(c.get(path), /Invalid Quo/)
  }
  for (const query of [{ limit: 0 }, { limit: 51 }, { limit: 1.5 }, { userId: {} }, { from: null }, { 'to?': 'bad' }]) {
    await assert.rejects(c.list('/messages', query), /Invalid Quo/)
  }
  await assert.rejects(c.post('/messages'), /Invalid Quo/)
  for (const k of ['', 'bad\nkey', undefined]) assert.throws(() => quoClient(k), /Invalid Quo/)
  assert.equal(count, 0)
})

test('throws on malformed envelopes, non-records, missing or cycling cursors and large responses', async () => {
  for (const e of [{}, { data: [null], nextCursor: null }, { data: [] }, { data: [], nextCursor: 42 },
    { data: [], nextCursor: 'loop' }, { data: Array(51).fill({}), nextCursor: null }]) {
    const c = quoClient('test', async () => Response.json(e))
    await assert.rejects(c.list('/messages'), /Invalid Quo API response/)
  }
  for (const reply of ['invalid json', '{"data":null}', '{"data":[]}', JSON.stringify({ data: { text: 'x'.repeat(5 * 1024 * 1024) } })]) {
    await assert.rejects(quoClient('test', async () => new Response(reply)).get('/users/US123'), /Invalid Quo API response/)
  }
})

test('never retries a write or leaks request, credential or provider details on errors', async () => {
  for (const status of [302, 401, 429, 502, null]) {
    let attempts = 0
    const c = quoClient('test-secret', async () => {
      attempts++
      if (!status) throw new Error('sensitive network details')
      return new Response('sensitive response body', { status })
    })
    await assert.rejects(c.post('/messages', { content: 'private' }), err => {
      assert.equal(err.status, status ?? undefined)
      assert.doesNotMatch(String(err), /private|test-secret|sensitive/)
      return true
    })
    assert.equal(attempts, 1)
  }
})
