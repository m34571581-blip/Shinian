let pending
async function db(){
 if(!pending)pending=new Promise((resolve,reject)=>{
 const req=indexedDB.open('shinian-local-v1',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('ideas',{keyPath:'id'})
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
 }).catch(err=>{pending=null;throw err})
 return pending
}
export async function readAll(){
 const d=await db()
 return new Promise((resolve,reject)=>{
 const req=d.transaction('ideas').objectStore('ideas').getAll()
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
 })
}
export async function commit(items){
 const d=await db()
 return new Promise((resolve,reject)=>{
 const tx=d.transaction('ideas','readwrite'),store=tx.objectStore('ideas')
 let stale=false
 tx.onabort=()=>reject(Error(stale?'记录在其他窗口修改过，请先复制内容，再刷新。':'本机写入失败，请检查空间和浏览器存储权限。'))
 tx.oncomplete=()=>resolve()
 for(const n of items){
 const req=store.get(n.id)
 req.onsuccess=()=>{
 if((req.result?.rev??0)!==n.rev){stale=true;tx.abort();return}
 store.put({...n,rev:n.rev+1})
 }
 }
 })
}
const encode=v=>new TextEncoder().encode(v)
function b64(buf){let s='',u=new Uint8Array(buf);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)}
function unb64(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
async function key(pass,salt){
 let k=await crypto.subtle.importKey('raw',encode(pass),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function seal(records,pass){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(pass,salt),encode(JSON.stringify(records)))
 return JSON.stringify({format:'shinian-local-1',salt:b64(salt),iv:b64(iv),content:b64(encrypted)})
}
export async function unseal(file,pass){
 const x=JSON.parse(await file.text())
 if(x.format!=='shinian-local-1')throw Error()
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(x.iv)},await key(pass,unb64(x.salt)),unb64(x.content))
 return new File([raw],'restore.json')
}

// Read and add under one IndexedDB write lock, including across open tabs.
export async function commitImport(build){
 const d=await db()
 return new Promise((resolve,reject)=>{
 const tx=d.transaction('ideas','readwrite'),store=tx.objectStore('ideas')
 let batch=[],error
 tx.oncomplete=()=>resolve(batch)
 tx.onabort=()=>reject(error||Error('导入失败，本批未写入，请检查可用空间。'))
 const req=store.getAll()
 req.onsuccess=()=>{
 try{
 batch=build(req.result)
 for(const n of batch)store.add({...n,rev:1})
 }catch(e){error=e;tx.abort()}
 }
 })
}
