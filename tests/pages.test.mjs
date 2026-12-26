import assert from 'node:assert/strict'
import test from 'node:test'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { ledger } from '../lib/quick-call/ledger.mjs'
import {
  getPublicKey, isPrivateSlug, loadPrivateNotes, newNotesSlug, publishNotes, stageNotes,
} from '../lib/quick-call/pages.mjs'

process.env.QUICK_CALL_SECRET = randomBytes(32).toString('hex')
process.env.QUICK_CALL_EDGE_ID = 'ecfg_fixture'
process.env.QUICK_CALL_EDGE_TOKEN = 'local-test-only'
process.env.QUICK_CALL_PRIVATE_NOTES = 'enabled'

function record() {
  const callEndedAt = Date.now() - 60_000
  return {
    verified: true, callEndedAt,
    notes: {
      slug: newNotesSlug(), coupleTitle: 'Synthetic Couple', hostFirstName: 'Alex',
      callDateLabel: 'December 26', heroLine: 'A garden wedding.',
      dayFacts: [{ label: 'Ceremony', value: 'The garden' }],
      packageName: 'Sample', packageIntro: 'Your wedding package',
      packageFacts: ['Eight hours of coverage'], bonuses: ['Added coverage'],
      bonusDeadlineISO: new Date(callEndedAt + 48 * 3600_000).toISOString(),
      areaLabel: 'Nashville', weddingDateLabel: 'Next spring',
      areaPortfolioCode: 'local-portfolio', films: [], dayPhotos: [], photoCredit: '',
    },
  }
}

function memory() {
  const map = new Map()
  return {
    map,
    get: async key => map.get(key) ?? null,
    insert: async (key, value) => {
      if (map.has(key)) return false
      map.set(key, value)
      return true
    },
  }
}

test('the publication key is stable and its output can seal independent envelopes', () => {
  const key = getPublicKey(), item = record()
  assert.equal(getPublicKey(), key)
  assert.equal(Buffer.from(key, 'base64').length, 65)
  assert.ok(isPrivateSlug(item.notes.slug))
  assert.notEqual(item.notes.slug, newNotesSlug())
  const a = stageNotes(key, item), b = stageNotes(key, item)
  assert.notEqual(a, b)
  assert.ok(!Buffer.from(a, 'base64').includes(item.notes.coupleTitle))
})

test('imports one exact key, stores ciphertext, never asks staging again', async t => {
  const item = record(), slug = item.notes.slug, envelope = stageNotes(getPublicKey(), item)
  const docs = new Map()
  const store = ledger({ collection: () => ({ doc: id => ({
    id,
    get: async () => ({ id, exists: docs.has(id), data: () => docs.get(id) }),
    create: async value => { docs.set(id, value) },
  }) }) })
  const request = t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, 'https://edge-config.vercel.com/ecfg_fixture/item/' + slug + '?version=1')
    assert.equal(opts.headers.Authorization, 'Bearer local-test-only')
    assert.equal(opts.cache, 'no-store')
    assert.equal(opts.redirect, 'error')
    return Response.json(envelope)
  })
  assert.deepEqual(await loadPrivateNotes(store, slug), item.notes)
  assert.deepEqual(await loadPrivateNotes(store, slug), item.notes)
  assert.equal(request.mock.callCount(), 1)
  assert.equal(docs.size, 1)
  assert.ok(!JSON.stringify([...docs]).includes(item.notes.coupleTitle))
  assert.ok(!JSON.stringify([...docs]).includes(slug))
})

test('legacy slugs, invalid paths, disabled and revoked links cannot trigger an import', async t => {
  const item = record(), slug = item.notes.slug, store = memory()
  const request = t.mock.method(globalThis, 'fetch', async () => { throw Error('unexpected') })
  for (const s of ['legacy-notes', 'notes-../etc', slug + '?token', null, 'notes-' + 'g'.repeat(48)]) {
    assert.equal(await loadPrivateNotes(store, s), null)
  }
  process.env.QUICK_CALL_PRIVATE_NOTES = 'off'
  try { assert.equal(await loadPrivateNotes(store, slug), null) }
  finally { process.env.QUICK_CALL_PRIVATE_NOTES = 'enabled' }
  store.map.set('notes:' + slug, { ...item, revoked: true })
  assert.equal(await loadPrivateNotes(store, slug), null)
  assert.equal(request.mock.callCount(), 0)
})

test('wrong slug, malformed envelope and unauthorized staging reads fail closed', async t => {
  const item = record(), slug = item.notes.slug, store = memory()
  const envelope = stageNotes(getPublicKey(), item)
  let response = () => Response.json(envelope)
  t.mock.method(globalThis, 'fetch', async () => response())
  await assert.rejects(loadPrivateNotes(store, newNotesSlug()))
  const bytes = Buffer.from(envelope, 'base64')
  bytes[bytes.length - 1] ^= 1
  response = () => Response.json(bytes.toString('base64'))
  await assert.rejects(loadPrivateNotes(store, slug))
  response = () => Response.json(item)
  await assert.rejects(loadPrivateNotes(store, slug))
  response = () => new Response('', { status: 401 })
  await assert.rejects(loadPrivateNotes(store, slug))
  response = () => new Response('', { status: 404 })
  assert.equal(await loadPrivateNotes(store, slug), null)
  assert.equal(store.map.size, 0)
})

test('rejects personal contact details, arbitrary links, unverified or stale content and bad deadlines', async () => {
  const store = memory()
  for (const vary of [
    r => { r.verified = false },
    r => { r.notes.phone = 'hidden' },
    r => { r.notes.heroLine = 'contact@example.test' },
    r => { r.notes.dayFacts[0].value = '(555) 555-1234' },
    r => { r.notes.dayPhotos = ['https://example.test/x.jpg'] },
    r => { r.notes.dayPhotos = ['/notes/../../bad.jpg'] },
    r => { r.notes.bonusDeadlineISO = new Date().toISOString() },
    r => { r.notes.bonuses = [] },
    r => { r.notes.areaPortfolioCode = undefined },
    r => {
      r.callEndedAt -= 49 * 3600_000
      r.notes.bonusDeadlineISO = new Date(r.callEndedAt + 48 * 3600_000).toISOString()
    },
  ]) {
    const item = record()
    vary(item)
    await assert.rejects(publishNotes(store, item))
  }
  assert.equal(store.map.size, 0)
})

test('existing page cannot be overwritten, including when two imports race', async () => {
  const store = memory(), item = record()
  assert.equal(await publishNotes(store, item), true)
  const duplicate = structuredClone(item)
  duplicate.notes.heroLine = 'Changed content'
  assert.equal(await publishNotes(store, duplicate), false)
  assert.deepEqual(await loadPrivateNotes(store, item.notes.slug), item.notes)
})

test('private pages have explicit privacy headers and keep legacy notes lookup', () => {
  const config = readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8')
  const page = readFileSync(new URL('../app/[notesSlug]/page.tsx', import.meta.url), 'utf8')
  for (const required of ['notes-:token([a-f0-9]{48})', 'no-referrer', 'noindex', 'private, no-store',
    "connect-src 'self'", "script-src 'self'", "img-src 'self'", "frame-ancestors 'none'"]) {
    assert.ok(config.includes(required))
  }
  assert.ok(config.includes('/team-portfolio/:path*'))
  assert.ok(page.includes('notesBySlug(slug)'))
  assert.ok(page.includes("dynamic = 'force-dynamic'"))
})
