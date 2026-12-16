const fs=require('fs'),{DatabaseSync}=require('node:sqlite'),assert=require('assert/strict'),{stripTypeScriptTypes}=require('node:module')
const sql=new DatabaseSync(':memory:')
for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')))sql.exec(fs.readFileSync('drizzle/'+f,'utf8'))
const env={DB:{prepare:q=>({bind:(...args)=>({first:()=>sql.prepare(q).get(...args),run:()=>({meta:sql.prepare(q).run(...args)}),all:()=>({results:sql.prepare(q).all(...args)})})}),batch:stmts=>stmts.map(x=>x.run())}}
const read=f=>stripTypeScriptTypes(fs.readFileSync('app/'+f+'.ts','utf8')).replace(/^import .*$/gm,'').replaceAll('export ','').replaceAll('import.meta.env.DEV','false')
const make=f=>new Function('env',read('identity')+'\n'+read('api/'+f+'/route')+'\nreturn {GET,POST}')(env)
const account=make('account'),notes=make('notes')
async function call(api,user={},payload){
 const method=payload?'POST':'GET'
 return api[method](new Request('https://test.invalid/',{method,headers:{'x-shinian':'app','content-type':'application/json','cookie':user.cookie||'','x-scope':user.scope||'','x-library':user.mode||'personal','oai-authenticated-user-id':user.platform||''},body:JSON.stringify(payload)}))
}
async function login(name,action='register',key='7'.repeat(64),status=200){
 const r=await call(account,{}, {name,action,key});assert.equal(r.status,status)
 if(status!==200)return
 return {cookie:r.headers.get('set-cookie').split(';')[0],scope:(await r.json()).scope}
}
;(async()=>{
 const a=await login('测试甲'),b=await login('测试乙')
 await login('测试甲','register',undefined,409)
 await login('测试甲','login','9'.repeat(64),401)
 const data={id:'same',body:'甲记录',title:'测试',cat:'未分类',tags:[],links:[],rev:0}
 assert.equal((await call(notes)).status,401)
 assert.equal((await call(notes,a,data)).status,200)
 assert.deepEqual(await (await call(notes,b)).json(),[])
 assert.equal((await call(notes,{cookie:b.cookie,scope:a.scope},data)).status,403)
 assert.equal((await call(notes,b,{...data,body:'乙记录'})).status,200)
 assert.equal((await call(notes,a)).status,200)
 assert.equal((await call(account,a,{action:'logout'})).status,200)
 assert.equal((await call(notes,a)).status,401)
 const c=await login('测试甲','login')
 assert.equal((await (await call(notes,c)).json())[0].body,'甲记录')
 const old={mode:'legacy',platform:'test-platform-id'}
 old.scope=(await (await call(account,old)).json()).scope
 assert.deepEqual(await (await call(notes,old)).json(),[])
 assert.equal((await call(notes,old,data)).status,200)
 assert.equal((await call(notes,{mode:'legacy',scope:old.scope})).status,401)
 console.log('PASS registration, duplicate, password, anonymous, account isolation, scope, logout, login, platform identity')
})()
