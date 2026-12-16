"use client"
import {useEffect,useState} from 'react'
import {Plane} from './art'
const headers={'Content-Type':'application/json','X-Shinian':'app'}
async function derive(name,password){
 const enc=new TextEncoder(),material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode('shinian:v1:'+name),iterations:600000,hash:'SHA-256'},material,256)
 return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('')
}
async function who(legacy=false){
 const r=await fetch('/api/account',{cache:'no-store',headers:{'X-Library':legacy?'legacy':'personal'}})
 if(!r.ok)throw Error('连接失败，请刷新重试')
 return r.json()
}
export default function Access({Home,Logo}){
 const [user,set]=useState(null),[loaded,ready]=useState(false),[busy,wait]=useState(false),[error,warn]=useState(''),[register,mode]=useState(false)
 useEffect(()=>{let active=true
 async function boot(){try{
 const entry=new URLSearchParams(location.search).get('account')
 if(entry==='register'||entry==='login'){
 mode(entry==='register');sessionStorage.snOld='0';history.replaceState(null,'','/');return
 }
 let legacy=location.search==='?old=1'||sessionStorage.snOld==='1'
 let u=await who(legacy)
 if(legacy&&!u.scope)u=await who()
 if(!legacy&&!u.scope&&sessionStorage.snOld!=='0')u=await who(true)
 if(active&&u.scope){set(u);sessionStorage.snOld=u.legacy?'1':'0'}
 if(location.search==='?old=1')history.replaceState(null,'','/')
 }catch{warn('连接失败，请刷新重试')}finally{ready(true)}}
 boot();return()=>{active=false}},[])
 useEffect(()=>{if(!user)return
 function check(){who(user.legacy).then(u=>{if(u.scope!==user.scope)location.reload()}).catch(()=>{})}
 window.addEventListener('pageshow',check);window.addEventListener('focus',check)
 function changed(e){if(e.key==='snSwitch'&&!user.legacy)location.reload()}
 window.addEventListener('storage',changed)
 return()=>{window.removeEventListener('focus',check);window.removeEventListener('pageshow',check);window.removeEventListener('storage',changed)}
 },[user])
 async function submit(e){
 e.preventDefault();if(busy)return
 const form=new FormData(e.currentTarget),name=String(form.get('name')).trim().toLowerCase(),password=String(form.get('password'))
 if(!/^[a-z0-9_\-\u4e00-\u9fff]{3,24}$/.test(name))return warn('用户名限 3 至 24 个汉字、英文字母、数字、下划线或短横线')
 if(password.length<10||password.length>128)return warn('密码长度需为 10 至 128 位')
 if(register&&password!==form.get('repeat'))return warn('两次输入的密码不一致')
 wait(true);warn('')
 try{
 const key=await derive(name,password)
 const r=await fetch('/api/account',{method:'POST',headers,body:JSON.stringify({action:register?'register':'login',name,key})})
 const u=await r.json()
 if(!r.ok)return warn(u.error||'暂时无法登录，请稍后重试')
 if((await who()).scope!==u.scope)return warn('请允许此网站使用 Cookie 再登录')
 sessionStorage.snOld='0';localStorage.snSwitch=crypto.randomUUID();set(u)
 }catch{warn('连接失败，请稍后重试')}finally{wait(false)}
 }
 async function logout(){
 if(!confirm('退出当前账号？未保存的修改将丢失。'))return
 if(user.legacy){sessionStorage.snOld='0';window.open('/signout-with-chatgpt?return_to=%2F','_top');return}
 try{const r=await fetch('/api/account',{method:'POST',headers,body:JSON.stringify({action:'logout'})})
 if(!r.ok)throw Error();localStorage.snSwitch=crypto.randomUUID();location.replace('/?account=login')
 }catch{alert('退出未完成，请联网重试')}}
 if(user)return <Home key={user.scope} user={user} logout={logout}/>
 return <div className="gate"><div className="access"><div className="brand"><Logo/>拾念</div><Plane/>
 {!loaded?<p>正在打开灵感库…</p>:<>
 <h1>{register?'创建拾念账号':'登录拾念'}</h1>
 <p>{register?'只需用户名和密码，即可拥有自己的灵感库。':'继续记录，随时找回过去的想法。'}</p>
 <form onSubmit={submit}>
 <label>用户名<input required name="name" autoComplete="username" placeholder="3 至 24 个字符，支持中文" maxLength={24}/></label>
 <label>密码<input required type="password" name="password" autoComplete={register?'new-password':'current-password'} placeholder="至少 10 位" maxLength={128}/></label>
 {register&&<><label>确认密码<input required type="password" name="repeat" autoComplete="new-password" placeholder="再次输入密码"/></label><p>请妥善保存密码，目前不支持找回。新账号与原 ChatGPT 灵感库相互独立。</p></>}
 {error&&<p role="alert">{error}</p>}
 <button disabled={busy} className="save">{busy?'请稍候…':register?'注册并进入':'登录'}</button>
 </form>
 <button className="switch" disabled={busy} onClick={()=>{mode(!register);warn('')}}>{register?'已有账号？返回登录':'没有账号？创建账号'}</button>
 <a href="/?old=1" onClick={async e=>{e.preventDefault();try{const original=await who(true);if(original.scope){sessionStorage.snOld='1';warn('');set(original)}else window.open('/signin-with-chatgpt?return_to=%2F%3Fold%3D1','_top')}catch{warn('暂时无法连接原灵感库')}}}>返回原 ChatGPT 灵感库</a>
 </>}
 </div></div>
}
