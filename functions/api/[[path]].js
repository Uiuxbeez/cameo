// Cloudflare Pages same-origin proxy to the cameo-api Worker (service binding API, or API_ORIGIN).
import {apiConfigured,apiFetch} from '../../shared/api-client.js';
export async function onRequest({request,env}) {
 if(!apiConfigured(env))return Response.json({error:'The API is not configured.'},{status:503});
 const original=new URL(request.url);
 const headers=new Headers(request.headers);headers.delete('host');headers.delete('x-forwarded-host');headers.delete('x-forwarded-for');
 headers.set('x-forwarded-for',request.headers.get('cf-connecting-ip')||'');
 try {return await apiFetch(env,original.pathname+original.search,{method:request.method,headers,body:['GET','HEAD'].includes(request.method)?undefined:request.body,redirect:'manual'});}
 catch {return Response.json({error:'The API is temporarily unavailable.'},{status:502});}
}
