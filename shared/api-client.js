// How Cloudflare Pages Functions reach the API Worker.
// Preferred: a service binding named API (Pages → Settings → Bindings → Service binding → cameo-api).
// Fallback: API_ORIGIN, an HTTPS URL of a publicly reachable API (e.g. a workers.dev URL).
export function apiConfigured(env){
 if(env.API)return true;
 try{return new URL(env.API_ORIGIN).protocol==='https:';}catch{return false;}
}
export function apiFetch(env,pathAndSearch,init={}){
 if(env.API)return env.API.fetch(new Request(new URL(pathAndSearch,'https://cameo-api.internal'),init));
 return fetch(new Request(new URL(pathAndSearch,env.API_ORIGIN),init));
}
