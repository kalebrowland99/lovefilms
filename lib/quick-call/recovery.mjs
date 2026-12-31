import { EVENT, ORG, HOSTS } from './config.mjs';
import { currentSalesHosts } from './booking.mjs';
const MIN_AGE=15*60000, MAX_AGE=90*60000;
const active=r=>r?.status==='active'&&!r.cancellation;
export function eligibleRecovery(event,invitee,mode,now,hosts) {
  const age=now-Date.parse(invitee?.created_at);
  return mode?.live===true && Number.isSafeInteger(mode.since) && mode.since>0 &&
    active(event) && event.event_type===EVENT && Date.parse(event.start_time)>now &&
    event.event_memberships?.length===1 && hosts.includes(event.event_memberships[0].user) &&
    Object.hasOwn(HOSTS,event.event_memberships[0].user) &&
    active(invitee) && invitee.event===event.uri && invitee.rescheduled===false &&
    !invitee.old_invitee&&!invitee.new_invitee&&!invitee.no_show &&
    typeof invitee.uri==='string' && invitee.uri.startsWith(event.uri+'/invitees/') &&
    Date.parse(invitee.created_at)>=mode.since && age>=MIN_AGE && age<MAX_AGE;
}
// Observe actual Calendly records independently of the webhook subscription.
// Recovery passes through the ordinary worker, all eligibility/history checks,
// and the same non-expiring SMS reservation as the direct event.
export async function reconcileBookings(c,store,mode,now=Date.now()) {
  if(mode?.live!==true || !Number.isSafeInteger(mode.since) || mode.since<=0)return 0;
  const hosts=await currentSalesHosts(c);
  if(!hosts.length)throw Error('No verified sales identity');
  const rows=await c.list('/scheduled_events',{organization:ORG,status:'active',min_start_time:new Date(now).toISOString(),count:30});
  let queued=0;
  for(const e of rows){
    if(!active(e)||e.event_type!==EVENT||Date.parse(e.start_time)<=now ||
       e.event_memberships?.length!==1||!hosts.includes(e.event_memberships[0].user))continue;
    const age=now-Date.parse(e.created_at);
    if(!Number.isFinite(age)||age<MIN_AGE||age>=MAX_AGE)continue;
    const invitees=await c.list(e.uri+'/invitees',{status:'active',count:10});
    for(const i of invitees){
      if(!eligibleRecovery(e,i,mode,now,hosts))continue;
      // Separate recovery work item can revisit a terminal webhook result,
      // but cannot replay a reserved or previously sent message.
      await store.enqueue('recovery:intro:'+i.uri,{type:'invitee.created',id:i.uri,recovery:true});
      queued++;
    }
  }
  return queued;
}
