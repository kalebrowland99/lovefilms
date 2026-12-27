import { recipientPolicy } from './quo.mjs'
import { HOSTS, SALES, MAIN } from './config.mjs'

const approvedHost = host => Object.hasOwn(HOSTS, host) ? HOSTS[host] : null
const normalized = s => typeof s === 'string' ? s.trim().toLowerCase() : ''
const e164 = value => typeof value === 'string' && /^\+[1-9]\d{7,14}$/.test(value)
const blocked = row => row.blocked === true || row.isBlocked === true || row.active === false ||
  row.disabled === true || row.deletedAt != null || ['inactive', 'blocked', 'disabled', 'deleted'].includes(row.status)
const isTest = /(?:^|[^a-z])(?:te[sz]t(?:ing)?|sandbox|dummy|sample|fake)(?=$|[^a-z])/i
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

function introduction(first) {
  return `This is ${first} from The Love Team. Thank you for scheduling an appointment! Please be sure to watch this video https://www.theloveteams.com/call-confirmed. It gives you a lot of important info about our call. Also, just a reminder, we add a big add-on to your package for showing up to our voice call 😊`
}

const questionText = first => `Is this ${first}?`
export function sms(step, booking) {
  const person = approvedHost(booking.host)
  if (!person || !booking.first) throw new Error('Unknown Quick Call participant')
  if (step === 'intro') return introduction(person.first)
  if (step === 'question') return questionText(booking.first)
  throw new Error('Unsupported Quick Call step')
}

function validIntroduction(m, booking, inbox, expectedId) {
  const created = Date.parse(m.createdAt)
  return m.id === expectedId && /^CN[\w-]+$/.test(m.conversationId) &&
    m.phoneNumberId === inbox.pn && m.direction === 'outgoing' && !blocked(m) &&
    m.userId === inbox.userId && m.from === inbox.number &&
    Array.isArray(m.to) && m.to.length === 1 && m.to[0] === booking.phone &&
    Number.isFinite(created) && created >= booking.createdMs && created <= Date.now() &&
    m.status === 'delivered' && m.text === sms('intro', booking) &&
    (!m.media || (Array.isArray(m.media) && !m.media.length))
}

export async function screen(q, booking, inbox, step, expectedId = null) {
  if (step !== 'intro' && step !== 'question') return false
  const person = approvedHost(booking?.host)
  if (!person || !inbox || inbox.first !== person.first || !SALES.includes(inbox.pn) ||
      inbox.pn === MAIN) return false
  if (!/^US[\w-]+$/.test(inbox.userId) || !e164(inbox.number) ||
      !e164(booking.phone) || booking.phone === inbox.number || blocked(booking) ||
      typeof booking.first !== 'string' || !/^[\p{L}][\p{L}\p{M}'’\- ]{0,59}$/u.test(booking.first) ||
      isTest.test(booking.first) || !/^[^@\s]+@[^@\s]+$/.test(booking.email) ||
      isTest.test(booking.email.split('@')[0]) ||
      Object.values(HOSTS).some(h => normalized(h.email) === normalized(booking.email)) ||
      !Number.isFinite(booking.createdMs) || booking.createdMs > Date.now() ||
      !Number.isFinite(booking.startMs) || booking.startMs <= Date.now() ||
      (step === 'intro' ? expectedId !== null : !/^AC[\w-]+$/.test(expectedId))) return false
  const lines = await q.list('/phone-numbers', { include: 'restrictions' })
  const matches = lines.filter(l => l.id === inbox.pn && l.phoneNumber === inbox.number)
  if (matches.length !== 1 || blocked(matches[0]) || lines.some(l => l.phoneNumber === booking.phone)) return false
  const region = booking.phone.startsWith('+1') ? 'US' : 'Intl'
  const restriction = matches[0].restrictions?.messaging?.[region]
  if (restriction != null && restriction !== 'unrestricted') return false
  const outgoing = await q.list('/messages', { to: booking.phone, direction: 'outgoing' })
  const incoming = await q.list('/messages', { from: booking.phone, direction: 'incoming' })
  // A lead who has already responded on any line is handled by the sales team.
  if (incoming.length !== 0) return false
  const policy = await recipientPolicy(q, booking.phone)
  if (!['checked', 'provider-enforced'].includes(policy) || booking.startMs <= Date.now()) return false
  if (step === 'intro') return outgoing.length === 0
  return outgoing.length === 1 && validIntroduction(outgoing[0], booking, inbox, expectedId)
}
