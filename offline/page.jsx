"use client"
import {useState as state,useEffect,useRef} from 'react'
import {FileText,Layers,Star,Workflow,Search,Plus,Hash,Link2,Ellipsis,LayoutGrid,List,ArrowDownWideNarrow,X,ChevronDown,Sparkles,Menu,Trash2,ArchiveRestore,Database,Check,PenLine,HardDrive,LockKeyhole,RefreshCw,PanelLeft,Clock3,Tags,Shuffle,SendHorizontal,Download,Upload,FolderPlus,Network,Lightbulb,BookOpen,Leaf,BriefcaseBusiness,Feather,Inbox,Settings2} from 'lucide-react'
import {Journey} from './Journey'
import {History} from 'lucide-react'
import {prepareBatch} from './knowledge.mjs'
import {Web,Importer} from './Explorer'
import {useMemo} from 'react'
import {Plane,Art} from './art'
const cats=['思考感悟','阅读笔记','创意点子','生活随记','工作学习','未分类']
const icons=[Feather,BookOpen,Lightbulb,Leaf,BriefcaseBusiness,Inbox]
const colors=['#9064cb','#4282c8','#e49027','#399779','#d36565','#87878a','#347da3','#be673e','#7d62af','#278878','#b4456b','#536abd','#937137','#627b4e','#9b5192']
const rules=[/思考|感悟|人生|时间|成长|焦虑|自我|意义|理解|幸福|思维|选择|本质|习惯|专注|认知|情绪|反思/g,/阅读|读书|书里|读到|读完|作者|摘录|书中|《|笔记|章节|这本书/g,/创意|设计|点子|灵感|开发|做一个|想做|如果能|能不能|产品|工具|app|idea|功能/gi,/生活|周末|咖啡|跑步|旅行|散步|朋友|家人|风景|晚饭|早上|日记|足球|运动|旅游|今天|吃饭|美食|拍照/g,/科研|研究|论文|模型|工作|学习|项目|实验|数据|报告|桥梁|会议|代码|课题|导师|计算|算法|地震|温度|列车|车桥|复习|课程|文献|任务|开会|编程|仿真|科研|车轨桥|轨道|不平顺|文献|神经网络|代理模型|高铁|贝叶斯|PDEM|BNN|MATLAB|python/gi]
function classify(s,extra=[]){const c=extra.find(c=>!cats.includes(c)&&s.includes(c));if(c)return c;let scores=rules.map(r=>s.match(r)?.length||0);return cats[scores.indexOf(Math.max(...scores,1))]||cats[5]}
function titleOf(s){let a=s.trim().replace(/^#+\s*/,'').split(/[\n。！？!?；]/)[0].replace(/^(我突然想到|我在想|今天想到|突然想到|我觉得|我想要|我想|有个想法)[，：, ]*/,'')||s.trim();if(a.length>20)a=a.split(/[，,：]/).find(v=>v.length>=5)||a;return [...a].slice(0,20).join('')+([...a].length>20?'…':'')}
const blank={body:'',cat:'',links:[],tags:[],rev:0}
const day=t=>new Date(t).toLocaleDateString('sv-SE')
const time=t=>new Date(t).toTimeString().slice(0,5)
function dateLabel(t){let d=new Date(t),y=new Date();y.setDate(y.getDate()-1);return day(t)==day(Date.now())?'今天':day(t)==day(y)?'昨天':(d.getFullYear()===y.getFullYear()?'':d.getFullYear()+'年')+(d.getMonth()+1)+'月'+d.getDate()+'日'}
function examples(){return [
['留白也是一种生产力','散步时想到，真正有价值的想法，往往出现在没有刻意安排的时间里。也许应该给每天留一点空白。','时间管理 成长',[2,3]],
['《认知觉醒》读书摘记','真正的学习，是把新知识与已有的经验联系起来。每读完一章，试着用自己的话写下一个改变。','读书 认知',[4]],
['一个让灵感相遇的小工具','每天随机抽取两条过去的笔记，看看它们之间能不能碰撞出新的想法。','产品设计 灵感',[4]],
['周末的慢计划','找一家没去过的咖啡馆，带上纸笔，不带电脑。坐在窗边，好好观察来往的人。','周末 咖啡',[]],
['把研究问题画出来','下次组会前，试着用一张图讲清楚问题、方法和证据之间的关系。','科研 可视化',[]],
['如何更好地提出问题','先写下自己的假设，再去找能推翻它的证据。','思考',[]]
].map(([title,body,tags,l],i)=>{let d=new Date();d.setDate(d.getDate()-Math.floor(i/2));d.setHours(i%2?8:10,i%2?46:24,0);return {...blank,id:'demo'+i,example:true,title,body,tags:tags.split(' '),cat:cats[i%5],links:l.map(j=>'demo'+j),created:+d,star:i===0||i===4}})}
function Logo(){return <svg width="36" height="36" viewBox="0 0 40 40">{Array.from({length:8},(_,i)=><rect key={i} x="16.6" y="1" width="6.8" height="17" rx="3.4" fill="#fb6234" transform={'rotate('+i*45+' 20 20)'}/>)}</svg>}
function download(name,str){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([str],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
import {createRoot} from 'react-dom/client'
import {readAll,commit,commitImport,seal,unseal} from './storage'
function Home(){
const prefix='sn:local:v1:'
const secretFile=useRef(),[restore,choose]=state(null)
const [mod,setMod]=state("Ctrl");useEffect(()=>{if(/Mac|iPhone|iPad/.test(navigator.platform))setMod("⌘")},[])
const [data,D]=state([]),[demo,M]=state([]),[draft,F]=state(blank),[edit,E]=state(null),[page,P]=state('全部灵感'),[search,Q]=state(''),[panel,B]=state(''),[popup,U]=state(''),[msg,T]=state(''),[busy,W]=state(false),[ready,R]=state(false),[list,L]=state(false),[asc,A]=state(false),[side,S]=state(false),[custom,C]=state([]),[root,H]=state(''),[filter,V]=state(''),[fold,J]=state([]),[zoom,Z]=state(1)
const [imports,prepare]=state(null)
 function startImport(n=null,docs=[]){prepare({origin:n,initial:n?[{text:n.body,name:n.title,when:n.created,key:n.id}]:docs});show('拆分')}
 const input=useRef(),q=useRef(),timer=useRef(),file=useRef(),lock=useRef(false)
function toast(t){T(t);clearTimeout(timer.current);timer.current=setTimeout(()=>T(''),3500)}
async function load(first=false){try{const a=await readAll();D(a);R(true);if(first&&!a.length&&!localStorage[prefix+'hideExamples'])M(examples());else if(a.length)M([])}catch{R(false);toast('无法读取本机数据，请允许浏览器使用本地存储。')}}
useEffect(()=>{if(window.matchMedia('(pointer:fine)').matches)input.current?.focus({preventScroll:true});load(true);try{F(JSON.parse(localStorage[prefix+'ideaDraft']||'null')||blank);C(JSON.parse(localStorage[prefix+'extraCats']||'[]'))}catch{};function focus(){if(!lock.current)load()}window.addEventListener('focus',focus);return()=>window.removeEventListener('focus',focus)},[])
useEffect(()=>{function key(e){if(e.isComposing)return;if(e.key==='Escape'){if(busy)return;if(popup)U('');else if(panel)B('');else if(edit)E(null);else if(side)S(false);else Q('')}if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();q.current?.focus()}}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)})
const all=useMemo(()=>[...data,...demo],[data,demo]),live=useMemo(()=>all.filter(n=>!n.trash),[all]),categories=[...new Set([...cats,...custom,...live.map(n=>n.cat)])]
const byId=useMemo(()=>new Map(live.map(n=>[n.id,n])),[live])
 const neighbors=useMemo(()=>{let m=new Map(live.map(n=>[n.id,new Set()]));for(const n of live)for(const id of n.links)if(id!==n.id&&m.has(id)){m.get(id).add(n.id);m.get(n.id).add(id)}return m},[live])
 function related(n){return [...(neighbors.get(n.id)||[])].map(id=>byId.get(id))}
function nav(p){P(p);Q('');S(false);U('');B('');H('');J([]);Z(1);window.scrollTo(0,0)}
function draftSet(v){F(v);try{localStorage[prefix+'ideaDraft']=JSON.stringify(v)}catch{toast('无法在本机暂存草稿')}}
const cur=edit||draft
function patch(obj){edit?E({...cur,...obj}):draftSet({...cur,...obj})}
function open(n){E({...n,links:related(n).map(x=>x.id)});U('');B('');S(false)}
function show(p){V(p==='标签'?cur.tags.join(' '):'');B(p);U('');S(false)}
async function put(n){
 if(n.example){M(prev=>prev.map(x=>x.id===n.id?n:x));return}
 await commit([n])


 D(prev=>[...prev.filter(x=>x.id!==n.id),{...n,rev:n.rev+1}])
}
async function run(fn){if(lock.current)return;lock.current=true;W(true);try{await fn()}catch(e){toast(e.message||'操作失败')}finally{W(false);lock.current=false}}
function save(){if(panel||busy)return;if(!cur.body.trim()){toast('先写下一点想法吧');input.current?.focus();return}
run(async()=>{
let n={...cur,id:cur.id||crypto.randomUUID(),created:cur.created||Date.now(),body:cur.body.trim(),cat:cur.cat||classify(cur.body,categories),title:cur.title?.trim()||titleOf(cur.body),tags:[...new Set([...cur.tags,...Array.from(cur.body.matchAll(/(?:^|\s)#([^\s#，。]+)/gu),m=>m[1])])],links:cur.links.filter(id=>live.some(x=>x.id===id&&(cur.example||!x.example)))}
const changes=live.filter(x=>x.links.includes(n.id)&&!n.links.includes(x.id)).map(x=>({...x,links:x.links.filter(id=>id!==n.id)}))
if(n.example){for(const x of changes)await put(x);await put(n)}else{await commit([...changes,n]);await load()}
if(!edit){draftSet(blank);M([]);nav('全部灵感')}E(null);toast(n.example?'示例已更新，仅本次预览有效':'已保存到「'+n.cat+'」')
})}
function toggle(n,k){U('');run(async()=>{await put({...n,[k]:!n[k]});if(k==='trash'){E(null);toast(n.trash?'已恢复':'已移入回收站')}})}
function addCat(){let name=prompt('新分类名称')?.trim();if(!name||categories.includes(name)||['全部灵感','我的收藏','思考轨迹','思维导图','知识网络','回收站'].includes(name))return;if(name.length>14)return toast('分类名称限 14 个字');let next=[...custom,name];C(next);localStorage[prefix+'extraCats']=JSON.stringify(next);if(panel==='分类'){patch({cat:name});B('')}else nav(name)}
let shown=all.filter(n=>(page==='回收站'?n.trash:!n.trash)&&(page==='我的收藏'?n.star:categories.includes(page)?page===n.cat:true)&&[n.body,n.title,n.cat,n.source||'',n.audit?.at||'',n.audit?.author||'',...n.tags,...n.tags.map(t=>'#'+t)].join(' ').toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>(asc?1:-1)*(a.created-b.created))
function badge(c){let i=cats.indexOf(c),Icon=icons[i]||Tags;return <span className="badge" style={{color:colors[i]||'#826452',background:(colors[i]||'#826452')+'14'}}><Icon size={15}/>{c}</span>}
function item(name,Icon,count){return <button key={name} className={'nav '+(page===name?'on':'')} onClick={()=>nav(name)}>{Icon}<span>{name}</span><small>{count}</small></button>}
async function importFiles(files){
 const docs=await Promise.all(files.map(async f=>({name:f.name,text:await f.text(),key:crypto.randomUUID(),when:f.lastModified})))
 startImport(null,docs)
}
function confirmImport(rows,aliases){return run(async()=>{
 const build=data=>{
 const batch=prepareBatch(data,rows,aliases)
 const incoming=batch.map(r=>({...blank,id:r.id,trace:r.trace,title:r.title.trim()||titleOf(r.body),body:r.body,created:Number.isFinite(new Date(+r.created).getTime())?+r.created:Date.now(),cat:r.cat||classify(r.body,categories),links:r.links,star:!!r.star,tags:Array.isArray(r.tags)?r.tags.map(String):[],source:typeof r.source==='string'?r.source:'',group:typeof r.group==='string'?r.group:'',turn:Number(r.turn)||0,idea:r.idea?.count?{index:Number(r.idea.index),count:Number(r.idea.count),round:Number(r.idea.round),context:String(r.idea.context||''),match:!!r.idea.match,semantic:!!r.idea.semantic,reason:String(r.idea.reason||''),evidence:String(r.idea.evidence||'')}:undefined,audit:r.audit&&typeof r.audit.id==='string'?{id:r.audit.id,at:String(r.audit.at),mode:String(r.audit.mode),author:String(r.audit.author),role:String(r.audit.role),first:String(r.audit.first),last:String(r.audit.last),count:Number(r.audit.count)||1}:undefined}))
 return incoming
 }
 const incoming=await commitImport(build)
 if(!incoming.length)return toast('这些记录已经在库中')
 await load()
 M([]);nav('知识网络');prepare(null);toast('已将 '+incoming.length+' 条灵感加入知识网络')
})}
const journey=page==='思考轨迹'
function record(base,kind,topic,body,done){return run(async()=>{
 if(!byId.has(base.id)||base.example)throw Error('原记录不可用')
 const n={...blank,id:crypto.randomUUID(),body,title:kind+' · '+titleOf(body),cat:base.cat,tags:[...new Set([kind,...base.tags.slice(0,3)])],links:[base.id],created:Date.now(),star:false,trace:{kind,topic,base:base.id}}
 await put(n);done();toast('已保存复盘并关联原笔记')
})}
const graph=page==='知识网络'
const map=page==='思维导图',trash=page==='回收站'
function random(){if(live.length)open(live[Math.floor(Math.random()*live.length)]);else toast('还没有灵感')}
function tools(){return <div className="tools"><button onClick={()=>show('分类')}><Sparkles size={17}/>{cur.cat||'自动分类'}<ChevronDown size={14}/></button><i/><button title="添加标签" aria-label="添加标签" onClick={()=>show('标签')}><Hash/>{cur.tags.length||''}</button><button title="关联灵感" aria-label="关联灵感" onClick={()=>show('关联灵感')}><Link2/>{cur.links.length||''}</button><div className="grow"/><button className="save" disabled={busy} onClick={save}>{edit?'保存修改':'记录灵感'}<span>{mod} ↵</span></button></div>}
function shortcut(e){if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.nativeEvent.isComposing)save()}
return <div onClick={()=>U('')}>
{side&&<div className="veil" onClick={()=>S(false)}/>}
<aside inert={!!edit||!!panel} className={side?'shown':''}><div className="brand"><Logo/>拾念<button title="收起侧栏" onClick={()=>S(false)} className="mobile"><X/></button></div>
{item('全部灵感',<Layers/>,live.length)}{item('我的收藏',<Star/>,live.filter(n=>n.star).length)}{item('思考轨迹',<History/>)}{item('知识网络',<Network/>)}{item('思维导图',<Workflow/>)}<button className="nav" onClick={()=>startImport()}><Upload/>拆分与导入</button>
<div className="sep"/><div className="cap">灵感分类<button title="新建分类" onClick={addCat}><Plus size={17}/></button></div>
{categories.map((c,i)=>item(c,<b style={{background:colors[i]||'#b99878'}}/>,live.filter(n=>n.cat===c).length))}
<div className="grow"/><div className="sep"/><button className="nav" onClick={()=>show('数据管理')}><Database/>数据管理</button>{item('回收站',<Trash2/>,data.filter(x=>x.trash).length||'')}

<button className="sync" onClick={()=>ready?show('数据管理'):load(true)}>{ready?<HardDrive/>:<RefreshCw/>}{ready?'仅保存在本机':'重试本机存储'}</button>
</aside>
<main inert={!!edit||!!panel}><section><header><button className="mobile" onClick={()=>S(true)}><Menu/></button><h1>{page}</h1><span className="count">{shown.length}</span><div className="grow"/><label className="search"><Search size={18}/><input ref={q} placeholder={journey?'搜索个人记录…':'搜索灵感...'} value={search} onChange={e=>{Q(e.target.value);H('')}}/>{search?<button onClick={()=>Q('')}><X size={16}/></button>:<kbd>{mod} K</kbd>}</label></header>
{!ready&&<div className="notice">请确认本机存储可用。若提示持续显示，请在普通浏览器窗口中打开，并允许存储数据。</div>}{!journey&&!graph&&!map&&!trash&&<div className="composer">{!draft.body&&<Plane/>}<textarea readOnly={busy} ref={input} placeholder="此刻，有什么想法？" value={draft.body} onKeyDown={shortcut} onChange={e=>draftSet({...draft,body:e.target.value})}/>{tools()}</div>}
{demo.length>0&&<div className="demo">正在浏览示例，首次记录后自动隐藏<button onClick={()=>{M([]);localStorage[prefix+'hideExamples']='1'}}>隐藏示例</button></div>}
{journey?<Journey {...{live,open,search,root,H,record,busy,download}} clearSearch={()=>Q('')}/>:graph?<Web clearSearch={()=>Q('')} {...{live,shown,open,categories,colors,search,root,H}}/>:map?<Mind {...{shown,live,root,H,open,related,fold,J,zoom,Z}}/>:<>
<div className="bar"><strong>{search?'搜索结果':trash?'已删除':'灵感记录'}</strong><div className="grow"/><button title="随机回顾" onClick={random}><Shuffle size={17}/>随机回顾</button><i/><button title="切换时间排序" onClick={()=>A(!asc)}><ArrowDownWideNarrow size={17}/>{asc?'最早优先':'最新优先'}</button><div className="views"><button className={!list?'active':''} onClick={()=>L(false)} title="卡片视图"><LayoutGrid size={16}/></button><button className={list?'active':''} title="列表视图" onClick={()=>L(true)}><List size={18}/></button></div></div>
<div className={list?'cards list':'cards'}>{shown.map((n,index)=><article key={n.id} tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'&&e.target===e.currentTarget&&!trash)open(n)}} onClick={()=>!trash&&open(n)}>
<div className="row">{badge(n.cat)}<small>{dateLabel(n.created)} {time(n.created)}</small><div className="grow"/>{trash?<button onClick={()=>toggle(n,'trash')}><ArchiveRestore/>恢复</button>:<><button title={n.star?'取消收藏':'收藏'} onClick={e=>{e.stopPropagation();toggle(n,'star')}}><Star size={18} color={n.star?'#efa62c':undefined} fill={n.star?'#ffbf46':'none'}/></button><button title="更多操作" onClick={e=>{e.stopPropagation();U(popup===n.id?'':n.id)}}><Ellipsis/></button></>}
{popup===n.id&&<div className="pop" onClick={e=>e.stopPropagation()}><button onClick={()=>open(n)}><PenLine/>编辑与重命名</button>{!n.example&&<button onClick={()=>startImport(n)}><FileText/>重新拆分</button>}<button onClick={()=>{nav('思考轨迹');H(n.id)}}><History/>追溯相关想法</button><button onClick={()=>{nav('知识网络');H(n.id)}}><Network/>在网络中定位</button><button onClick={()=>{nav('思维导图');H(n.id)}}><Network/>查看关联图</button><button onClick={()=>toggle(n,'trash')}><Trash2/>移入回收站</button></div>}</div>
{!list&&<Art i={n.example?Number(n.id.slice(-1)):Math.max(0,categories.indexOf(n.cat))}/>}<h2>{n.title}</h2><p>{n.body}</p>
<div className="foot">{n.tags.slice(0,3).map(t=><button key={t} onClick={e=>{e.stopPropagation();Q('#'+t)}}>#{t}</button>)}{related(n).length>0&&<button title="查看关联图" onClick={e=>{e.stopPropagation();nav('思维导图');H(n.id)}}><Link2 size={15}/>{related(n).length}</button>}</div>
</article>)}</div></>}
{!journey&&!graph&&!shown.length&&<div className="empty"><Inbox size={35}/>{search?'没有匹配的灵感':trash?'回收站为空':'这里还没有灵感'}{!search&&!trash&&<button onClick={()=>{nav('全部灵感');setTimeout(()=>input.current?.focus(),50)}}>写下第一条灵感</button>}</div>}
</section></main>
{edit&&<div className="overlay"><div className="modal"><div className="row"><small>{day(edit.created)}　{time(edit.created)}</small><div className="grow"/><button onClick={()=>E(null)}><X/></button></div>
{edit.trace&&<div style={{color:'#285e53',fontSize:14}}>{edit.trace.kind} · {byId.get(edit.trace.base)?.title||'原记录不可用'}</div>}
{edit.source&&<small className="source">{edit.source} · 第 {edit.turn} 条{edit.audit?' · 原消息 '+edit.audit.first+'–'+edit.audit.last:''}</small>}<input className="title"  aria-label="灵感标题" value={edit.title} placeholder="留空自动命名" onChange={e=>patch({title:e.target.value})}/>
{edit.idea&&<div style={{fontSize:13,color:'#96522f',padding:'6px 0'}}>原对话第 {edit.idea.round||1} 轮 · 灵感 {edit.idea.index} / {edit.idea.count}
 {edit.idea.semantic&&<div style={{marginTop:6}}>主题线索 · {edit.idea.reason}</div>}
 {edit.idea.context&&<details><summary style={{cursor:'pointer'}}>同轮背景与总结</summary><div style={{whiteSpace:'pre-wrap',maxHeight:170,overflow:'auto',lineHeight:1.65}}>{edit.idea.context}</div></details>}</div>}
<textarea value={edit.body} onChange={e=>patch({body:e.target.value})} onKeyDown={shortcut}/>
<div className="chips">{edit.tags.map(t=><button key={t} onClick={()=>show('标签')}>#{t}</button>)}</div>
{edit.links.length>0&&<div className="chips">{live.filter(x=>edit.links.includes(x.id)).map(x=><button key={x.id} onClick={()=>{let orig=live.find(y=>y.id===edit.id);if(orig&&(edit.title!==orig.title||edit.body!==orig.body||edit.cat!==orig.cat||JSON.stringify(edit.tags)!==JSON.stringify(orig.tags)||JSON.stringify(edit.links)!==JSON.stringify(related(orig).map(a=>a.id))))return toast('请先保存修改');open(x)}}><Link2 size={15}/>{x.title}</button>)}</div>}{tools()}</div></div>}
{panel==='拆分'&&imports&&<Importer {...imports} data={data} categories={categories} classify={classify} titleOf={titleOf} onSave={confirmImport} online={false} close={()=>{B('');prepare(null)}} busy={busy}/>}
 {panel&&panel!=='拆分'&&<div className="overlay"  onMouseDown={e=>{if(e.target===e.currentTarget)B('')}}><div className="modal mini"><div className="row"><h2>{panel}</h2><div className="grow"/><button onClick={()=>B('')}><X/></button></div>
{panel==='分类'&&<>{['',...categories].map(c=><button className="option" key={c} onClick={()=>{patch({cat:c});B('')}}>{c?badge(c):'自动分类'}{cur.cat===c&&<Check/>}</button>)}<button className="option" onClick={addCat}><Plus/>新建分类</button></>}
{panel==='标签'&&<form onSubmit={e=>{e.preventDefault();patch({tags:[...new Set(filter.split(/[\s,#，]+/).filter(Boolean))]});B('')}}><input className="field" autoFocus placeholder="多个标签用空格分开" defaultValue={cur.tags.join(' ')} onChange={e=>V(e.target.value)}/><button className="save">完成</button></form>}
{panel==='关联灵感'&&<><input className="field" placeholder="搜索要关联的灵感" value={filter} onChange={e=>V(e.target.value)}/>{!live.some(n=>n.id!==cur.id&&(!n.example||cur.example))&&<p>先保存两条自己的灵感，就可以把它们关联起来。</p>}{live.filter(n=>n.id!==cur.id&&(!n.example||cur.example)&&(n.title+n.body).includes(filter)).sort((a,b)=>Number(b.cat===(cur.cat||classify(cur.body)))-Number(a.cat===(cur.cat||classify(cur.body)))).map(n=><button className="option" key={n.id} onClick={()=>patch({links:cur.links.includes(n.id)?cur.links.filter(i=>i!==n.id):[...cur.links,n.id]})}>{n.title}{cur.links.includes(n.id)?<Check color="#fa6536"/>:<Plus/>}</button>)}<button className="save" onClick={()=>B('')}>完成</button></>}
{panel==='数据管理'&&<><p><b>仅在本机保存</b><br/>数据留在当前浏览器，不随网页文件移动。清除浏览数据、使用无痕窗口、更换路径或浏览器，可能无法找回记录。请定期备份。<br/>对话按轮次拆分，普通笔记可按标题、段落或列表导入。支持 TXT、Markdown、JSON 与 JSONL。</p><button className="option" disabled={busy} onClick={()=>startImport()}><Upload/>拆分与导入</button>
<input type="file" hidden accept=".shinian" ref={secretFile} onChange={e=>{let f=e.target.files[0];if(f){choose(f);show('恢复加密备份')}e.target.value=''}}/>
<button className="option" disabled={busy||!data.some(x=>!x.trash)} onClick={()=>show('加密备份')}><LockKeyhole/>导出加密备份 · 本地文件</button>
<button className="option" disabled={busy} onClick={()=>secretFile.current.click()}><ArchiveRestore/>恢复加密备份</button>
<button className="option" disabled={!data.length} onClick={()=>download('拾念-'+day(Date.now())+'.json',JSON.stringify(data.filter(x=>!x.trash),null,2))}><Download/>导出明文备份 · JSON</button>
<button className="option" disabled={!data.length} onClick={()=>download('拾念.md',data.filter(n=>!n.trash).map(n=>'## '+n.title+'\n\n'+day(n.created)+' '+time(n.created)+' · '+n.cat+' '+n.tags.map(t=>'#'+t).join(' ')+'\n\n'+n.body+'\n\n'+related(n).map(x=>'[[#'+x.title+']]').join(' ')).join('\n\n---\n\n'))}><Download/>导出为 Markdown</button><p>本地笔记和草稿没有加密，请使用自己的设备。加密备份只保护导出的文件。所有导出均仅包含已保存且未删除的灵感，不含示例和草稿。</p>{!data.length&&<button className="option" onClick={()=>{M(examples());nav('全部灵感')}}>查看示例</button>}</>}
{(panel==='加密备份'||panel==='恢复加密备份')&&<form autoComplete="off" onSubmit={async e=>{
e.preventDefault();if(busy)return
const f=new FormData(e.currentTarget),pass=f.get('pass')
if(panel==='加密备份'){
if(pass.length<10||pass!==f.get('check'))return toast('请输入至少 10 位且两次相同的密码')
run(async()=>{let rows=(await readAll()).filter(n=>!n.trash);download('拾念-'+day(Date.now())+'.shinian',await seal(rows,pass));show('数据管理')})
}else{
W(true);let restored
try{restored=await unseal(restore,pass)}catch{toast('密码不正确或文件已损坏')}finally{W(false)}
if(restored)await importFiles([restored])
}
}}><p>{panel==='加密备份'?'请单独保管备份密码。日常打开拾念无需密码，恢复这个备份时才会用到，遗忘后无法找回。':'恢复后会合并到当前浏览器，跳过重复记录。'}</p>
<input autoFocus required className="field" name="pass" type="password" placeholder="备份密码" autoComplete="new-password"/>
{panel==='加密备份'&&<input required className="field" name="check" type="password" placeholder="重复密码，至少 10 位" autoComplete="new-password"/>}
<button className="save" disabled={busy}>{busy?'处理中…':panel==='加密备份'?'下载加密文件':'解密并导入'}</button></form>}
</div></div>}
{msg&&<div role="status" className="toast">{msg}</div>}</div>}
function Mind({shown,live,root,H,open,related,fold,J,zoom,Z}){
const center=live.find(x=>x.id===root)
const groups=center?related(center).map(n=>[n,related(n).filter(x=>x.id!==root)]):[...new Set(shown.map(x=>x.cat))].map(c=>[c,shown.filter(x=>x.cat===c)])
let y=28
const items=groups.map(([k,children])=>{const key=k.id||k,rows=fold.includes(key)?[]:children,start=y;y+=Math.max(1,rows.length)*64+16;return {k,key,rows,start,cy:(start+y-16)/2,count:children.length}})
function line(x,y,u,v,key){return <path key={key} d={'M'+x+' '+y+' C'+(x+45)+' '+y+' '+(u-45)+' '+v+' '+u+' '+v} fill="none" stroke="#cfc5b9" strokeWidth="1.6"/>}
function node(x,y,w,label,fn,cls=''){return <button className={'node '+cls} title={label} style={{left:x,top:y-21,width:w}} onClick={fn}>{label}</button>}
return <><div className="bar"><button onClick={()=>{H('');J([])}}>全部主题</button>{center&&<button onClick={()=>open(center)}>编辑中心灵感</button>}<div className="grow"/><button onClick={()=>Z(Math.max(.4,zoom-.1))}>−</button><button onClick={()=>Z(1)}>{Math.round(zoom*100)}%</button><button onClick={()=>Z(Math.min(2,zoom+.1))}>＋</button></div>
{shown.length>0&&<div className="map"><div style={{position:'relative',width:800,height:y+24,zoom}}><svg width="800" height={y+24}>{items.map(({cy,key,rows,start})=><g key={key}>{line(188,y/2,260,cy)}{rows.map((r,i)=>line(456,cy,524,start+32+i*64,r.id))}</g>)}</svg>
{node(20,y/2,168,center?center.title:'我的灵感',()=>center?open(center):J(fold.length?[]:items.map(x=>x.key)),'central')}
{!items.length&&<span style={{position:'absolute',left:220,top:4}}>还没有关联，点击中心灵感添加。</span>}
{items.map(({k,key,rows,start,cy,count})=><div key={key}>{node(260,cy,196,k.title||k+' · '+count,()=>center?H(key):J(fold.includes(key)?fold.filter(i=>i!==key):[...fold,key]),'branch')}{rows.map((r,i)=><div key={r.id}>{node(524,start+32+i*64,252,r.title,()=>H(r.id))}</div>)}</div>)}</div></div>}<p>点击分类可收起分支，点击灵感可查看它的双向关联。关联图展示两层关系。</p></>}

createRoot(document.getElementById('root')).render(<Home/>)