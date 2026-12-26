import { HOSTS, SALES, MAIN } from './config.mjs'

const approvedHost = host => Object.hasOwn(HOSTS, host) ? HOSTS[host] : null
const normalized = s => typeof s === 'string' ? s.trim().toLowerCase() : ''
const e164 = value => typeof value === 'string' && /^\+[1-9]\d{7,14}$/.test(value)
const blocked = row => row.blocked === true || row.isBlocked === true || row.active === false ||
  row.disabled === true || row.deletedAt != null || ['inactive', 'blocked', 'disabled', 'deleted'].includes(row.status)
const isTest = /(?:^|[^a-z])(?:te[sz]t(?:ing)?|sandbox|dummy|sample|fake)(?=$|[^a-z])/i
const affirmative = /^(?:yes|yep|yup|yeah|correct|affirmative|that['’]?s me|that is me|this is (?:me|she|he)|it is|i am|yes[, ]+ *(?:that['’]?s me|that is me|this is (?:me|she|he)|i am|it is|correct))[!.\s😊🙂👍]*$/iu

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

export function sms(step, booking) {
  const person = approvedHost(booking.host)
  if (!person || !booking.first) throw new Error('Unknown Quick Call participant')
  if (step === 'intro') return `This is ${person.first} from The Love Team. Thank you for scheduling an appointment! Please be sure to watch this video https://www.theloveteams.com/call-confirmed. It gives you a lot of important info about our call. Also, just a reminder, we add a big add-on to your package for showing up to our voice call 😊`
  if (step === 'question') return `Is this ${booking.first}?`
  if (step === 'reply') return "Perfect!! I'm so excited to chat with you! If your partner is available, we'd love to have you both on the call 😊"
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

// Fail closed on any other thread, handoff, earlier outreach, or uncertain send.
// Do not scope history to a single PN: a reschedule may have changed the host.
export async function screen(q, booking, inbox, step, expectedId = null) {
  const person = approvedHost(booking?.host)
  if (!person || !inbox || inbox.first !== person.first || !SALES.includes(inbox.pn) ||
      inbox.pn === MAIN || !/^US[\w-]+$/.test(inbox.userId) || !e164(inbox.number) ||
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
  const opt = await q.list('/opt-outs', { phoneNumber: booking.phone })
  if (opt.length !== 1 || opt[0].phoneNumber !== booking.phone || opt[0].optedOut !== false ||
      blocked(opt[0]) || booking.startMs <= Date.now()) return false
  if (step === 'intro') return outgoing.length === 0 && incoming.length === 0
  if (!outgoing.every(m => validMessage(m, 'outgoing', booking, inbox)) ||
      !incoming.every(m => validMessage(m, 'incoming', booking, inbox))) return false
  const intro = m => m.status === 'delivered' && m.text === sms('intro', booking)
  if (step === 'question') {
    return incoming.length === 0 && outgoing.length === 1 &&
      outgoing[0].id === expectedId && intro(outgoing[0])
  }
  if (incoming.length !== 1 || outgoing.length < 1 || outgoing.length > 2) return false
  const [question, previous] = [...outgoing].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  const answer = incoming[0]
  if (previous && (!intro(previous) || previous.conversationId !== question.conversationId ||
      previous.id === question.id || Date.parse(previous.createdAt) >= Date.parse(question.createdAt))) return false
  return answer.id === expectedId && answer.conversationId === question.conversationId &&
    !outgoing.some(m => m.id === answer.id) && ['delivered', 'sent'].includes(question.status) &&
    question.text === sms('question', booking) && Date.parse(question.createdAt) < Date.parse(answer.createdAt) &&
    ['received', 'read', 'delivered'].includes(answer.status) && affirmative.test(answer.text.trim())
}
