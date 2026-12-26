import { createECDH, createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto'
import { digest } from './ledger.mjs'

// The URL is a bearer capability. Only generate these on a trusted server.
export const newNotesSlug = () => 'notes-' + randomBytes(24).toString('hex')
export const isPrivateSlug = slug => typeof slug === 'string' && /^notes-[a-f0-9]{48}$/.test(slug)
const object = o => o != null && typeof o === 'object' && !Array.isArray(o)
const allowed = (o, keys) => object(o) && Object.keys(o).every(k => keys.includes(k))
const text = s => typeof s === 'string' && !!s.trim() && s.length <= 2000 &&
  !/[<>@\u0000-\u0008\u000b-\u001f]|(?:https?:\/\/|www\.)|(?:\d[ ().+-]*){10}/i.test(s)
const list = (a, predicate, min = 1) => Array.isArray(a) && a.length >= min &&
  a.length <= 50 && a.every(predicate)
const asset = p => typeof p === 'string' &&
  /^\/notes\/(?:[a-z0-9_-]+\/)+[a-z0-9_-]+\.(?:webp|jpg|jpeg|png|avif)$/i.test(p)
const fact = f => allowed(f, ['label', 'value']) && text(f.label) && text(f.value)
const film = f => allowed(f, ['driveId', 'thumb', 'couple', 'note']) &&
  typeof f.driveId === 'string' && /^[\w-]{10,160}$/.test(f.driveId) &&
  asset(f.thumb) && text(f.couple) && text(f.note)
const prose = ['coupleTitle', 'hostFirstName', 'callDateLabel', 'heroLine', 'packageName',
  'packageIntro', 'areaLabel', 'weddingDateLabel']
const fields = [...prose, 'slug', 'dayFacts', 'packageFacts', 'bonuses', 'bonusDeadlineISO',
  'areaPortfolioCode', 'films', 'dayPhotos', 'photoCredit', 'inspoMention', 'inspoYoutubeId']

// Only the public-facing LeadNotes projection may reach React. No transcript,
// client contact fields, CRM records or URLs supplied by form respondents.
function readRecord(record, slug) {
  if (!isPrivateSlug(slug) || record?.verified !== true || record.revoked ||
      !Number.isSafeInteger(record.callEndedAt) || record.callEndedAt <= 0 ||
      record.callEndedAt > Date.now()) return null
  const n = record.notes
  if (!allowed(n, fields) || n.slug !== slug || !prose.every(k => text(n[k])) ||
      !list(n.dayFacts, fact) || !list(n.packageFacts, text) || !list(n.bonuses, text) ||
      typeof n.bonusDeadlineISO !== 'string' ||
      Date.parse(n.bonusDeadlineISO) !== record.callEndedAt + 48 * 3600_000 ||
      !list(n.dayPhotos, asset, 0) || !(n.photoCredit === '' || text(n.photoCredit)) ||
      !list(n.films, film, 0) || (!n.areaPortfolioCode && !n.films.length) ||
      (n.areaPortfolioCode !== undefined && (typeof n.areaPortfolioCode !== 'string' ||
        !/^[\w-]{1,100}$/.test(n.areaPortfolioCode))) ||
      (n.inspoMention !== undefined && !text(n.inspoMention)) ||
      (n.inspoYoutubeId !== undefined && (typeof n.inspoYoutubeId !== 'string' ||
        !/^[\w-]{11}$/.test(n.inspoYoutubeId)))) return null
  return n
}

// Call only from an authenticated, trusted publisher after proposal, call,
// portfolio and identity verification. Never expose this as an anonymous POST.
export async function publishNotes(store, record) {
  const slug = record?.notes?.slug
  const notes = readRecord(record, slug)
  if (!notes || Date.now() >= Date.parse(notes.bonusDeadlineISO)) {
    throw Error('Invalid or expired Quick Call notes')
  }
  return store.insert('notes:' + slug, { verified: true, callEndedAt: record.callEndedAt, notes })
}

// Public key for a trusted worker to seal a one-time, slug-bound envelope.
// Only the production server has the corresponding private key. Authority to
// publish comes from authenticated access to the dedicated staging store.
function recipient() {
  const key = createECDH('prime256v1')
  for (let i = 0; i < 4; i++) {
    try {
      key.setPrivateKey(Buffer.from(digest('notes:recipient:v1:' + i), 'hex'))
      return key
    } catch (e) {
      if (e.code !== 'ERR_CRYPTO_INVALID_KEYTYPE' && e.code !== 'ERR_CRYPTO_INVALID_KEYPAIR') throw e
    }
  }
  throw Error('Notes key unavailable')
}
export function getPublicKey() {
  return recipient().getPublicKey('base64', 'uncompressed')
}

function keyFor(secret, salt, slug) {
  return hkdfSync('sha256', secret, salt, Buffer.from('quick-call:notes:v1:' + slug), 32)
}

// For the trusted publishing worker. No access to the application secret needed.
export function stageNotes(publicKey, record) {
  const slug = record?.notes?.slug
  if (!readRecord(record, slug) || record.callEndedAt + 48 * 3600_000 <= Date.now())
    throw Error('Invalid or expired Quick Call notes')
  return sealEnvelope(publicKey, slug, { verified: true, callEndedAt: record.callEndedAt, notes: record.notes })
}

export function sealEnvelope(publicKey, slug, payload) {
  const sender = createECDH('prime256v1')
  const ephemeral = sender.generateKeys()
  const salt = randomBytes(32), iv = randomBytes(12)
  const shared = sender.computeSecret(Buffer.from(publicKey, 'base64'))
  const cipher = createCipheriv('aes-256-gcm', keyFor(shared, salt, slug), iv)
  cipher.setAAD(Buffer.from(slug))
  const plaintext = JSON.stringify(payload)
  const data = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const envelope = Buffer.concat([ephemeral, salt, iv, cipher.getAuthTag(), data]).toString('base64')
  if (envelope.length > 64000) throw Error('Quick Call notes too large')
  return envelope
}

export function unseal(slug, envelope) {
  if (typeof envelope !== 'string' || envelope.length > 64000 || envelope.length < 172)
    throw Error('Invalid notes envelope')
  const buf = Buffer.from(envelope, 'base64')
  const shared = recipient().computeSecret(buf.subarray(0, 65))
  const key = keyFor(shared, buf.subarray(65, 97), slug)
  const decipher = createDecipheriv('aes-256-gcm', key, buf.subarray(97, 109))
  decipher.setAAD(Buffer.from(slug))
  decipher.setAuthTag(buf.subarray(109, 125))
  return JSON.parse(Buffer.concat([decipher.update(buf.subarray(125)), decipher.final()]).toString('utf8'))
}

export async function loadPrivateNotes(store, slug) {
  if (!isPrivateSlug(slug) || !store || process.env.QUICK_CALL_PRIVATE_NOTES !== 'enabled') return null
  const key = 'notes:' + slug
  const existing = await store.get(key)
  // A prior record, including a revocation marker, always wins.
  if (existing !== null) return readRecord(existing, slug)
  const id = process.env.QUICK_CALL_EDGE_ID, token = process.env.QUICK_CALL_EDGE_TOKEN
  if (!/^ecfg_[A-Za-z0-9_-]+$/.test(id || '') || !token) return null
  const response = await fetch('https://edge-config.vercel.com/' + id + '/item/' + slug + '?version=1', {
    headers: { Authorization: 'Bearer ' + token },
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000),
  })
  if (response.status === 404) return null
  if (!response.ok) throw Error('Notes staging unavailable')
  const staged = unseal(slug, await response.json())
  if (!readRecord(staged, slug)) return null
  await publishNotes(store, staged)
  // Never render an uncommitted staging item, even after a race or failure.
  return readRecord(await store.get(key), slug)
}
