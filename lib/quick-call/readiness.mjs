import { SALES } from './config.mjs'

// Read only: never call dispatch, use a lead number or make a booking here.
export async function verifyLines(q) {
  const lines = await q.list('/phone-numbers', { include:'restrictions' })
  if (SALES.length !== 2 || new Set(SALES).size !== 2) return 'check-lines'
  for (const pn of SALES) {
    const matches = lines.filter(l => l.id === pn)
    if (matches.length !== 1 || !/^\+[1-9]\d{7,14}$/.test(matches[0].phoneNumber)) return 'check-lines'
    const {phoneNumber, restrictions} = matches[0]
    const us = restrictions?.messaging?.US
    if (us != null && us !== 'unrestricted') return 'restricted'
    // Query only our own business lines to check opt-out lookup availability.
    const opt = await q.list('/opt-outs', {phoneNumber})
    if (opt.length !== 1 || opt[0].phoneNumber !== phoneNumber ||
        typeof opt[0].optedOut !== 'boolean') return 'check-opt-out-read'
  }
  return 'ready'
}

// A non-client fixture exercises authenticated decryption, expiry and a full
// scan of the contact list. No test data goes to Calendly, HoneyBook or Quo.
export async function verifyProtection(eligible) {
  const ok = await eligible({
    email:'healthcheck@example.invalid',phone:'+12025550197',
    fullName:'QuickcallReadiness InternalFixture',guestEmails:[],
  }, 'ACreadiness')
  return ok === true ? 'ready' : 'held'
}
