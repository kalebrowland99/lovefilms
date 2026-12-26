import { createHmac, randomBytes, createCipheriv, createDecipheriv, timingSafeEqual } from 'node:crypto'

export function auth(header) {
  const cron = process.env.CRON_SECRET
  if (!cron || cron.length < 32 || !header) return false
  const expected = Buffer.from('Bearer ' + cron)
  return expected.length === Buffer.byteLength(header) && timingSafeEqual(expected, Buffer.from(header))
}
function key() {
  const hex = process.env.QUICK_CALL_SECRET
  if (!/^[0-9a-f]{64}$/.test(hex || '')) throw Error('Missing Quick Call root key')
  return Buffer.from(hex,'hex')
}
export const digest = text => createHmac('sha256',key()).update(text).digest('hex')
export const signingKey = () => digest('calendly:signing:v1')
export function seal(label, data) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  cipher.setAAD(Buffer.from(label))
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(data),'utf8'),cipher.final()])
  return Buffer.concat([iv,cipher.getAuthTag(),ciphertext]).toString('base64')
}
export function open(label, data) {
  const b = Buffer.from(data,'base64')
  const dec = createDecipheriv('aes-256-gcm',key(),b.subarray(0,12))
  dec.setAAD(Buffer.from(label))
  dec.setAuthTag(b.subarray(12,28))
  return JSON.parse(Buffer.concat([dec.update(b.subarray(28)),dec.final()]).toString('utf8'))
}
// Keep customer data and credentials out of document IDs, logs and raw Firestore values.
export function ledger(db) {
  const ref = key => db.collection('quick_call_v1').doc(digest('key:'+key))
  const get = async key => {
    const s = await ref(key).get()
    return s.exists ? open(s.id,s.data().sealed) : null
  }
  const put = async (key,data) => {
    const d = ref(key)
    await d.set({sealed:seal(d.id,data)})
  }
  const insert = async (key,data) => {
    const d = ref(key)
    try { await d.create({sealed:seal(d.id,data)});return true }
    catch(e) { if (e.code === 6 || e.code === 'already-exists') return false; throw e }
  }
  // Reusable only for read-only work. SMS reservations never expire automatically.
  const lease = async (key,ttl) => db.runTransaction(async t=>{
    const d=ref('lease:'+key), s=await t.get(d)
    if(s.exists && open(s.id,s.data().sealed)>Date.now()) return false
    t.set(d,{sealed:seal(d.id,Date.now()+ttl)})
    return true
  })
  return {get,put,insert,lease}
}

// A sealed work item is acknowledged only after commit. A second handler can
// resume work after a crash, but can't repeat the irrevocable SMS reservation.
export function workQueue(db) {
  const jobs=db.collection('quick_call_jobs_v1')
  async function enqueue(key,event){
    const doc=jobs.doc(digest('job:'+key)), now=Date.now()
    try{await doc.create({payload:seal(doc.id,{event,entered:now}),due:now,attempts:0})}
    catch(e){if(e.code!==6 && e.code!=='already-exists')throw e}
    return doc.id
  }
  async function claim(id) {
    const doc=jobs.doc(id)
    return db.runTransaction(async tx=>{
      const snap=await tx.get(doc)
      if(!snap.exists)return null
      const {due,payload,attempts}=snap.data()
      if(!Number.isFinite(due) || due>Date.now())return null
      const job=open(id,payload)
      tx.update(doc,{due:Date.now()+180000,attempts:attempts+1})
      return {...job,attempt:attempts+1}
    })
  }
  async function finish(id,state,retry=false) {
    await jobs.doc(id).update({due:retry ? Date.now()+45000 : null,state,updated:Date.now()})
  }
  async function ready() {
    const snaps=await jobs.where('due','<=',Date.now()).limit(12).get()
    return snaps.docs.map(s=>s.id)
  }
  return {...ledger(db),enqueue,claim,finish,ready}
}
