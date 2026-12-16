import {env} from "cloudflare:workers"
import {identity,valid} from '../../identity'
async function user(r:Request){const u=await identity(r);return u&&u.scope===r.headers.get('x-scope')?u.owner:null}
export async function GET(r:Request){
 const owner=await user(r)
 if(!owner)return new Response(null,{status:401})
 const {results}=await env.DB!.prepare('SELECT data,rev FROM notes WHERE owner=?').bind(owner).all<{data:string,rev:number}>()
 return Response.json(results.map(x=>({...JSON.parse(x.data),rev:x.rev})),{headers:{'Cache-Control':'private, no-store'}})
}
export async function POST(r:Request){
 const owner=await user(r)
 if(!owner||!valid(r)||!r.headers.get('content-type')?.startsWith('application/json')||r.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403})
 const n=await r.json() as any
 if(!n||typeof n.id!=='string'||n.id.length>90||typeof n.title!=='string'||typeof n.cat!=='string'||!Array.isArray(n.tags)||!n.id||typeof n.body!=='string'||!n.title||!Array.isArray(n.links)||!Number.isInteger(n.rev))return new Response(null,{status:400})
 if(new TextEncoder().encode(JSON.stringify(n)).length>500000)return new Response(null,{status:413})
 const out=n.rev===0?await env.DB!.prepare('INSERT OR IGNORE INTO notes(owner,id,data,rev) VALUES(?,?,?,1)').bind(owner,n.id,JSON.stringify(n)).run():await env.DB!.prepare('UPDATE notes SET data=?,rev=rev+1 WHERE owner=? AND id=? AND rev=?').bind(JSON.stringify(n),owner,n.id,n.rev).run()
 return new Response(null,{status:out.meta.changes?200:409})
}