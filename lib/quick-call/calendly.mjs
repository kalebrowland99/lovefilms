import { createHmac, timingSafeEqual } from 'node:crypto';

const origin = 'https://api.calendly.com';
const timeoutMs = 10_000;

/** Verify the exact request text before JSON parsing. The webhook key is not the API token. */
export function verifyCalendly(headers, raw, secret, nowMs = Date.now()) {
  if (typeof secret !== 'string' || !secret.trim() || typeof raw !== 'string' ||
      !Number.isFinite(nowMs)) return false;
  const header = headers?.get?.('calendly-webhook-signature');
  if (typeof header !== 'string' || header.length > 1024) return false;
  const fields = new Map();
  for (const item of header.split(',')) {
    const match = /^([a-zA-Z0-9_-]+)\s*=\s*([^,\s]+)$/.exec(item.trim());
    if (!match || fields.has(match[1])) return false;
    fields.set(match[1], match[2]);
  }
  const t = fields.get('t');
  const v1 = fields.get('v1');
  if (!/^\d{1,12}$/.test(t ?? '') || !/^[0-9a-f]{64}$/i.test(v1 ?? '') ||
      Math.abs(nowMs / 1000 - Number(t)) > 180) return false;
  const mac = createHmac('sha256', secret).update(t + '.').update(raw, 'utf8').digest();
  return timingSafeEqual(mac, Buffer.from(v1, 'hex'));
}

function endpoint(path, query) {
  if (typeof path !== 'string') throw new Error('Invalid Calendly path');
  // Validate before URL normalization. Never let a supplied URI override the API host.
  const local = path.startsWith(origin + '/') ? path.slice(origin.length) : path;
  if (!/^\/?[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(local)) {
    throw new Error('Invalid Calendly path');
  }
  const url = new URL(local, origin);
  for (const [key, value] of Object.entries(query)) {
    if (value == null) continue;
    if (!/^[a-zA-Z0-9_-]+$/.test(key) || !['string', 'number', 'boolean'].includes(typeof value)) {
      throw new Error('Invalid Calendly query');
    }
    url.searchParams.set(key, String(value));
  }
  return url;
}

function nextToken(pagination, pathname) {
  const invalid = () => new Error('Invalid Calendly pagination');
  if (!pagination || typeof pagination !== 'object' || Array.isArray(pagination) ||
      !('next_page_token' in pagination || 'next_page' in pagination)) throw invalid();
  let token = pagination.next_page_token;
  if (pagination.next_page != null) {
    let next;
    try { next = new URL(pagination.next_page); } catch { throw invalid(); }
    if (next.origin !== origin || next.username || next.password ||
        next.pathname !== pathname || next.hash) throw invalid();
    const queryToken = next.searchParams.get('page_token');
    if (token == null) token = queryToken;
    if (!token || (queryToken != null && token !== queryToken)) throw invalid();
  }
  if (token == null) return null;
  if (typeof token !== 'string' || !token.trim() || token.length > 8192) throw invalid();
  return token;
}

export function calendlyClient(token, fetchImpl = fetch) {
  if (typeof token !== 'string' || !token.trim() || /\s/.test(token)) {
    throw new Error('Missing or invalid Calendly token');
  }
  async function request(method, url, body) {
    const headers = { Authorization: 'Bearer ' + token, Accept: 'application/json' };
    const options = { method, headers, redirect: 'error', cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs) };
    if (method === 'POST') {
      headers['Content-Type'] = 'application/json';
      try { options.body = JSON.stringify(body); }
      catch { throw new Error('Invalid Calendly request body'); }
    }
    // No automatic retries. In particular, a timed-out POST may have succeeded.
    let response;
    try { response = await fetchImpl(url.href, options); }
    catch { throw new Error(options.signal.aborted ? 'Calendly timeout' : 'Calendly request failed'); }
    if (response.status < 200 || response.status >= 300) {
      const error = new Error('Calendly HTTP ' + response.status);
      error.status = response.status;
      throw error;
    }
    try { return await response.json(); }
    catch { throw new Error(options.signal.aborted ? 'Calendly timeout' : 'Invalid Calendly response'); }
  }
  async function resource(method, url, body) {
    const result = await request(method, url, body);
    if (!result?.resource || typeof result.resource !== 'object' || Array.isArray(result.resource)) {
      throw new Error('Missing Calendly resource');
    }
    return result.resource;
  }
  return {
    async get(path, query = {}) { return resource('GET', endpoint(path, query)); },
    async post(path, body) { return resource('POST', endpoint(path, {}), body); },
    async list(path, query = {}) {
      const url = endpoint(path, { count: 100, ...query });
      const rows = [];
      const seen = new Set([url.searchParams.get('page_token')]);
      for (let page = 0; page < 1000; page++) {
        const result = await request('GET', url);
        if (!Array.isArray(result?.collection)) throw new Error('Missing Calendly collection');
        rows.push(...result.collection);
        const cursor = nextToken(result.pagination, url.pathname);
        if (!cursor) return rows;
        if (seen.has(cursor)) throw new Error('Repeated Calendly page');
        seen.add(cursor);
        // Rebuild from the original query, never fetch a server-provided next URL.
        url.searchParams.set('page_token', cursor);
      }
      throw new Error('Calendly page limit exceeded');
    },
  };
}
