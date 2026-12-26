export async function item(name){
  const id=process.env.QUICK_CALL_EDGE_ID, token=process.env.QUICK_CALL_EDGE_TOKEN
  if(!/^ecfg_[a-zA-Z0-9]+$/.test(id||'') || !token || !/^[a-zA-Z0-9_-]+$/.test(name))throw Error('Missing edge config')
  const response=await fetch('https://edge-config.vercel.com/'+id+'/item/'+name+'?version=1',{headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4500)})
  if(response.status===404)return null
  if(!response.ok)throw Error('Configuration unavailable')
  return response.json()
}
