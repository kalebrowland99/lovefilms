const config = JSON.parse(process.env.QUICK_CALL_CONFIG || '{}')
export const { ORG, EVENT, URL_BOOK, SALES = [], MAIN, HOSTS = {} } = config
export const ORIGIN = 'https://www.theloveteams.com'
export const QUO_EVENTS = ['message.received','message.delivered','message.failed','message.undelivered','call.completed','call.summary.completed','call.transcript.completed']
export const CAL_EVENTS = ['invitee.created', 'invitee.canceled']
export function configured() {
  return Boolean(ORG && EVENT && URL_BOOK && SALES.length === 2 && new Set(SALES).size === 2 &&
    MAIN && !SALES.includes(MAIN) && Object.keys(HOSTS).length === 2 && Object.values(HOSTS).every(h=>h.first && h.email))
}
