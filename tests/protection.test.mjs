import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { getPublicKey, sealEnvelope, unseal } from '../lib/quick-call/pages.mjs'
import { protectContacts, eligible } from '../lib/quick-call/protection.mjs'

process.env.QUICK_CALL_SECRET = randomBytes(32).toString('hex')
process.env.QUICK_CALL_EDGE_ID = 'ecfg_synthetic'
process.env.QUICK_CALL_EDGE_TOKEN = 'fake-read-token'
const key = getPublicKey()
const item = 'protected-clients'
const contacts = [{
  email: 'A.Lex+Wedding@GoogleMail.com', phone_number: '(555) 555-1111', full_name: 'Álex Marie O’Smith',
}, { email: 'other@example.test' }, { phone_number: '+44 20 7946 0000' }, { full_name: 'Taylor Jones' }]
const fresh = {
  email: 'eligible@example.test', phone: '+15555552222', first: 'Pat',
  fullName: 'Pat Coordinator', guestEmails: [],
}
const activity = 'ACsynthetic'
const read = (t, value) => t.mock.method(globalThis, 'fetch', async (url, opts) => {
  assert.equal(url, 'https://edge-config.vercel.com/ecfg_synthetic/item/protected-clients?version=1')
  assert.equal(opts.headers.Authorization, 'Bearer fake-read-token')
  assert.equal(opts.cache, 'no-store')
  assert.equal(opts.redirect, 'error')
  return Response.json(value)
})

test('fresh authenticated list allows a unique booking only, with independent reads', async t => {
  const calls = read(t, protectContacts(key, contacts))
  assert.equal(await eligible(fresh, activity), true)
  for (const match of [
    {email: 'alex@gmail.com'}, {email: 'other+tag@example.test'},
    {phone: '+15555551111'}, {phone: '00442079460000'},
    {fullName: "Alex O'Smith"}, {fullName: 'Dr. Taylor C. Jones Jr.'},
    {guestEmails: ['guest@example.test', 'other@example.test']},
  ]) assert.equal(await eligible({ ...fresh, ...match }, activity), false)
  assert.equal(calls.mock.callCount(), 8)
})

test('empty, partial, sparse and unusable input fails before staging', () => {
  for (const list of [
    [], undefined, [null], [{}], new Array(1), [contacts[0], {}],
    [{ full_name: 'Only', email: 'bad', phone_number: 'nope' }],
    Object.assign([...contacts], { complete: false }),
    Object.assign([...contacts], { has_more: true }),
    Object.assign([...contacts], { next_page_token: 'pending' }),
  ]) assert.throws(() => protectContacts(key, list))
})

test('freshness cutoff is inclusive at 90 minutes, rejects future and stale snapshots', async t => {
  const now = Date.now()
  t.mock.method(Date, 'now', () => now)
  let value
  t.mock.method(globalThis, 'fetch', async () => Response.json(value))
  for (const [age, expected] of [[90 * 60000, true], [90 * 60000 + 1, false], [-1, false]]) {
    value = protectContacts(key, contacts, now - age)
    assert.equal(await eligible(fresh, activity), expected)
  }
})

test('bad identity, recipient or guest data holds before any remote read', async t => {
  const calls = read(t, protectContacts(key, contacts))
  for (const invalid of [
    { email: '' }, { phone: '1234' }, { fullName: null }, { guestEmails: 'abc' },
    { guestEmails: [null] }, { guestEmails: ['not-an-email'] },
  ]) assert.equal(await eligible({ ...fresh, ...invalid }, activity), false)
  assert.equal(await eligible(fresh, null), false)
  assert.equal(await eligible(fresh, 'CNother'), false)
  assert.equal(calls.mock.callCount(), 0)
})

test('missing, corrupted, scope-confused, incomplete or malformed data never authorizes a text', async t => {
  const good = protectContacts(key, contacts)
  const payload = unseal(item, good)
  const bad = Buffer.from(good, 'base64')
  bad[bad.length - 1] ^= 1
  let response
  t.mock.method(globalThis, 'fetch', async () => response())
  for (const failure of [
    () => new Response('', { status: 404 }), () => new Response('', { status: 500 }),
    () => { throw Error('Offline') },
  ]) {
    response = failure
    assert.equal(await eligible(fresh, activity), false)
  }
  for (const value of [
    null, '', bad.toString('base64'), good + '!', sealEnvelope(key, 'other', payload),
    ...[{ count: 0 }, { count: payload.count - 1 }, { complete: false }, { version: 5 },
      { rows: 'AQ==' }, { key: 'AQ==' }, { asOf: null },
    ].map(change => sealEnvelope(key, item, { ...payload, ...change })),
  ]) {
    response = () => Response.json(value)
    assert.equal(await eligible(fresh, activity), false)
  }
})

test('360 full contacts fit, use fresh keys, and expose no raw contact fields even after decryption', async t => {
  const all = Array.from({ length: 360 }, (_, i) => ({
    email: 'synthetic' + i + '@example.test', phone_number: '+1555400' + String(i).padStart(4, '0'),
    full_name: 'Synthetic Name ' + i,
  }))
  const packet = protectContacts(key, all)
  assert.ok(packet.length < 60000)
  const snapshot = unseal(item, packet), next = unseal(item, protectContacts(key, all))
  assert.equal(snapshot.count, 360)
  assert.notEqual(snapshot.key, next.key)
  assert.notEqual(snapshot.rows, next.rows)
  for (const raw of Object.values(all[0])) {
    assert.ok(!packet.includes(raw))
    assert.ok(!JSON.stringify(snapshot).includes(raw))
    assert.ok(!Buffer.from(snapshot.rows, 'base64').includes(raw))
  }
  read(t, packet)
  assert.equal(await eligible(fresh, activity), true)
  assert.equal(await eligible({ ...fresh, email: all[359].email }, activity), false)
})
