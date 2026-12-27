import { ORG, EVENT, URL_BOOK, HOSTS } from './config.mjs';

const inviteePath = /^(https:\/\/api\.calendly\.com\/scheduled_events\/[\w-]+)\/invitees\/[\w-]+$/;
const eventPath = /^https:\/\/api\.calendly\.com\/scheduled_events\/[\w-]+$/;
const clean = value => typeof value === 'string' ? value.trim() : '';
const label = value => clean(value).toLowerCase().normalize('NFKD')
  .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const mail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean(value))
  ? clean(value).toLowerCase() : '';
const active = record => record?.status === 'active' && !record.cancellation;
const quickCall = record => record.event_type === EVENT || /\bquick call\b/.test(label(record.name));

function phone(value) {
  const number = clean(value).replace(/[\s().-]/g, '');
  if (number.startsWith('+1') && !/^\+1\d{10}$/.test(number)) return '';
  if (/^\+[1-9]\d{7,14}$/.test(number)) return number;
  if (/^1?\d{10}$/.test(number)) return (number.length === 10 ? '+1' : '+') + number;
  return '';
}

function dateKey(value) {
  const text = clean(value).replace(/(\d)(?:st|nd|rd|th)\b/gi, '$1');
  if (!text || !/\d/.test(text)) return '';
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(text);
  const us = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(text);
  if (iso || us) {
    const [year, month, day] = iso ? iso.slice(1) : [us[3], us[1], us[2]];
    return [year.length === 2 ? '20' + year : year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
  }
  if (/\b\d{4}\b/.test(text) && /[a-z]/i.test(text)) {
    const parsed = Date.parse(text + ' UTC');
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString().slice(0, 10);
  }
  return label(text);
}

function identity(invitee, event) {
  const phones = new Set([phone(invitee.text_reminder_number)]);
  const location = event.location?.actual_instance ?? event.location;
  if (location?.type === 'outbound_call') phones.add(phone(location.location));
  const emails = new Set([mail(invitee.email), ...(event.event_guests ?? []).map(g => mail(g.email))]);
  const names = new Set([label(invitee.name)]);
  let date = '', venue = '';
  for (const qa of invitee.questions_and_answers ?? []) {
    const question = label(qa.question);
    if (/\b(phone|mobile|cell)\b/.test(question)) phones.add(phone(qa.answer));
    if (/\b(wedding|event)\b/.test(question) && /\bdate\b/.test(question)) date = dateKey(qa.answer);
    if (/\bvenue\b/.test(question)) venue = label(qa.answer);
    if (/\b(partner|fiance|fiancee|spouse|bride|groom)\b/.test(question)) {
      if (/\bemail\b/.test(question)) emails.add(mail(qa.answer));
      else if (/\bname\b/.test(question)) names.add(label(qa.answer));
    }
  }
  for (const set of [emails, phones, names]) set.delete('');
  if (/^(tbd|unknown|n a|none|not sure|undecided|not booked|to be determined)$/.test(venue)) venue = '';
  return { phones, emails, names, date, venue };
}

function overlaps(a, b) {
  const matches = key => Array.from(a[key]).some(x => b[key].has(x));
  if (matches('phones') || matches('emails')) return true;
  const sameDate = Boolean(a.date && a.date === b.date);
  const sameVenue = Boolean(a.venue && a.venue === b.venue);
  return (sameDate && sameVenue) || ((sameDate || sameVenue) && matches('names'));
}

async function uniqueBooking(c, source, event, now) {
  const target = identity(source, event);
  const scope = { organization: ORG, status: 'active' };
  // The org feed finds separate bookings under different emails, including other hosts.
  // Email-filtered queries also search past calls without downloading every old lead.
  const [future, ...history] = await Promise.all([
    c.list('/scheduled_events', { ...scope, min_start_time: new Date(now).toISOString() }),
    ...Array.from(target.emails, invitee_email =>
      c.list('/scheduled_events', { ...scope, invitee_email })),
  ]);
  if (!future.some(row => row.uri === event.uri && active(row))) return false;
  if (history.some(rows => rows.some(row => row.uri !== event.uri && active(row) && quickCall(row)))) {
    return false;
  }
  const others = future.filter(row => row.uri !== event.uri && active(row) && quickCall(row));
  // Limit concurrent API reads, and stop at the first confirmed or ambiguous collision.
  for (let offset = 0; offset < others.length; offset += 4) {
    const conflicts = await Promise.all(others.slice(offset, offset + 4).map(async other => {
      if (!eventPath.test(other.uri)) return true;
      const invitees = await c.list(other.uri + '/invitees', { status: 'active' });
      if (!invitees.length) return true;
      return invitees.some(i => !active(i) || i.event !== other.uri ||
        overlaps(target, identity(i, other)));
    }));
    if (conflicts.some(Boolean)) return false;
  }
  return true;
}

function correctPool(members) {
  const allowed = Object.keys(HOSTS);
  if (allowed.length !== 2 || members.length !== 2) return false;
  return allowed.every(uri => members.some(({ member }) =>
    member?.uri === uri && mail(member.email) && mail(member.email) === mail(HOSTS[uri].email) &&
    (!member.current_organization || member.current_organization === ORG)));
}

/** Common checks apply to both live round-robin bookings and existing solo threads. */
async function readBooking(c, uri, expectedType, now) {
  const match = typeof uri === 'string' && inviteePath.exec(uri);
  if (!match || !Number.isFinite(now) || !ORG || !expectedType) return null;
  const event = match[1];
  const [i, e] = await Promise.all([c.get(uri), c.get(event)]);
  if (i?.uri !== uri || i.event !== event || e?.uri !== event || e.event_type !== expectedType ||
      !active(i) || !active(e) || i.rescheduled !== false || i.old_invitee || i.new_invitee ||
      i.no_show || e.event_memberships?.length !== 1 || e.invitees_counter?.active !== 1) return null;
  const { user: host, user_email } = e.event_memberships[0] ?? {};
  if (!host || !mail(user_email)) return null;
  const startMs = Date.parse(e.start_time), createdMs = Date.parse(i.created_at);
  if (!(startMs > now) || !Number.isFinite(createdMs) || createdMs >= startMs) return null;
  const first = (clean(i.first_name) || clean(i.name)).split(/\s+/)[0];
  const email = mail(i.email);
  if (!email || !/^\p{L}[\p{L}\p{M}'’.-]{0,63}$/u.test(first)) return null;
  const guestEmails = Array.from(identity(i, e).emails).filter(address => address !== email);
  const booking = { uri, event, host, first, fullName: clean(i.name), guestEmails, email, startMs, createdMs };
  return { i, e, booking, hostEmail: mail(user_email) };
}

/** Return null for an unsafe booking. API and network errors propagate to the retry handler. */
export async function resolveBooking(c, uri, now = Date.now()) {
  if (!URL_BOOK) return null;
  const data = await readBooking(c, uri, EVENT, now);
  if (!data) return null;
  const { i, e, booking, hostEmail } = data;
  if (!Object.hasOwn(HOSTS, booking.host) || hostEmail !== mail(HOSTS[booking.host].email)) return null;
  const answers = (i.questions_and_answers ?? []).filter(qa => label(qa.question) === 'phone number');
  const primary = answers.length === 1 && phone(answers[0].answer);
  if (!primary) return null;
  const [type, members] = await Promise.all([
    c.get(EVENT), c.list('/event_type_memberships', { event_type: EVENT }),
  ]);
  if (type?.uri !== EVENT || type.active !== true || type.deleted_at ||
      type.scheduling_url !== URL_BOOK || type.pooling_type !== 'round_robin' ||
      !type.custom_questions?.some(q => q.enabled && q.required && label(q.name) === 'phone number') ||
      !correctPool(members) || !await uniqueBooking(c, i, e, now)) return null;
  return { ...booking, phone: primary };
}

/** Only for allowlisted, existing Main identity threads. Never a new-intro fallback. */
export async function resolveLegacyBooking(c, uri, expectedType, now = Date.now()) {
  if (expectedType === EVENT || !/^https:\/\/api\.calendly\.com\/event_types\/[\w-]+$/.test(expectedType)) return null;
  const data = await readBooking(c, uri, expectedType, now);
  if (!data) return null;
  const { i, e, booking, hostEmail } = data;
  if (!quickCall(e) || !Array.isArray(e.event_guests) || e.event_guests.length || booking.guestEmails.length) return null;
  const location = e.location?.actual_instance ?? e.location;
  const primary = location?.type === 'outbound_call' && phone(location.location);
  const additional = [i.text_reminder_number, ...(i.questions_and_answers ?? [])
    .filter(qa => /\b(phone|mobile|cell)\b/.test(label(qa.question))).map(qa => qa.answer)];
  if (!primary || additional.some(value => value != null && value !== '' && phone(value) !== primary)) return null;
  const owner = await c.get('/users/me');
  const ownerEmail = mail(owner?.email);
  if (owner?.current_organization !== ORG || owner.uri !== booking.host || ownerEmail !== hostEmail ||
      !await uniqueBooking(c, i, e, now)) return null;
  return { ...booking, phone: primary, ownerEmail };
}
