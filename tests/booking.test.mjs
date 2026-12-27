import './fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveBooking, resolveLegacyBooking } from '../lib/quick-call/booking.mjs';
import { ORG, EVENT, URL_BOOK, HOSTS } from '../lib/quick-call/config.mjs';

const now = Date.parse('2027-01-03T14:00:00Z');
const base = 'https://api.calendly.com/scheduled_events/';
const event = base + 'subject', uri = event + '/invitees/lead';
const hosts = Object.keys(HOSTS);

function fixture() {
  const type = {
    uri: EVENT, active: true, pooling_type: 'round_robin', scheduling_url: URL_BOOK,
    custom_questions: [{ enabled: true, required: true, name: 'Phone Number' }],
  };
  const pool = hosts.map(user => ({ member: { uri: user, email: HOSTS[user].email, current_organization: ORG } }));
  const scheduled = {
    uri: event, status: 'active', event_type: EVENT, start_time: '2027-01-08T12:00:00Z',
    event_memberships: [{ user: hosts[0], user_email: HOSTS[hosts[0]].email }],
    invitees_counter: { active: 1 }, event_guests: [{ email: 'partner@example.test' }],
  };
  const lead = {
    uri, event, name: 'Zoë Example', email: '  ZOE@example.TEST  ', status: 'active',
    created_at: '2027-01-01T08:00:00Z', rescheduled: false, text_reminder_number: '+16155550199',
    questions_and_answers: [
      { question: 'Phone Number', answer: '(615) 555-0109' },
      { question: 'Wedding Date', answer: '2027-09-22' },
      { question: 'Wedding Venue', answer: 'The Café, Franklin' },
    ],
  };
  const other = {
    uri: base + 'other', name: 'Legacy Quick Call', status: 'active',
    event_type: 'https://api.calendly.com/event_types/legacy',
  };
  const second = {
    event: other.uri, uri: other.uri + '/invitees/other', name: 'Other Client',
    email: 'other@example.test', status: 'active', questions_and_answers: [],
  };
  const future = [scheduled, other];
  const history = new Map();
  const c = {
    async get(path) {
      if (path === uri) return lead;
      if (path === event) return scheduled;
      if (path === EVENT) return type;
      assert.fail('Unknown API resource');
    },
    async list(path, query) {
      if (path === '/event_type_memberships') {
        assert.equal(query.event_type, EVENT);
        return pool;
      }
      if (path === '/scheduled_events') {
        assert.equal(query.organization, ORG);
        assert.equal(query.status, 'active');
        if (query.invitee_email) return history.get(query.invitee_email) ?? [];
        assert.equal(query.min_start_time, new Date(now).toISOString());
        return future;
      }
      if (path === other.uri + '/invitees') {
        assert.equal(query.status, 'active');
        return [second];
      }
      assert.fail('Unknown list');
    },
  };
  return { c, lead, scheduled, type, pool, future, other, second, history };
}

test('resolves either live assigned host, normalized primary phone, email and safe first name', async () => {
  for (const host of hosts) {
    const f = fixture();
    f.scheduled.event_memberships = [{ user: host, user_email: HOSTS[host].email.toUpperCase() }];
    assert.deepEqual(await resolveBooking(f.c, uri, now), {
      uri, event, host, first: 'Zoë', fullName:'Zoë Example', guestEmails:['partner@example.test'], phone: '+16155550109', email: 'zoe@example.test',
      startMs: Date.parse(f.scheduled.start_time), createdMs: Date.parse(f.lead.created_at),
    });
  }
  const f = fixture();
  f.lead.first_name = 'Anne-Marie';
  f.lead.questions_and_answers[0].answer = '+44 7700 900123';
  const found = await resolveBooking(f.c, uri, now);
  assert.equal(found.first, 'Anne-Marie');
  assert.equal(found.phone, '+447700900123');
});

test('rejects invalid links without fetching, keeps transient API errors distinguishable', async () => {
  const c = { get: async () => { throw new Error('Offline'); } };
  for (const bad of ['https://example.test/invitees/lead', uri + '?secret', event, null]) {
    assert.equal(await resolveBooking(c, bad, now), null);
  }
  await assert.rejects(resolveBooking(c, uri, now), /Offline/);
});

test('holds a changed pool, unverified host, wrong type or stale/canceled booking', async () => {
  for (const change of [
    f => f.pool.pop(), f => f.pool.push(f.pool[0]), f => f.pool[1].member.email = 'other@example.test',
    f => f.pool[0].member.current_organization = 'other',
    f => f.scheduled.event_memberships.push(f.scheduled.event_memberships[0]),
    f => f.scheduled.event_memberships[0].user_email = HOSTS[hosts[1]].email,
    f => f.scheduled.event_memberships[0].user = 'unknown',
    f => f.scheduled.event_type = 'old', f => f.scheduled.status = 'canceled',
    f => f.scheduled.start_time = new Date(now).toISOString(), f => f.scheduled.invitees_counter.active = 2,
    f => f.type.active = false, f => f.type.pooling_type = null, f => f.type.scheduling_url = 'old',
    f => f.type.custom_questions[0].required = false, f => f.future.shift(),
    f => f.lead.uri = 'wrong', f => f.lead.event = 'wrong', f => f.lead.created_at = 'bad',
    f => f.lead.status = 'canceled', f => f.lead.old_invitee = 'previous',
    f => f.lead.rescheduled = true, f => f.lead.new_invitee = 'next', f => f.lead.no_show = {},
    f => f.lead.first_name = 'https://example.test', f => f.lead.email = '',
    f => f.lead.questions_and_answers.shift(), f => f.lead.questions_and_answers[0].answer = '+1 555 123 456',
    f => f.lead.questions_and_answers.push(f.lead.questions_and_answers[0]),
  ]) {
    const f = fixture();
    change(f);
    assert.equal(await resolveBooking(f.c, uri, now), null, String(change));
  }
});

test('detects duplicate calls across salespeople, partner, historical email, date and venue', async () => {
  for (const change of [
    f => f.second.email = 'Zoe@Example.test', f => f.second.email = 'partner@example.test',
    f => f.other.event_guests = [{ email: 'zoe@example.test' }],
    f => f.second.questions_and_answers.push({ question: 'Mobile', answer: '1-615-555-0109' }),
    f => f.second.questions_and_answers.push({ question: 'Partner Email', answer: 'partner@example.test' }),
    f => f.second.questions_and_answers.push({ question: 'Wedding date?', answer: 'September 22nd, 2027' },
      { question: 'Wedding Venue', answer: 'THE CAFE FRANKLIN' }),
    f => f.second.questions_and_answers.push({ question: 'Wedding Date', answer: '9/22/27' },
      { question: 'Partner name', answer: 'Zoe Example' }),
    f => f.history.set('zoe@example.test', [f.other]),
    f => f.history.set('partner@example.test', [f.other]),
  ]) {
    const f = fixture();
    change(f);
    assert.equal(await resolveBooking(f.c, uri, now), null, String(change));
  }
});

test('unrelated meetings, canceled bookings and a shared date alone are not duplicate calls', async () => {
  const f = fixture();
  f.future.push({ uri: base + 'interview', name: 'Interview', status: 'active' });
  f.history.set('zoe@example.test', [{ ...f.other, status: 'canceled' }, f.scheduled]);
  f.second.questions_and_answers = [{ question: 'Wedding Date', answer: '9/22/27' }];
  assert.ok(await resolveBooking(f.c, uri, now));
});

function legacy() {
  const f = fixture();
  const owner = { uri: 'https://api.calendly.com/users/owner', current_organization: ORG, email: 'owner@example.test' };
  const expected = f.other.event_type;
  Object.assign(f.scheduled, {
    name: 'Old Quick Call', event_type: expected, event_guests: [],
    event_memberships: [{ user: owner.uri, user_email: owner.email }],
    location: { type: 'outbound_call', location: '+1 615-555-0109' },
  });
  f.lead.text_reminder_number = null;
  const get = f.c.get;
  f.c.get = async path => path === '/users/me' ? owner : get(path);
  return { ...f, owner, expected };
}

test('existing solo booking resolves from the outbound call location with or without an additional phone', async () => {
  const f = legacy();
  const result = await resolveLegacyBooking(f.c, uri, f.expected, now);
  assert.deepEqual(result, {
    uri, event, host: f.owner.uri, first: 'Zoë', fullName: 'Zoë Example', guestEmails: [],
    phone: '+16155550109', email: 'zoe@example.test', ownerEmail: f.owner.email,
    startMs: Date.parse(f.scheduled.start_time), createdMs: Date.parse(f.lead.created_at),
  });
  f.lead.questions_and_answers.shift();
  assert.deepEqual(await resolveLegacyBooking(f.c, uri, f.expected, now), result);
  assert.equal(await resolveBooking(f.c, uri, now), null);
});

test('solo path rejects incorrect identity, conflicts, duplicate history and changed or rescheduled calls', async () => {
  for (const change of [
    f => f.owner.email = 'another@example.test', f => f.owner.uri = hosts[1],
    f => f.owner.current_organization = 'wrong', f => f.expected = EVENT,
    f => f.scheduled.event_type = EVENT, f => f.scheduled.name = 'Other meeting',
    f => f.scheduled.event_guests.push({ email: 'other@example.test' }),
    f => f.scheduled.event_memberships.push(f.scheduled.event_memberships[0]),
    f => f.scheduled.invitees_counter.active = 2, f => f.scheduled.status = 'canceled',
    f => f.lead.old_invitee = 'original', f => f.lead.status = 'canceled',
    f => f.scheduled.location.type = 'custom', f => f.scheduled.location.location = '',
    f => f.lead.text_reminder_number = '+16155550199',
    f => f.lead.questions_and_answers[0].answer = '+16155550100',
    f => f.history.set('zoe@example.test', [f.other]),
    f => { f.lead.questions_and_answers.shift(); f.other.location = f.scheduled.location; },
  ]) {
    const f = legacy();
    change(f);
    assert.equal(await resolveLegacyBooking(f.c, uri, f.expected, now), null, String(change));
  }
});
