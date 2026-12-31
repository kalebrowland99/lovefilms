import { createHmac, timingSafeEqual } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'

const API = 'https://api.quo.com'
const VERSION = '2026-03-30'
const MAX_BYTES = 5 * 1024 * 1024
const MAX_PAGES = 100
const UNPAGED = new Set(['/webhooks', '/opt-outs'])
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const invalid = () => new Error('Invalid Quo API response')

// Verify exact UTF-8 bytes before parsing. The caller must also claim webhook-id
// atomically in durable storage. Legitimate retries can arrive inside this window.
export function verifyQuo(headers, raw, secret, nowMs = Date.now()) {
  try {
    if (typeof raw !== 'string' || !raw || Buffer.byteLength(raw) > MAX_BYTES ||
        !Number.isFinite(nowMs) || typeof secret !== 'string' ||
        !/^whsec_[A-Za-z0-9+/]{2,1024}={0,2}$/.test(secret)) return false
    const id = headers.get('webhook-id')
    const stamp = headers.get('webhook-timestamp')
    const sigs = headers.get('webhook-signature')
    if (!id || !/^[^\s,]{1,256}$/.test(id) || !/^\d{1,12}$/.test(stamp) ||
        Math.abs(Math.floor(nowMs / 1000) - Number(stamp)) > 300 ||
        !sigs || sigs.length > 4096) return false
    const encoded = secret.slice(6)
    const key = Buffer.from(encoded, 'base64')
    const normalized = key.toString('base64')
    if (!key.length || (encoded !== normalized && encoded !== normalized.replace(/=+$/, ''))) return false
    const expected = createHmac('sha256', key)
      .update(id + '.' + stamp + '.').update(raw, 'utf8').digest('base64')
    return sigs.split(/\s+/).some(entry => {
      if (!/^v1,[A-Za-z0-9+/]{43}=$/.test(entry)) return false
      return timingSafeEqual(Buffer.from(entry.slice(3)), Buffer.from(expected))
    })
  } catch {
    return false
  }
}

function requestUrl(path, query) {
  if (typeof path !== 'string' || path.length > 1024 ||
      !/^(?:\/[A-Za-z0-9_-]+)+$/.test(path) || !record(query)) {
    throw new Error('Invalid Quo path or query')
  }
  const url = new URL(API + path)
  for (const [name, value] of Object.entries(query)) {
    if (!/^[a-zA-Z][a-zA-Z0-9]*(?:\[(?:all|in|lt|lte|gt|gte)\])?$/.test(name) ||
        !(typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) ||
        !String(value).length || /[\x00-\x1f\x7f]/.test(String(value)) ||
        (name === 'limit' && !/^(?:[1-9]|[1-4]\d|50)$/.test(String(value)))) {
      throw new Error('Invalid Quo query parameter')
    }
    url.searchParams.set(name, String(value))
  }
  if (url.href.length > 8192) throw new Error('Quo URL too long')
  return url.href
}

async function readEnvelope(response) {
  const reader = response.body?.getReader()
  if (!reader) throw invalid()
  const chunks = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_BYTES) throw invalid()
      chunks.push(value)
    }
    const envelope = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!record(envelope) || !Object.hasOwn(envelope, 'data')) throw invalid()
    return envelope
  } catch {
    void reader.cancel().catch(() => {})
    throw invalid()
  } finally {
    reader.releaseLock()
  }
}

function localRateGate() {
  let next=0
  return {
    async take(){
      const deadline=Date.now()+12000
      for(;;){
        const now=Date.now(), wait=next-now
        if(now>deadline || wait>deadline-now)throw Object.assign(new Error('Quo rate gate busy'),{status:429})
        if(wait<=0){next=now+500;return}
        await sleep(wait)
      }
    },
    async defer(ms){next=Math.max(next,Date.now()+ms)}
  }
}

function retryDelay(response, fallback) {
  const header=response.headers?.get('Retry-After')?.trim()
  if(!header)return fallback
  const ms=/^\d+$/.test(header)?Number(header)*1000:Date.parse(header)-Date.now()
  return Number.isSafeInteger(ms)?Math.max(fallback,ms):fallback
}

export function quoClient(apiKey, fetchImpl = fetch, gate = localRateGate()) {
  if (typeof apiKey !== 'string' || !/^[!-~]{1,4096}$/.test(apiKey) ||
      typeof fetchImpl !== 'function' || typeof gate?.take !== 'function' ||
      typeof gate?.defer !== 'function') throw new Error('Invalid Quo configuration')
  // Server workers share the durable gate; standalone clients use a local gate.
  // Never retry a write, including 429 or 5xx responses.
  async function request(path, query, body) {
    const url = requestUrl(path, query)
    const write = body !== undefined
    const headers = { Authorization: apiKey, 'Quo-Api-Version': VERSION }
    let payload
    if (write) {
      headers['Content-Type'] = 'application/json'
      try { payload = JSON.stringify(body) } catch { throw new Error('Invalid Quo body') }
      if (!payload || Buffer.byteLength(payload) > MAX_BYTES) throw new Error('Invalid Quo body')
    }
    for(let attempt=0;;attempt++){
      await gate.take()
      const signal = AbortSignal.timeout(10000)
      let response
      try {
        response = await fetchImpl(url, {
          method: write ? 'POST' : 'GET', headers, body: payload,
          redirect: 'manual', cache: 'no-store', signal
        })
      } catch {
        throw new Error(signal.aborted ? 'Quo timeout' : 'Quo request failed')
      }
      if (!Number.isInteger(response?.status)) throw invalid()
      if (response.status >= 200 && response.status < 300)return readEnvelope(response)
      void response.body?.cancel().catch(() => {})
      const limited=response.status===429
      const transient=response.status>=500 && response.status<=599
      if(limited || transient){
        const delay=retryDelay(response,limited?30000:1000*(2**attempt))
        await gate.defer(delay)
        // Longer cooldowns are respected by the durable worker queue. Do not
        // keep a webhook's runtime alive waiting for a long Retry-After.
        if(!write && attempt===0 && delay<=12000)continue
      }
      throw Object.assign(new Error('Quo HTTP ' + response.status), {status:response.status})
    }
  }
  async function single(path, query, body) {
    const { data } = await request(path, query, body)
    if (!record(data)) throw invalid()
    return data
  }
  return {
    async get(path, query = {}) { return single(path, query) },
    async post(path, body) {
      if (!record(body)) throw new Error('Invalid Quo body')
      return single(path, {}, body)
    },
    async list(path, query = {}) {
      if (!record(query)) throw new Error('Invalid Quo query')
      const paged = !UNPAGED.has(path)
      const params = paged ? { limit: 50, ...query } : { ...query }
      const seen = new Set([params.after])
      const rows = []
      for (let page = 0; page < MAX_PAGES; page++) {
        const { data, nextCursor } = await request(path, params)
        if (!Array.isArray(data) || !data.every(record) ||
            data.length > Number(params.limit ?? 50)) throw invalid()
        rows.push(...data)
        if (nextCursor === null || (!paged && nextCursor === undefined)) return rows
        if (!paged || typeof nextCursor !== 'string' || !nextCursor.trim() ||
            nextCursor.length > 4096 || seen.has(nextCursor)) throw invalid()
        seen.add(nextCursor)
        params.after = nextCursor
      }
      throw new Error('Quo pagination limit exceeded')
    }
  }
}

// Both single and list filters are supported by Quo. A failed read never
// implies consent. Retry a rejected filter only, with the same recipient.
export async function optOutStatus(q, phoneNumber) {
  try {
    return await q.list('/opt-outs', {phoneNumber})
  } catch (error) {
    if (![400,404].includes(error?.status)) throw error
    return q.list('/opt-outs', {'phoneNumber[in]':phoneNumber})
  }
}

// Quo applies workspace-wide opt-outs to one-to-one SMS at submission.
// Some API versions have no separate /opt-outs route. In that case only,
// require an active, carrier-approved registration and full message history.
// Never synthesize a negative opt-out record or retry a rejected send.
export async function recipientPolicy(q, phoneNumber) {
  let rows
  try { rows=await optOutStatus(q,phoneNumber) }
  catch(error){
    if(error?.status!==404 || !/^\+1\d{10}$/.test(phoneNumber)) throw error
    const reg=await q.get('/a2p-registration')
    return reg?.status==='approved' && reg.draft===false ? 'provider-enforced':'hold'
  }
  if(rows.length!==1 || rows[0].phoneNumber!==phoneNumber)return 'hold'
  const row=rows[0]
  if(row.optedOut===true)return 'opted-out'
  if(row.optedOut!==false || row.blocked===true || row.isBlocked===true ||
      row.active===false || row.disabled===true || row.deletedAt!=null ||
      ['inactive','blocked','disabled','deleted'].includes(row.status))return 'hold'
  return 'checked'
}
