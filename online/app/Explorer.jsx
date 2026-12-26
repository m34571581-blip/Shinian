import {useMemo,useState,useRef,useEffect} from 'react'
import {Plus,Minus,Scan,ArrowUpRight,Upload,Check,FileText,X,Network,SlidersHorizontal} from 'lucide-react'
import {edges,parseSource,uniqueImports} from './knowledge.mjs'

export function Importer({data,origin,categories,classify,titleOf,onSave,close,busy,online,initial}){
 const [docs,setDocs]=useState(initial),[mode,modeSet]=useState('auto'),[raw,rawSet]=useState(''),[skip,exclude]=useState(new Set()),[patch,change]=useState({}),[limit,more]=useState(40),[pending,wait]=useState(false),[error,warn]=useState('')
 const pick=useRef()
 const result=useMemo(()=>{
 const errors=[],items=[]
 let rounds=0,pieces=0,total=0,questions=0,without=0
 for(const src of docs){
 try{
 const out=parseSource(src,mode)
 if(!out.length)errors.push(src.name+' 未找到可用的文本')
 for(const n of out){
 if(n.idea){pieces++;if(n.idea.index===1)rounds++}
 if(n.audit&&(!n.idea||n.idea.index===1)){total+=n.audit.count;questions+=Number(n.audit.role==='user');without+=Number(n.audit.role==='user'&&n.audit.count===1&&n.audit.mode==='turn')}
 const prompt=n.prompt||n.body
 const cat=typeof n.cat==='string'&&n.cat||classify(prompt,categories)
 items.push({...n,title:typeof n.title==='string'&&n.title||titleOf(prompt),cat:cat==='未分类'?classify(n.body,categories):cat})
 }
 }catch(e){errors.push(src.name+' · '+e.message)}
 }
 return {...uniqueImports(data,items),errors,rounds,pieces,total,questions,without}
 },[docs,mode,data])
 const {rows,errors,duplicates,aliases,rounds,pieces,total,questions,without}=result
 const dup=duplicates.length
 function reset(){exclude(new Set());change({});more(40);warn('')}
 async function files(list){
 if(!list.length)return
 wait(true)
 try{
 const pack=await Promise.all(list.map(async f=>({name:f.name,text:await f.text(),when:f.lastModified||Date.now(),key:crypto.randomUUID()})))
 reset();setDocs(pack)
 }catch{warn('文件读取失败，请另存为 UTF-8 文本。')}finally{wait(false)}
 }
 const count=rows.filter((_,i)=>!skip.has(i)).length
 return <div className="overlay"><div className="modal imp" role="dialog" aria-label="拆分与导入">
 <div className="row"><h2>{origin?'重新拆分这条灵感':'拆分与导入'}</h2><div className="grow"/><button disabled={busy} onClick={close} aria-label="关闭"><X/></button></div>
 <p>{origin?'拆出的记录会注明来源。原记录保留，确认无误后可自行移入回收站。':online?'文件在浏览器中解析，确认后才将选中内容保存到当前在线账号。':'文件只在本机处理。支持 Markdown、TXT、JSON 和 JSONL。'}</p>
 {!origin&&<><input type="file" multiple hidden ref={pick} accept=".md,.markdown,.txt,.json,.jsonl" onChange={e=>{files([...e.target.files]);e.target.value=''}}/>
 <div className="drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();files([...e.dataTransfer.files])}}><button onClick={()=>pick.current.click()}><Upload/> {docs.length?'更换文件':'选择或拖入文件'}</button><span>或</span><button onClick={()=>{setDocs([]);reset()}}>粘贴对话</button></div>
 {!docs.length&&<><textarea className="paste" value={raw} placeholder={'将对话粘贴在这里，例如\n我：如何把想法串起来？\nAI：可以从共同主题开始。'} onChange={e=>rawSet(e.target.value)}/><button className="save" disabled={!raw.trim()} onClick={()=>{reset();setDocs([{text:raw,name:'粘贴的对话',when:Date.now(),key:crypto.randomUUID()}])}}>预览拆分</button></>}</>}
 {pending&&<p>正在读取…</p>}
 {!!docs.length&&<>
 <div className="source">{docs.map(x=>x.name).join('、')}</div>
 <div className="modes">{[['auto','自动识别'],['idea','按灵感拆分'],['turn','每轮问答'],['message','逐条消息'],['question','只留提问'],['heading','按标题'],['rule','分隔线'],['paragraph','空行'],['bullet','列表项'],['file','整篇']].filter(([k])=>k!=='message'||docs.some(x=>/^<!--\s*BEGIN\s+\d+/mi.test(x.text))).filter(([k])=>!docs.every(x=>/\.jsonl?$/i.test(x.name))||['auto','idea','turn','file','question'].includes(k)).map(([k,label])=><button key={k} className={mode===k?'chosen':''} onClick={()=>{reset();modeSet(k)}}>{label}</button>)}</div>
 {total>0&&<p style={{background:'#fff3e9',padding:'9px 12px',borderRadius:10}}>已识别 {total} 条消息 · {questions} 条提问 · {total-questions} 条回复{without>0?' · '+without+' 条未跟随回复':''}。保留原始日期与编号。</p>}
 {rounds>0?<div style={{background:'#fff3e9',color:'#8f401e',padding:'12px 14px',borderRadius:12,fontSize:14,lineHeight:1.7}}>
 <b>{rounds} 轮多主题对话 · 拆出 {pieces} 条灵感</b><br/>展开核对每条问答。总览与总结随各条保存，切换「每轮问答」可保留完整对话。{origin?'原笔记会保留。':''}
 </div>:<p>{mode==='idea'?'未找到可独立配对的多个主题。可以用 Q1、Q2 加冒号标记各段，或按原文导入。':rows.some(n=>n.backup)?'备份默认保留原有边界。选择「按灵感拆分」可重新识别多主题问答。':mode==='auto'?'自动识别问答与同一轮中的多个主题。可切换「按灵感拆分」尝试拆开并列问题。':mode==='turn'?'每轮提问与回答作为一条保存。':'请展开核对内容。修改拆分方式会重置选择和标题。'}</p>}
 {errors.map((e,i)=><p className="alert" key={i}>{e}</p>)}
 {rows.length<=1&&!dup&&<p className="alert">没有找到多个片段。请检查角色标记，或改用标题、空行等方式。</p>}
 {!!(rows.length+dup)&&<div style={{padding:'12px 14px',borderRadius:12,background:'#eef6f1',color:'#305d50',fontSize:14,lineHeight:1.75}}>
 <strong>{rows.length?'可新增 '+rows.length+' 条':'全部重复，无需导入'} · 已跳过 {dup} 条</strong>
 <div>按完整正文去重，保留已有笔记。标题相同、正文不同的灵感会分别保存。</div>
 {!!dup&&<details><summary style={{cursor:'pointer'}}>{['库中已有','本批重复','回收站已有'].map(k=>k+' '+duplicates.filter(d=>d.reason===k).length).join(' · ')}　查看明细</summary>
 <div style={{maxHeight:144,overflow:'auto'}}>{duplicates.map((d,i)=><div key={i} style={{overflowWrap:'anywhere'}}>{d.reason} · {String(d.title).slice(0,65)}</div>)}</div></details>}
 </div>}
 {!!rows.length&&<div className="row"><strong>待导入</strong><div className="grow"/><button onClick={()=>exclude(new Set(skip.size?[]:rows.map((_,i)=>i)))}>{skip.size?'全选':'取消全选'}</button></div>}
 <div className="previews">{rows.slice(0,limit).map((n,i)=><div key={i} className={'preview '+(skip.has(i)?'skipped':'')}>
 {n.idea&&<small style={{display:'block',color:'#ac5026',marginBottom:7}}>第 {Number(n.idea.round)||1} 轮　·　灵感 {Number(n.idea.index)} / {Number(n.idea.count)}　{n.idea.match?'':'请核对共同提问'}</small>}
 <div className="row"><input type="checkbox" aria-label={'选择第'+(i+1)+'条'} checked={!skip.has(i)} onChange={()=>{const s=new Set(skip);s.has(i)?s.delete(i):s.add(i);exclude(s)}}/>
 <input className="pt" aria-label={'标题 '+(i+1)} value={patch[i]?.title??n.title} onChange={e=>change({...patch,[i]:{...patch[i],title:e.target.value}})}/>
 <select aria-label={'分类 '+(i+1)} value={patch[i]?.cat??n.cat} onChange={e=>change({...patch,[i]:{...patch[i],cat:e.target.value}})}>{[...new Set([...categories,...rows.map(x=>x.cat)])].map(c=><option key={c}>{c}</option>)}</select></div>
 <details><summary>{n.audit?n.audit.at.slice(0,10)+' · '+n.audit.author+' · '+n.audit.first+'–'+n.audit.last+' · ':n.turn&&'第 '+n.turn+' 条 · '}{n.body.length} 字 · {n.source||'备份'}</summary><div>{n.body}</div></details>
 {n.idea?.context&&<details><summary>查看同轮背景与总结</summary><div>{String(n.idea.context)}</div></details>}</div>)}
 {limit<rows.length&&<button onClick={()=>more(limit+60)}>继续查看余下 {rows.length-limit} 条</button>}</div>
 <div className="row bottom"><small>已选 {count} 条</small><div className="grow"/><button onClick={close} disabled={busy}>取消</button><button className="save" disabled={!count||busy||pending} onClick={()=>onSave(rows.flatMap((n,i)=>skip.has(i)?[]:[{...n,...patch[i]}]),aliases)}>{busy?'保存中…':'仅导入 '+count+' 条新灵感'}</button></div></>}
 {error&&<p className="alert">{error}</p>}
 </div></div>
}

const trim=(s,k)=>[...s].length>k?[...s].slice(0,k).join('')+'…':s
function layout(notes,links){
 const cats=[...new Set(notes.map(n=>n.cat))],hubs=[],nodes=[]
 const groups=new Map(cats.map(c=>[c,[]]))
 notes.forEach(n=>groups.get(n.cat).push(n))
 const size=Math.max(...[...groups.values()].map(g=>g.length),1)
 const radius=Math.max(96,Math.sqrt(size)*42)
 const spread=cats.length===1?0:Math.max(170,(radius+34)/Math.sin(Math.PI/cats.length))
 cats.forEach((cat,i)=>{
 const a=i*2*Math.PI/cats.length-(cats.length===2?0:Math.PI/2)
 const hub={id:'category:'+cat,x:spread*Math.cos(a),y:spread*Math.sin(a),cat,hub:true}
 hubs.push(hub)
 groups.get(cat).forEach((note,j)=>{
 const t=j*2.39996+i*.84+.47,dist=72+Math.sqrt(j)*35
 nodes.push({id:note.id,note,x:hub.x+dist*Math.cos(t),y:hub.y+dist*Math.sin(t),hubRef:hub,cat})
 })
 })
 const lookup=new Map(nodes.map(n=>[n.id,n]))
 if(nodes.length<480){
 for(let k=0;k<38;k++){
 for(const e of links){
 const a=lookup.get(e.a),b=lookup.get(e.b)
 if(!a||!b)continue
 const dx=(b.x-a.x)*.009,dy=(b.y-a.y)*.009
 a.x+=dx;a.y+=dy;b.x-=dx;b.y-=dy
 }
 const points=[...hubs,...nodes]
 for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
 const a=points[i],b=points[j],dx=a.x-b.x,dy=a.y-b.y
 if(Math.abs(dx)>124||Math.abs(dy)>75)continue
 const d=Math.sqrt(dx*dx+dy*dy*2.8)||1
 const f=Math.max(0,(a.hub||b.hub?115:102)-d)*.35/d
 if(!a.hub){a.x+=dx*f;a.y+=dy*f}
 if(!b.hub){b.x-=dx*f;b.y-=dy*f}
 }
 }
 }
 return {hubs,nodes,lookup}
}
export function Web({live,shown,open,categories,colors,search,root,H,clearSearch}){
 const [cat,C]=useState(''),[auto,A]=useState(true),[local,L]=useState(false),[view,V]=useState({x:0,y:0,z:1}),[offsets,O]=useState({}),[hover,U]=useState(''),[width,W]=useState(800)
 const wrap=useRef(),drag=useRef()
 useEffect(()=>{const ob=new ResizeObserver(([e])=>W(e.contentRect.width||800));ob.observe(wrap.current);return()=>ob.disconnect()},[])
 const network=useMemo(()=>edges(live),[live])
 const focus=live.find(n=>n.id===root)
 const active=network.filter(e=>auto||e.kind==='manual')
 const neighbors=active.filter(e=>e.a===root||e.b===root).map(e=>({id:e.a===root?e.b:e.a,why:e.why}))
 const visible=shown.filter(n=>(!cat||n.cat===cat)&&(!local||!focus||n.id===root||neighbors.some(x=>x.id===n.id)))
 const allowed=new Set(visible.map(n=>n.id))
 const links=active.filter(e=>allowed.has(e.a)&&allowed.has(e.b))
 const model=useMemo(()=>layout(visible,links),[live,search,cat,auto,local,local?root:''])
 const h=width<570?440:540
 const points=[...model.hubs,...model.nodes]
 const span=points.reduce((s,n)=>[Math.min(s[0],n.x),Math.max(s[1],n.x),Math.min(s[2],n.y),Math.max(s[3],n.y)],[0,0,0,0])
 const fit=Math.min(1.35,width/(span[1]-span[0]+148),h/(span[3]-span[2]+110))
 const scale=fit*view.z,px=width/2+view.x-(span[0]+span[1])/2*scale,py=h/2+view.y-(span[2]+span[3])/2*scale
 function reset(){V({x:0,y:0,z:1});O({})}
 useEffect(()=>{reset()},[cat,search,local,auto])
 function zoom(f){V(v=>({...v,z:Math.max(.4,Math.min(16,v.z*f))}))}
 useEffect(()=>{const el=wrap.current;function wheel(e){e.preventDefault();zoom(e.deltaY<0?1.14:1/1.14)}el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel)},[])
 const color=c=>colors[categories.indexOf(c)%colors.length]||'#ab7964'
 const pos=n=>offsets[n.id]||n
 const picked=hover||root,lit=new Set([picked])
 for(const e of links){if(e.a===picked)lit.add(e.b);if(e.b===picked)lit.add(e.a)}
 function start(e,n){e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,n,p:n?pos(n):view}}
 function move(e){const d=drag.current;if(!d)return;let x=e.clientX-d.x,y=e.clientY-d.y;if(!d.moved&&Math.hypot(x,y)<4)return;d.moved=true
 if(d.n)O(old=>({...old,[d.n.id]:{x:d.p.x+x/scale,y:d.p.y+y/scale}}))
 else V({...d.p,x:d.p.x+x,y:d.p.y+y})
 }
 function end(){U('');const d=drag.current;drag.current=null;if(!d||d.moved)return
 if(d.n?.hub){C(cat===d.n.cat?'':d.n.cat);H('');L(false)}
 else{H(d.n?.id||'');if(!d.n)L(false);if(local)reset()}}
 const allById=new Map(live.map(x=>[x.id,x]))
 return <div className="web">
 <div className="modes"><button className={!cat?'chosen':''} onClick={()=>{C('');H('');L(false)}}>全部</button>{categories.filter(c=>live.some(n=>n.cat===c)).map(c=><button key={c} className={cat===c?'chosen':''} onClick={()=>{C(cat===c?'':c);H('');L(false)}}><b style={{background:color(c)}}/>{c}</button>)}</div>
 {search&&visible.length>0&&<div className="chips">{visible.slice(0,8).map(n=><button key={n.id} onClick={()=>{H(n.id);reset()}}>{trim(n.title,18)}</button>)}</div>}
 <div className="sky" ref={wrap}>
 <div className="meta">{visible.length} 个灵感 · {model.hubs.length} 个分类 · {links.length} 条关联</div>
 <svg width="100%" height={h} style={{touchAction:'none',display:'block'}} onPointerDown={e=>start(e)} onPointerMove={move} onPointerUp={end} onPointerCancel={()=>drag.current=null}>
 <g transform={'translate('+px+' '+py+') scale('+scale+')'}>
 {model.nodes.map(n=><line key={n.id} x1={pos(n).x} y1={pos(n).y} x2={pos(n.hubRef).x} y2={pos(n.hubRef).y} stroke={color(n.cat)} strokeWidth={1.3/scale} opacity={picked&&!lit.has(n.id)?.12:.38}/>)}
 {links.map((e,i)=>{const a=pos(model.lookup.get(e.a)),b=pos(model.lookup.get(e.b)),hot=e.a===picked||e.b===picked;return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} opacity={picked&&!hot?.09:.8} stroke={hot?'#ed602f':e.kind==='manual'?'#524943':e.kind==='thread'?'#38957e':'#e3984c'} strokeWidth={(hot?2.4:1.5)/scale} strokeDasharray={e.kind==='manual'?undefined:5/scale+' '+4/scale}><title>{e.why}</title></line>})}
 {points.map(n=>{
 const p=pos(n),on=n.id===picked,show=n.hub||on||lit.has(n.id)||scale>.82||visible.length<16
 const r=n.hub?14:on?11:n.note.star?10:8
 const label=n.hub?n.cat:n.note.title
 const sz=Math.min(n.hub||on?6:2.4,1/scale)
 return <g role="button" tabIndex={0} aria-label={label} key={n.id} transform={'translate('+p.x+' '+p.y+') scale('+sz+')'} onPointerDown={e=>start(e,n)} onPointerEnter={()=>{if(!n.hub&&!drag.current)U(n.id)}} onPointerLeave={()=>U('')} onKeyDown={e=>{if(e.key==='Enter')n.hub?C(n.cat):H(n.id)}} style={{cursor:'pointer'}} opacity={picked&&!lit.has(n.id)&&!n.hub?.36:1}>
 <title>{label}</title><circle r={r+6} fill={color(n.cat)} opacity={on||n.hub?.16:.05}/><circle r={r} fill={color(n.cat)} stroke="white" strokeWidth="2"/>
 {n.hub&&<circle r="4" fill="white"/>}
 {show&&<text y={r+18} fontSize={n.hub?15:13} fontWeight={n.hub||on?700:500} textAnchor="middle" stroke="#fffefa" strokeWidth="4" paintOrder="stroke" fill={n.hub?color(n.cat):'#3d3933'}>{trim(label,n.hub?9:8)}</text>}</g>
 })}
 </g></svg>
 {!visible.length&&<p className="noGraph">没有匹配的灵感，请切换分类或清空搜索。</p>}
 <div className="zooms"><button title="缩小" onClick={()=>zoom(.8)}><Minus/></button><button title="重置视图" onClick={reset}><Scan/></button><button title="放大" onClick={()=>zoom(1.25)}><Plus/></button></div>
 </div>
 <div className="legend"><span>实线 · 分类与手动关联</span><span>橙虚线 · 共同词</span><span>绿虚线 · 同源相邻</span><label><input checked={auto} type="checkbox" onChange={e=>A(e.target.checked)}/> 自动关联</label></div>
 {focus?<div className="inspect"><div className="row"><h2>{focus.title}</h2><div className="grow"/><button onClick={()=>{L(!local);C('');clearSearch()}}>{local?'全网':'只看邻居'}</button><button className="save" onClick={()=>open(focus)}>打开原文</button></div>
 <p>{trim(focus.body,160)}</p>{focus.source&&<small>{focus.source} · 第 {focus.turn} 条</small>}
 <div className="chips">{neighbors.map(({id,why})=><button key={id} onClick={()=>{clearSearch();H(id);C('');reset()}}>{trim(allById.get(id).title,16)}<small>{why}</small></button>)}{!neighbors.length&&<small>已归入「{focus.cat}」。可在原文中添加标签或手动关联。</small>}</div></div>:<p>点击大节点筛选分类，点击小节点查看原文与关联依据。拖动节点或画布，滚轮缩放。</p>}
 </div>
}
