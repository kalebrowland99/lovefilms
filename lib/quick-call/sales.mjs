import { recipientPolicy } from './quo.mjs'
import { HOSTS, SALES, MAIN } from './config.mjs'

const approvedHost = host => Object.hasOwn(HOSTS, host) ? HOSTS[host] : null
const normalized = s => typeof s === 'string' ? s.trim().toLowerCase() : ''
const e164 = value => typeof value === 'string' && /^\+[1-9]\d{7,14}$/.test(value)
const blocked = row => row.blocked === true || row.isBlocked === true || row.active === false ||
  row.disabled === true || row.deletedAt != null || ['inactive', 'blocked', 'disabled', 'deleted'].includes(row.status)
const isTest = /(?:^|[^a-z])(?:te[sz]t(?:ing)?|sandbox|dummy|sample|fake)(?=$|[^a-z])/i
// Interpret only a direct identity answer. A greeting, negative, opt-out,
// question or additional request is never confirmation by itself.
function affirmsIdentity(message, first) {
  if (typeof message !== 'string' || !message.trim() || message.length > 160) return false
  const raw=message.trim().normalize('NFKC').toLowerCase().replace(/[’‘]/gu,"'")
  if (/^(?:👍[🏻-🏿]?|✅)[!. ]*$/u.test(raw))return true
  const words=raw.replace(/(?:[!.\s😊🙂✅😀😄☺️]|👍[🏻-🏿]?)+$/gu,'')
    .replace(/^(?:hi|hello|hey)[\s!,.-]+/u,'').replace(/[!,]+/gu,' ').replace(/\s+/gu,' ').trim()
  const yes=/^(?:ye+s+|ye+p+|yu+p+|ye+a+h+|yup|correct|affirmative|absolutely|sure is|that's right|that is correct|yessir|yes ma'?am)$/u
  if(yes.test(words))return true
  const rest=words.replace(/^(?:ye+s+|ye+p+|yu+p+|ye+a+h+) /u,'')
  if (/^(?:that'?s me|that is me|this is (?:me|she|he)|it is|i am|correct|you got it|it sure is|that's correct|that would be me|speaking)$/u.test(rest))return true
  const name=first.normalize('NFKC').toLowerCase().replace(/[’‘]/gu,"'")
  return ['this is ',"it's ",'its ',"i'm ",'i am '].some(prefix=>rest===prefix+name)
}

function matches(user, person) {
  return normalized(user.email) === normalized(person.email) &&
    normalized(user.firstName) === normalized(person.first)
}

// The same shared business line can be reassigned. Its name, area code and
// position in SALES are never evidence of the current host.
export async function resolveInbox(q, host) {
  const person = approvedHost(host)
  if (!person?.email || !person.first || SALES.length !== 2 || new Set(SALES).size !== 2 ||
      SALES.some(id => !/^PN[\w-]+$/.test(id) || id === MAIN)) return null
  const users = await q.list('/users')
  const people = users.filter(u => normalized(u.email) === normalized(person.email))
  const user = people[0]
  if (people.length !== 1 || !matches(user, person) || blocked(user) ||
      !/^US[\w-]+$/.test(user.id) || users.filter(u => u.id === user.id).length !== 1) return null
  const lines = await q.list('/phone-numbers', { include: 'restrictions' })
  const candidates = []
  for (const pn of SALES) {
    const matching = lines.filter(line => line.id === pn)
    if (matching.length !== 1) return null
    const line = matching[0]
    const members = await q.list('/phone-numbers/' + pn + '/users')
    const assigned = members.filter(m => m.id === user.id || normalized(m.email) === normalized(person.email))
    if (!assigned.length) continue
    if (assigned.length !== 1 || assigned[0].id !== user.id || !matches(assigned[0], person) ||
        blocked(assigned[0]) || blocked(line) || !e164(line.phoneNumber) ||
        lines.filter(l => l.phoneNumber === line.phoneNumber).length !== 1) return null
    const otherHosts = Object.entries(HOSTS).filter(([key]) => key !== host).map(([, h]) => normalized(h.email))
    if (members.some(m => otherHosts.includes(normalized(m.email)) ||
        users.some(u => u.id === m.id && otherHosts.includes(normalized(u.email))))) return null
    candidates.push({ pn, userId: user.id, first: person.first, number: line.phoneNumber })
  }
  return candidates.length === 1 ? candidates[0] : null
}

// For pre-existing allowlisted Main conversations only. The original name in
// the introduction can be different from the shared account's display name.
export async function resolveLegacyInbox(q, booking) {
  const email = normalized(booking?.ownerEmail)
  if (!/^PN[\w-]+$/.test(MAIN) || SALES.includes(MAIN) || !/^[^@\s]+@[^@\s]+$/.test(email)) return null
  const users = await q.list('/users')
  const owners = users.filter(u => normalized(u.email) === email)
  const owner = owners[0]
  if (owners.length !== 1 || !/^US[\w-]+$/.test(owner.id) || blocked(owner) ||
      users.filter(u => u.id === owner.id).length !== 1) return null
  const lines = await q.list('/phone-numbers', { include: 'restrictions' })
  const main = lines.filter(l => l.id === MAIN)
  if (main.length !== 1 || blocked(main[0]) || !e164(main[0].phoneNumber) ||
      lines.filter(l => l.phoneNumber === main[0].phoneNumber).length !== 1) return null
  const members = await q.list('/phone-numbers/' + MAIN + '/users')
  if (members.length !== 1 || members[0].id !== owner.id || blocked(members[0]) ||
      normalized(members[0].email) !== email) return null
  return { pn: MAIN, userId: owner.id, first: owner.firstName, number: main[0].phoneNumber }
}

function introduction(first) {
  return `This is ${first} from The Love Team. Thank you for scheduling an appointment! Please be sure to watch this video https://www.theloveteams.com/call-confirmed. It gives you a lot of important info about our call. Also, just a reminder, we add a big add-on to your package for showing up to our voice call 😊`
}

const questionText = first => `Is this ${first}?`
export function legacyReply() {
  return "Perfect!! I'm so excited to chat with you! If your partner is available, we'd love to have you both on the call 😊"
}

export function sms(step, booking) {
  const person = approvedHost(booking.host)
  if (!person || !booking.first) throw new Error('Unknown Quick Call participant')
  if (step === 'intro') return introduction(person.first)
  if (step === 'question') return questionText(booking.first)
  if (step === 'reply') return legacyReply()
  throw new Error('Unsupported Quick Call step')
}

function validMessage(m, direction, booking, inbox) {
  const incoming = direction === 'incoming'
  const created = Date.parse(m.createdAt)
  return /^AC[\w-]+$/.test(m.id) && /^CN[\w-]+$/.test(m.conversationId) &&
    m.phoneNumberId === inbox.pn && m.direction === direction && !blocked(m) &&
    (incoming || m.userId === inbox.userId) &&
    m.from === (incoming ? booking.phone : inbox.number) &&
    Array.isArray(m.to) && m.to.length === 1 && m.to[0] === (incoming ? inbox.number : booking.phone) &&
    Number.isFinite(created) && created >= booking.createdMs && created <= Date.now() &&
    typeof m.text === 'string' && (!m.media || (Array.isArray(m.media) && !m.media.length))
}

export async function screen(q, booking, inbox, step, expectedId = null) {
  const person = approvedHost(booking?.host)
  if (!person || !inbox || inbox.first !== person.first || !SALES.includes(inbox.pn) ||
      inbox.pn === MAIN) return false
  return screenHistory(q, booking, inbox, step, expectedId, person.first, false)
}

export async function screenLegacy(q, booking, inbox, expectedId, previousFirst) {
  if (!booking || !inbox || inbox.pn !== MAIN || SALES.includes(inbox.pn) ||
      normalized(booking.email) === normalized(booking.ownerEmail) ||
      typeof previousFirst !== 'string' || !/^[\p{L}][\p{L}\p{M}'’.-]{0,63}$/u.test(previousFirst)) return false
  const current = await resolveLegacyInbox(q, booking)
  if (!current || current.userId !== inbox.userId || current.number !== inbox.number) return false
  return screenHistory(q, booking, inbox, 'reply', expectedId, previousFirst, true)
}

// Fail closed on any other thread, handoff, earlier outreach, or uncertain send.
// Do not scope history to a single PN: a reschedule may have changed the host.
async function screenHistory(q, booking, inbox, step, expectedId, senderFirst, requireIntro) {
  if (!/^US[\w-]+$/.test(inbox.userId) || !e164(inbox.number) ||
      !e164(booking.phone) || booking.phone === inbox.number || blocked(booking) ||
      typeof booking.first !== 'string' || !/^[\p{L}][\p{L}\p{M}'’\- ]{0,59}$/u.test(booking.first) ||
      isTest.test(booking.first) || !/^[^@\s]+@[^@\s]+$/.test(booking.email) ||
      isTest.test(booking.email.split('@')[0]) ||
      Object.values(HOSTS).some(h => normalized(h.email) === normalized(booking.email)) ||
      !Number.isFinite(booking.createdMs) || booking.createdMs > Date.now() ||
      !Number.isFinite(booking.startMs) || booking.startMs <= Date.now() ||
      !['intro', 'question', 'reply'].includes(step) ||
      (step === 'intro' ? expectedId !== null : !/^AC[\w-]+$/.test(expectedId))) return false
  const lines = await q.list('/phone-numbers', { include: 'restrictions' })
  const matches = lines.filter(l => l.id === inbox.pn && l.phoneNumber === inbox.number)
  if (matches.length !== 1 || blocked(matches[0]) || lines.some(l => l.phoneNumber === booking.phone)) return false
  const region = booking.phone.startsWith('+1') ? 'US' : 'Intl'
  const restriction = matches[0].restrictions?.messaging?.[region]
  if (restriction != null && restriction !== 'unrestricted') return false
  const outgoing = await q.list('/messages', { to: booking.phone, direction: 'outgoing' })
  const incoming = await q.list('/messages', { from: booking.phone, direction: 'incoming' })
  // Read every inbox. No history except the exact approved sequence is eligible.
  if (incoming.some(m => /\b(?:stop|end|unsubscribe|cancel|quit|revoke|opt[ -]?out|wrong number)\b/i.test(m.text))) return false
  const policy = await recipientPolicy(q,booking.phone)
  if (!['checked','provider-enforced'].includes(policy) || booking.startMs <= Date.now()) return false
  if (step === 'intro') return outgoing.length === 0 && incoming.length === 0
  if (!outgoing.every(m => validMessage(m, 'outgoing', booking, inbox)) ||
      !incoming.every(m => validMessage(m, 'incoming', booking, inbox))) return false
  const intro = m => m.status === 'delivered' && m.text === introduction(senderFirst)
  if (step === 'question') {
    return incoming.length === 0 && outgoing.length === 1 &&
      outgoing[0].id === expectedId && intro(outgoing[0])
  }
  if (incoming.length !== 1 || outgoing.length < (requireIntro ? 2 : 1) || outgoing.length > 2) return false
  const [question, previous] = [...outgoing].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  const answer = incoming[0]
  if (previous && (!intro(previous) || previous.conversationId !== question.conversationId ||
      previous.id === question.id || Date.parse(previous.createdAt) >= Date.parse(question.createdAt))) return false
  return answer.id === expectedId && answer.conversationId === question.conversationId &&
    !outgoing.some(m => m.id === answer.id) && ['delivered', 'sent'].includes(question.status) &&
    question.text === questionText(booking.first) && Date.parse(question.createdAt) < Date.parse(answer.createdAt) &&
    ['received', 'read', 'delivered', 'sent'].includes(answer.status) && affirmsIdentity(answer.text, booking.first)
}
