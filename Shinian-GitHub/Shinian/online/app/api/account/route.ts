import {identity,ticket,setTicket,DB,hash,verifyKey,valid} from '../../identity'
const reply=(data:object,status=200,cookie?:string)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store',...(cookie?{'Set-Cookie':cookie}:{})}})
export async function GET(r:Request){
 const u=await identity(r)
 return reply(u?{name:u.name,scope:u.scope,legacy:u.legacy}:{})
}
async function limited(key:string,max:number){
 const now=Date.now(),until=now+900000
 const row=await DB().prepare('INSERT INTO limits(bucket,hits,until) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN until<=? THEN 1 ELSE hits+1 END, until=CASE WHEN until<=? THEN excluded.until ELSE until END RETURNING hits').bind(await hash(key),until,now,now).first<{hits:number}>()
 return !row||row.hits>max
}
export async function POST(r:Request){
 if(!valid(r))return reply({},403)
 const {action,name,key}=await r.json() as any
 const db=DB(),old=ticket(r)
 if(action==='logout'){
 if(old)await db.prepare('DELETE FROM devices WHERE digest=?').bind(await hash(old)).run()
 return reply({},200,setTicket('',0))
 }
 if(!['login','register'].includes(action)||typeof name!=='string'||!/^[a-z0-9_\-\u4e00-\u9fff]{3,24}$/.test(name)||typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key))return reply({error:'请检查用户名与密码格式'},400)
 const ip=r.headers.get('cf-connecting-ip')||'shared'
 if(await limited(action+':'+ip,action==='register'?15:80)||await limited('name:'+name,20))return reply({error:'操作频繁，请在 15 分钟后重试'},429)
 let owner='sn:'+crypto.randomUUID()
 if(action==='register'){
 const salt=crypto.randomUUID()
 const result=await db.prepare('INSERT OR IGNORE INTO accounts(name,owner,salt,verifier) VALUES(?,?,?,?)').bind(name,owner,salt,await verifyKey(key,salt)).run()
 if(!result.meta.changes)return reply({error:'用户名已被使用，请换一个或直接登录'},409)
 }else{
 const row=await db.prepare('SELECT owner,salt,verifier FROM accounts WHERE name=?').bind(name).first<{owner:string,salt:string,verifier:string}>()
 const proof=await verifyKey(key,row?.salt||crypto.randomUUID())
 let mismatch=0
 for(let i=0;i<64;i++)mismatch|=proof.charCodeAt(i)^(row?.verifier.charCodeAt(i)??0)
 if(!row||mismatch)return reply({error:'用户名或密码不正确'},401)
 owner=row.owner
 }
 const value=crypto.randomUUID()+crypto.randomUUID(),age=2592000
 await db.batch([db.prepare('DELETE FROM devices WHERE expires<=? OR digest=?').bind(Date.now(),await hash(old||'')),db.prepare('DELETE FROM limits WHERE until<=?').bind(Date.now()),db.prepare('INSERT INTO devices(digest,owner,expires) VALUES(?,?,?)').bind(await hash(value),owner,Date.now()+age*1000)])
 return reply({name,scope:await hash(owner),legacy:false},200,setTicket(value,age))
}
