import './fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { HOSTS, SALES, MAIN } from '../lib/quick-call/config.mjs'
import { resolveInbox, screen, sms, resolveLegacyInbox, screenLegacy, legacyReply } from '../lib/quick-call/sales.mjs'

const [alex, pat] = Object.keys(HOSTS)
const [pn1, pn2] = SALES
const now = Date.now()
const booking = {
  uri: 'invitee', event: 'call', host: alex, first: 'Avery', email: 'avery@example.test',
  phone: '+12025550144', startMs: now + 3600000, createdMs: now - 60000,
}
const inbox = { pn: pn2, userId: 'USa', first: 'Alex', number: '+12025550102' }
const a = { id: 'USa', firstName: 'Alex', email: 'alex@example.test' }
const p = { id: 'USp', firstName: 'Pat', email: 'pat@example.test' }
const owner = { id: 'USo', firstName: 'Owner', email: 'owner@example.test' }

function fake() {
  const rows = {
    '/users': [a, p, owner],
    '/phone-numbers': [
      { id: pn1, phoneNumber: '+12025550101', name: 'Alex' },
      { id: pn2, phoneNumber: inbox.number, name: 'Pat', restrictions: { messaging: { US: 'unrestricted' } } },
      { id: MAIN, phoneNumber: '+12025550103', name: 'Main' },
    ],
    ['/phone-numbers/' + pn1 + '/users']: [owner, p],
    ['/phone-numbers/' + pn2 + '/users']: [a, owner],
    '/opt-outs': [{ phoneNumber: booking.phone, optedOut: false }],
    incoming: [], outgoing: [],
  }
  const q = {
    async list(path, query = {}) {
      if (path === '/messages') {
        const { direction } = query
        assert.deepEqual(query, direction === 'incoming'
          ? { direction: 'incoming', from: booking.phone }
          : { direction: 'outgoing', to: booking.phone })
        return rows[direction]
      }
      if (path === '/opt-outs') assert.deepEqual(query, { phoneNumber: booking.phone })
      assert.ok(Object.hasOwn(rows, path))
      return rows[path]
    },
  }
  const message = (id, text, seconds, incoming = false) => ({
    id, text, createdAt: new Date(booking.createdMs + seconds * 1000).toISOString(),
    conversationId: 'CNlead', phoneNumberId: pn2, userId: incoming ? null : inbox.userId,
    direction: incoming ? 'incoming' : 'outgoing', status: incoming ? 'received' : 'delivered',
    from: incoming ? booking.phone : inbox.number, to: [incoming ? inbox.number : booking.phone], media: [],
  })
  const intro = message('ACintro', sms('intro', booking), 5)
  const question = message('ACquestion', sms('question', booking), 10)
  const answer = message('ACyes', 'Yes, that’s me!', 15, true)
  return { rows, q, intro, question, answer }
}

test('resolves both hosts using live assignments, including a swap despite wrong labels', async () => {
  const { rows, q } = fake()
  assert.deepEqual(await resolveInbox(q, alex), inbox)
  assert.deepEqual(await resolveInbox(q, pat), { pn: pn1, number: '+12025550101', userId: 'USp', first: 'Pat' })
  rows['/phone-numbers/' + pn1 + '/users'] = [owner, a]
  rows['/phone-numbers/' + pn2 + '/users'] = [owner, p]
  assert.equal((await resolveInbox(q, alex)).pn, pn1)
  assert.equal((await resolveInbox(q, pat)).pn, pn2)
})

test('holds when host, approved line, user identity or single membership is uncertain', async () => {
  const first = '/phone-numbers/' + pn1 + '/users'
  const second = '/phone-numbers/' + pn2 + '/users'
  assert.equal(await resolveInbox(fake().q, 'unapproved'), null)
  for (const change of [
    rows => rows['/users'].push({ ...a, id: 'USdup' }),
    rows => { rows['/users'][0] = { ...a, firstName: 'Other' } },
    rows => rows['/phone-numbers'].splice(1, 1),
    rows => rows[first].push(a),
    rows => rows[second].push(p),
    rows => { rows[second] = [owner] },
    rows => { rows[second] = [{ ...a, email: 'wrong@example.test' }] },
    rows => { rows[second] = [{ ...a, id: 'USdifferent' }] },
    rows => { rows[second] = [{ ...a, disabled: true }] },
  ]) {
    const { rows, q } = fake()
    change(rows)
    assert.equal(await resolveInbox(q, alex), null)
  }
})

test('exact approved content, with separate host and lead substitutions', () => {
  assert.equal(sms('intro', booking), 'This is Alex from The Love Team. Thank you for scheduling an appointment! Please be sure to watch this video https://www.theloveteams.com/call-confirmed. It gives you a lot of important info about our call. Also, just a reminder, we add a big add-on to your package for showing up to our voice call 😊')
  assert.ok(sms('intro', { ...booking, host: pat }).startsWith('This is Pat from The Love Team.'))
  assert.equal(sms('question', booking), 'Is this Avery?')
  assert.equal(sms('reply', booking), "Perfect!! I'm so excited to chat with you! If your partner is available, we'd love to have you both on the call 😊")
  assert.throws(() => sms('reminder', booking))
})

test('intro requires a fresh, active lead and verified opt-in status across all lines', async () => {
  assert.equal(await screen(fake().q, booking, inbox, 'intro'), true)
  for (const change of [
    r => { r['/opt-outs'][0].optedOut = true },
    r => { r['/opt-outs'][0].phoneNumber = '+12025550109' },
    r => { r['/opt-outs'] = [] },
    r => { r['/phone-numbers'][1].restrictions.messaging.US = 'restricted' },
    r => { r['/phone-numbers'][2].phoneNumber = booking.phone },
    r => r.incoming.push({ text: 'Please stop contacting me' }),
    r => r.outgoing.push({ phoneNumberId: MAIN, text: 'Prior contact' }),
  ]) {
    const { rows, q } = fake()
    change(rows)
    assert.equal(await screen(q, booking, inbox, 'intro'), false)
  }
  for (const override of [{ first: 'TEZT' }, { email: 'avery+test@example.test' }, { blocked: true },
    { startMs: now - 1 }, { phone: inbox.number }, { email: a.email }, { first: 'Avery\nLink' }]) {
    assert.equal(await screen(fake().q, { ...booking, ...override }, inbox, 'intro'), false)
  }
  assert.equal(await screen(fake().q, booking, { ...inbox, pn: MAIN }, 'intro'), false)
  await assert.rejects(screen({ list: async () => { throw new Error('unavailable') } }, booking, inbox, 'intro'))
})

test('question requires just the verified delivered intro in the correct inbox', async () => {
  const { q, rows, intro } = fake()
  const check = () => screen(q, booking, inbox, 'question', intro.id)
  assert.equal(await check(), false)
  rows.outgoing = [intro]
  assert.equal(await check(), true)
  assert.equal(await screen(q, booking, inbox, 'question', 'ACelse'), false)
  for (const changes of [{ status: 'sent' }, { status: 'failed' }, { text: 'Different' },
    { to: [booking.phone, '+12025550123'] }, { userId: owner.id }, { phoneNumberId: MAIN }]) {
    rows.outgoing = [{ ...intro, ...changes }]
    assert.equal(await check(), false)
  }
  rows.outgoing = [intro, intro]
  assert.equal(await check(), false)
  rows.outgoing = [intro]
  rows.incoming = [{ text: 'Hi' }]
  assert.equal(await check(), false)
})

test('identity confirmation requires the latest direct and unambiguous answer to the right question', async () => {
  const { q, rows, intro, question, answer } = fake()
  const check = () => screen(q, booking, inbox, 'reply', answer.id)
  rows.outgoing = [question, intro]
  rows.incoming = [answer]
  assert.equal(await check(), true)
  assert.equal(await screen(q, booking, inbox, 'reply', 'ACwrong'), false)
  for (const text of ['YES!', ' yep ', "That's me.", 'Correct', 'Yes, that’s me!', 'Yes 😊', 'yessss!', 'Hi! This is Avery', 'Yes this is Avery.', '👍🏼', 'Yep, that’s me!', 'Yes it is!!', 'Hey, yes!', "it's Avery", 'Speaking!', 'Yessir']) {
    rows.incoming = [{ ...answer, text }]
    assert.equal(await check(), true)
  }
  for (const text of ['Hi!', 'This is somebody else', 'It’s Cameron', '👍 no', 'Yes, wrong number', 'yes please cancel', 'Nope', 'Who is this?', 'Yes?', 'Yes but what does it cost?', 'yes, stop', 'TEZT', 'Not me', 'STOP', 'Maybe', '']) {
    rows.incoming = [{ ...answer, text }]
    assert.equal(await check(), false)
  }
  rows.incoming = [{...answer, text:'Yes', status:'sent'}]
  assert.equal(await check(),true)
  for (const changes of [{ phoneNumberId: MAIN }, { from: '+12025550143' }, { status: 'failed' },
    { createdAt: question.createdAt }, { media: [{}] }, { conversationId: 'CNother' }]) {
    rows.incoming = [{ ...answer, ...changes }]
    assert.equal(await check(), false)
  }
  rows.incoming = [answer]
  for (const outgoing of [[intro], [{ ...question, text: 'Is this Jordan?' }], [intro, question, { ...question, text: 'Thanks!' }],
    [question, { ...intro, text: sms('reply', booking) }], [{ ...question, userId: owner.id }]]) {
    rows.outgoing = outgoing
    assert.equal(await check(), false)
  }
  rows.outgoing = [question, intro]
  rows.incoming.push({ ...answer, text: 'Can we reschedule?', id: 'AClater' })
  assert.equal(await check(), false)
})

const legacy = { ...booking, host: 'original', ownerEmail: owner.email }
const main = { pn: MAIN, userId: owner.id, first: owner.firstName, number: '+12025550103' }
const membership = '/phone-numbers/' + MAIN + '/users'
function legacyFixture() {
  const { q, rows, intro, question, answer } = fake()
  rows[membership] = [owner]
  rows.outgoing = [question, intro].map(m => ({ ...m, phoneNumberId: MAIN, userId: owner.id, from: main.number }))
  rows.outgoing[1].text = intro.text.replace('This is Alex ', 'This is Jordan ')
  rows.incoming = [{ ...answer, phoneNumberId: MAIN, to: [main.number] }]
  return { q, rows }
}

test('legacy route requires exactly one current Main member with the Calendly owner email', async () => {
  const { q } = legacyFixture()
  assert.deepEqual(await resolveLegacyInbox(q, legacy), main)
  assert.equal(await resolveLegacyInbox(q, { ...legacy, ownerEmail: a.email }), null)
  for (const change of [
    r => { r[membership] = [] },
    r => r[membership].push(p),
    r => { r[membership] = [{ ...owner, email: p.email }] },
    r => { r[membership] = [{ ...owner, id: p.id }] },
    r => r['/users'].push({ ...owner, id: 'USother' }),
    r => { r['/phone-numbers'][2].disabled = true },
  ]) {
    const f = legacyFixture()
    change(f.rows)
    assert.equal(await resolveLegacyInbox(f.q, legacy), null)
    assert.equal(await screenLegacy(f.q, legacy, main, 'ACyes', 'Jordan'), false)
  }
})

test('Main is reply-only after a verified delivered legacy intro and exact question', async () => {
  const { q } = legacyFixture()
  assert.equal(await screenLegacy(q, legacy, main, 'ACyes', 'Jordan'), true)
  assert.equal(legacyReply(), sms('reply', booking))
  assert.equal(await screenLegacy(q, legacy, main, 'ACyes', 'Other'), false)
  assert.equal(await screenLegacy(q, legacy, main, 'ACother', 'Jordan'), false)
  assert.equal(await screenLegacy(q, legacy, inbox, 'ACyes', 'Jordan'), false)
  for (const step of ['intro', 'question', 'reply']) assert.equal(await screen(q, legacy, main, step), false)
  assert.throws(() => sms('intro', legacy))
  for (const change of [
    r => { r.outgoing.pop() },
    r => { r.outgoing[1].text += ' extra' },
    r => { r.outgoing[1].status = 'failed' },
    r => { r.outgoing[0].text = 'Is this someone else?' },
    r => { r.outgoing[0].phoneNumberId = pn2 },
    r => { r.outgoing[0].userId = a.id },
    r => { r.incoming[0].text = 'Yes but how much?' },
    r => { r.incoming[0].conversationId = 'CNother' },
    r => { r.incoming[0].to.push(inbox.number) },
    r => { r.incoming.push({ ...r.incoming[0], id: 'ACother', text: 'Stop' }) },
    r => { r.outgoing.push({ ...r.outgoing[0], id: 'ACother', text: legacyReply() }) },
    r => { r['/opt-outs'][0].optedOut = true },
  ]) {
    const f = legacyFixture()
    change(f.rows)
    assert.equal(await screenLegacy(f.q, legacy, main, 'ACyes', 'Jordan'), false)
  }
})
test('when no separate suppression route exists, require carrier approval and a clean workspace-wide history', async () => {
  const {rows,q,question,answer,intro}=fake()
  const list=q.list
  let status=404
  q.list=async(p,args)=>{
    if(p==='/opt-outs') throw Object.assign(new Error('Unavailable'),{status})
    return list(p,args)
  }
  q.get=async path=>{
    assert.equal(path,'/a2p-registration')
    return {status:'approved',draft:false}
  }
  assert.equal(await screen(q,booking,inbox,'intro'),true)
  rows.incoming=[{...answer,text:'STOP'}]
  assert.equal(await screen(q,booking,inbox,'intro'),false)
  rows.outgoing=[question,intro]
  assert.equal(await screen(q,booking,inbox,'reply',answer.id),false)
  rows.incoming=[answer]
  assert.equal(await screen(q,booking,inbox,'reply',answer.id),true)
  rows.incoming.push({...answer,phoneNumberId:MAIN,text:'unsubscribe'})
  assert.equal(await screen(q,booking,inbox,'reply',answer.id),false)
  rows.incoming=[]
  rows.outgoing=[]
  q.get=async()=>({status:'pending',draft:false})
  assert.equal(await screen(q,booking,inbox,'intro'),false)
  q.get=async()=>({status:'approved',draft:true})
  assert.equal(await screen(q,booking,inbox,'intro'),false)
  status=401
  await assert.rejects(screen(q,booking,inbox,'intro'))
  status=503
  await assert.rejects(screen(q,booking,inbox,'intro'))
})
test('a split reply is classified in order only for the newest inbound id and same identity question',async()=>{
  const {rows,q,intro,question,answer}=fake()
  rows.outgoing=[intro,question]
  const hi={...answer,text:'Hi',id:'AChi',createdAt:new Date(Date.parse(answer.createdAt)-500).toISOString()}
  const yes={...answer,text:'You got her'}
  rows.incoming=[yes,hi]
  let calls=0
  const decide=async (value,first)=>{calls++;return first==='Avery'&&value==='Hi\nYou got her'}
  assert.equal(await screen(q,booking,inbox,'reply',hi.id,decide),false)
  assert.equal(await screen(q,booking,inbox,'reply',yes.id,decide),true)
  rows.incoming=[yes,{...hi,text:'STOP'}]
  assert.equal(await screen(q,booking,inbox,'reply',yes.id,decide),false)
  rows.incoming=[yes,{...hi,phoneNumberId:MAIN}]
  assert.equal(await screen(q,booking,inbox,'reply',yes.id,decide),false)
  assert.equal(calls,1)
})
