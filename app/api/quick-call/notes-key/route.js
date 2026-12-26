import {getPublicKey} from '@/lib/quick-call/pages.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export function GET(){
  if(process.env.VERCEL_ENV!=='production' || process.env.QUICK_CALL_PRIVATE_NOTES!=='enabled')return new Response(null,{status:404})
  return Response.json({publicKey:getPublicKey()},{headers:{'Cache-Control':'no-store'}})
}
