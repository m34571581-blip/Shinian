import {env} from 'cloudflare:workers'
export const DB=()=>env.DB!
const enc=new TextEncoder()
export const hex=(buf:ArrayBuffer)=>Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join('')
export const hash=async(s:string)=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)))
export async function verifyKey(key:string,salt:string){
 const material=await crypto.subtle.importKey('raw',enc.encode(key),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},material,256))
}
export function valid(r:Request){
 const site=r.headers.get('sec-fetch-site')
 return (!site||site==='same-origin')&&r.headers.get('content-type')?.startsWith('application/json')&&r.headers.get('x-shinian')==='app'
}
const cookie=import.meta.env.DEV?'sn_device':'__Host-sn_device'
export const ticket=(r:Request)=>r.headers.get('cookie')?.split(/;\s*/).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)
export const setTicket=(v:string,age:number)=>cookie+'='+v+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(import.meta.env.DEV?'':'; Secure')
export async function identity(r:Request){
 if(r.headers.get('x-library')==='legacy'){
 const owner=r.headers.get('oai-authenticated-user-id')
 if(owner)return {owner,name:'ChatGPT',scope:await hash(owner),legacy:true}
 return null
 }
 const t=ticket(r)
 if(!t)return null
 const row=await DB().prepare('SELECT a.name,a.owner FROM devices d JOIN accounts a ON a.owner=d.owner WHERE d.digest=? AND d.expires>?').bind(await hash(t),Date.now()).first<{owner:string,name:string}>()
 return row?{...row,scope:await hash(row.owner),legacy:false}:null
}
