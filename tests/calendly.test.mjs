import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { calendlyClient, verifyCalendly } from '../lib/quick-call/calendly.mjs';

const key = 'test-only-signing-secret';
const raw = '{ "name": "José", "key": "🕊️" }\n';
const t = 1789752871;
const now = t * 1000;
const mac = createHmac('sha256', key).update(t + '.' + raw).digest('hex');
const headers = (s) => new Headers({ 'Calendly-Webhook-Signature': s });
const signature = 't=' + t + ',v1=' + mac;
const signed = headers(signature);
const api = 'https://api.calendly.com';

test('Calendly authenticates exact UTF-8 text, tolerates field order and enforces timestamp skew', () => {
  assert.equal(verifyCalendly(signed, raw, key, now), true);
  for (const d of [-180, 180]) {
    assert.equal(verifyCalendly(headers('v1=' + mac + ', t=' + t), raw, key, now + d * 1000), true);
  }
  for (const d of [-181, 181]) assert.equal(verifyCalendly(signed, raw, key, now + d * 1000), false);
  assert.equal(verifyCalendly(signed, JSON.stringify(JSON.parse(raw)), key, now), false);
  assert.equal(verifyCalendly(signed, raw, 'another', now), false);
});

test('Calendly rejects malformed signatures or missing configuration cleanly', () => {
  for (const s of ['', 'v1=' + mac, 't=' + t, signature + ',t=' + t, signature + ',v1=' + mac,
    signature + 'gg', 't=invalid,v1=' + mac, 't=' + t + ',v1=' + 'x'.repeat(64)]) {
    assert.equal(verifyCalendly(headers(s), raw, key, now), false);
  }
  assert.equal(verifyCalendly(new Headers(), raw, key, now), false);
  assert.equal(verifyCalendly(signed, raw, undefined, now), false);
  assert.equal(verifyCalendly(signed, raw, key, NaN), false);
});

test('Calendly fetches only API resources, never redirects, and preserves the registration request', async () => {
  const calls = [];
  const client = calendlyClient('fake', async (url, options) => {
    calls.push([url, options]);
    assert.equal(options.headers.Authorization, 'Bearer fake');
    assert.equal(options.redirect, 'error');
    assert.equal(options.cache, 'no-store');
    assert.ok(options.signal instanceof AbortSignal);
    return Response.json({ resource: { uri: url } }, { status: options.method === 'GET' ? 200 : 201 });
  });
  const path = '/scheduled_events/ab-cd/invitees/ef-gh';
  assert.deepEqual(await client.get(api + path), { uri: api + path });
  assert.deepEqual(await client.get('users/me'), { uri: api + '/users/me' });
  const body = { events: ['invitee.created', 'invitee.canceled'], scope: 'organization' };
  assert.deepEqual(await client.post('/webhook_subscriptions', body), { uri: api + '/webhook_subscriptions' });
  assert.equal(calls[2][1].method, 'POST');
  assert.deepEqual(JSON.parse(calls[2][1].body), body);
  assert.equal(calls[2][1].headers['Content-Type'], 'application/json');
  for (const bad of ['//other', 'https://other/abc', api + '.other/path', api + '@other/path',
    '/x/../secret', '/a%2Fb', '/a?b=1', '/a#b', '/a\\b', 'http://api.calendly.com/test']) {
    await assert.rejects(client.get(bad), /Invalid Calendly path/);
  }
  assert.equal(calls.length, 3);
  assert.throws(() => calendlyClient(''), /token/);
});

test('Calendly pagination keeps original filters and handles both cursor and URL metadata', async () => {
  const pages = [
    { collection: [{ id: 1 }], pagination: { next_page_token: 'a+b' } },
    { collection: [{ id: 2 }], pagination: { next_page: api + '/scheduled_events?page_token=cd' } },
    { collection: [], pagination: { next_page_token: null } },
  ];
  const cursors = [];
  const client = calendlyClient('fake', async (input) => {
    const url = new URL(input);
    assert.equal(url.searchParams.get('organization'), api + '/organizations/org');
    assert.equal(url.searchParams.get('status'), 'active');
    assert.equal(url.searchParams.get('count'), '100');
    cursors.push(url.searchParams.get('page_token'));
    return Response.json(pages.shift());
  });
  const rows = await client.list('/scheduled_events', { organization: api + '/organizations/org', status: 'active' });
  assert.deepEqual(rows, [{ id: 1 }, { id: 2 }]);
  assert.deepEqual(cursors, [null, 'a+b', 'cd']);
});

test('Calendly never silently returns partial lists or follows untrusted pagination', async () => {
  for (const pagination of [undefined, {}, { next_page_token: 'a' },
    { next_page: 'https://other.example/contacts?page_token=abc' },
    { next_page: api + '/users?page_token=abc' }]) {
    let count = 0;
    const client = calendlyClient('fake', async () => {
      count++;
      return Response.json({ collection: [{ id: 'partial' }], pagination });
    });
    await assert.rejects(client.list('/contacts'), /pagination|Repeated Calendly page/);
    assert.equal(count, pagination?.next_page_token ? 2 : 1);
  }
});

test('Calendly errors preserve status, omit private data and never retry POSTs', async () => {
  for (const status of [301, 400, 401, 403, 404, 409, 429, 500]) {
    let count = 0;
    const client = calendlyClient('fake', async () => {
      count++;
      return Response.json({ message: 'private' }, { status });
    });
    await assert.rejects(client.post('/webhook_subscriptions', { signing_key: 'private' }),
      error => error.status === status && error.message === 'Calendly HTTP ' + status);
    assert.equal(count, 1);
  }
  for (const mock of [async () => { throw new Error('private'); },
    async () => new Response('private'), async () => Response.json({ unexpected: 'private' })]) {
    const client = calendlyClient('fake', mock);
    await assert.rejects(client.get('/users/me'), error => !error.message.includes('private'));
  }
});
