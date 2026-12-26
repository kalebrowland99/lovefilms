import { createHmac, randomBytes } from 'node:crypto'
import { item } from './edge.mjs'
import { sealEnvelope, unseal } from './pages.mjs'

const stagingKey = 'protected-clients'
const maxAge = 90 * 60_000
const width = 16 // separate 128-bit HMAC tags; a collision can only hold a message
const labels = ['email', 'phone', 'name']
const clean = x => typeof x === 'string' ? x.normalize('NFKC').trim() : ''

function mail(input) {
  const address = clean(input).toLowerCase()
  if (address.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return ''
  let [local, domain] = address.split('@')
  if (domain === 'googlemail.com') domain = 'gmail.com'
  local = local.split('+')[0]
  if (domain === 'gmail.com') local = local.replace(/\./g, '')
  return local ? local + '@' + domain : ''
}

function phone(input) {
  let number = clean(input).replace(/^tel:/i, '').replace(/(?:ext\.?|x)\s*\d+$/i, '')
    .replace(/[\s().-]/g, '').replace(/^00/, '+')
  if (/^\d{10}$/.test(number)) number = '+1' + number
  if (/^1\d{10}$/.test(number)) number = '+' + number
  if (number.startsWith('+1')) return /^\+1\d{10}$/.test(number) ? number : ''
  return /^\+[2-9]\d{7,14}$/.test(number) ? number : ''
}

function person(input) {
  const words = clean(input).toLowerCase().normalize('NFKD')
    .replace(/\p{M}/gu, '').replace(/['’\u0060]/g, '').match(/\p{L}+/gu) || []
  if (words.length > 2 && /^(mr|mrs|ms|miss|dr)$/.test(words[0])) words.shift()
  if (words.length > 2 && /^(jr|sr|ii|iii|iv)$/.test(words.at(-1))) words.pop()
  // Be conservative about a middle name or initial. A potential overlap is held.
  return words.length > 1 ? words[0] + ' ' + words.at(-1) : words[0] || ''
}

function tag(key, field, value) {
  return createHmac('sha256', key).update('quick-call:protected:v1:' + field + '\0' + value)
    .digest().subarray(0, width)
}

// The privileged caller must finish pagination and reconcile all records before
// calling this function. The timestamp is the start of that read, never a retry.
export function protectContacts(publicKey, contacts, now = Date.now()) {
  if (!Array.isArray(contacts) || !contacts.length || contacts.complete === false ||
      contacts.has_more || contacts.next_page_token || !Number.isSafeInteger(now) || now <= 0) {
    throw Error('Incomplete contact snapshot')
  }
  const key = randomBytes(32)
  const rows = []
  for (const contact of contacts) {
    if (!contact || typeof contact !== 'object' || Array.isArray(contact))
      throw Error('Incomplete contact record')
    const values = [mail(contact.email), phone(contact.phone_number), person(contact.full_name)]
    if (!values[0] && !values[1] && !values[2].includes(' '))
      throw Error('Insufficient contact identity')
    const mask = values.reduce((bits, v, i) => v ? bits | (1 << i) : bits, 0)
    rows.push(Buffer.from([mask]))
    values.forEach((value, i) => { if (value) rows.push(tag(key, labels[i], value)) })
  }
  const sealed = sealEnvelope(publicKey, stagingKey, {
    version: 1, asOf: now, complete: true, count: contacts.length,
    key: key.toString('base64'), rows: Buffer.concat(rows).toString('base64'),
  })
  if (sealed.length >= 60000) throw Error('Contact snapshot exceeds staging capacity')
  return sealed
}

function decode(value) {
  if (typeof value !== 'string' || !value) throw Error('Missing contact data')
  const bytes = Buffer.from(value, 'base64')
  if (bytes.toString('base64') !== value) throw Error('Invalid contact data')
  return bytes
}

// Each affirmative reply gets a fresh read. Missing/incomplete snapshots and
// all operational errors defer the decision to the direct HoneyBook check.
export async function eligible(booking, id) {
  try {
    if (typeof id !== 'string' || !/^AC[\w-]{1,128}$/.test(id) ||
        !booking || !Array.isArray(booking.guestEmails ?? [])) return false
    const primary = [mail(booking.email), phone(booking.phone), person(booking.fullName)]
    const guests = (booking.guestEmails ?? []).map(mail)
    if (primary.some(v => !v) || guests.some(v => !v)) return false
    const envelope = await item(stagingKey)
    if (typeof envelope !== 'string' || envelope.length >= 60000 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(envelope) ||
        Buffer.from(envelope, 'base64').toString('base64') !== envelope) return false
    const snap = unseal(stagingKey, envelope)
    const now = Date.now()
    if (snap?.version !== 1 || snap.complete !== true || !Number.isSafeInteger(snap.count) ||
        snap.count <= 0 || !Number.isSafeInteger(snap.asOf) || snap.asOf > now ||
        now - snap.asOf > maxAge) return false
    const key = decode(snap.key), rows = decode(snap.rows)
    if (key.length !== 32 || rows.length < snap.count * (width + 1) ||
        rows.length > snap.count * (3 * width + 1)) return false
    const checks = primary.map((v, i) => new Set([tag(key, labels[i], v).toString('hex')]))
    for (const guest of guests) checks[0].add(tag(key, 'email', guest).toString('hex'))
    let offset = 0
    for (let n = 0; n < snap.count; n++) {
      const mask = rows[offset++]
      if (!(mask > 0 && mask <= 7)) return false
      for (let i = 0; i < labels.length; i++) {
        if (!(mask & (1 << i))) continue
        if (offset + width > rows.length || checks[i].has(rows.toString('hex', offset, offset + width)))
          return false
        offset += width
      }
    }
    return offset === rows.length && Date.now() - snap.asOf <= maxAge
  } catch {
    return false
  }
}
