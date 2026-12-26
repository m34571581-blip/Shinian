import {useState,useMemo} from 'react'
import {ArrowUpRight,ArrowRight,ChevronDown,Clock3,Plus,Download} from 'lucide-react'
import {chronology,filterTime,excerpt,bridge,relations,highlights,contrast} from './history.mjs'
const questions=['顺着这条想法，我又发现了什么？','现在还缺哪一条证据？','哪件事改变了我的判断？现在我会怎么做？','在哪种情况下，原来的判断不成立？','试过之后，结果和预想一样吗？','我具体做了什么？下一步试什么？']
export function Journey({live,open,search,clearSearch,root,H,record,busy,download}){
 const model=useMemo(()=>chronology(live),[live])
 const [topic,pick]=useState(null),[all,showAll]=useState(false),[long,expand]=useState(false),[pair,setPair]=useState([]),[form,start]=useState(null),[draft,write]=useState(''),[kind,choose]=useState(0)
 const seed=model.byId.get(root)
 const key=seed||search?'':topic===null?model.list[0]?.key||'':topic
 const label=seed?'关联回看':search?'搜索回看':key||'全部记录'
 const rows=useMemo(()=>filterTime(model,key,search,root),[model,key,search,root])
 const visible=long?rows:highlights(rows,key||search)
 const months=new Map()
 for(const r of rows){const m=r.date.slice(0,7);months.set(m,(months.get(m)||0)+1)}
 const max=Math.max(1,...months.values())
 const a=rows.find(r=>r.id===pair[0])||rows[0],b=rows.find(r=>r.id===pair[1])||rows.at(-1)
 function select(k){pick(k);H('');clearSearch();expand(false);setPair([])}
 function compare(r,i){const p=[a.id,b.id];p[i]=r.id;setPair(p)}
 function exportPath(){
 const text=rows.map(r=>'## '+r.date+' · '+r.n.title+'\n\n'+(r.n.trace?r.n.trace.kind+' · '+(model.byId.get(r.n.trace.base)?.n.title||'早期记录')+'\n\n':'')+r.text).join('\n\n---\n\n')
 download('拾念-思考轨迹.md','# '+label+'\n\n'+text)
 }
 const [left,right]=a&&b?contrast(a,b,key||search):[[],[]]
 const displayed=model.list.slice(0,all?100:8)
 if(key&&!displayed.some(g=>g.key===key)&&model.list.find(g=>g.key===key))displayed.push(model.list.find(g=>g.key===key))
 return <div className="journey">
 <div className="jintro"><span>按日期回看自己的提问与记录。相同话题只表示相关，观点变化由你确认。</span><button onClick={exportPath} disabled={!rows.length}><Download size={15}/>导出轨迹</button></div>
 <div className="jtopics"><button aria-pressed={!key&&!seed&&!search} onClick={()=>select('')}>全部记录</button>
 {displayed.map(g=><button key={g.key} aria-pressed={key===g.key} onClick={()=>select(g.key)}>{g.key} <small>{g.items.length}</small></button>)}
 {model.list.length>8&&<button onClick={()=>showAll(!all)}>{all?'收起':'更多主题'}<ChevronDown size={14}/></button>}</div>
 {!rows.length?<div className="jbox">暂时没有匹配的个人记录。可换个词搜索，或选择「全部记录」。</div>:<>
 <div className="jbox">
 <div className="jtop"><div><div className="jlabel"><Clock3 size={15}/> {rows[0].date} 至 {rows.at(-1).date}</div>
 <h2>{label}</h2><span>{rows.length} 条记录 · {new Set(rows.map(r=>r.date)).size} 个记录日</span></div>
 <div className="jmonths" aria-label="最近十个有记录月份的条数" title="最近十个有记录月份的条数">{[...months].slice(-10).map(([m,n])=><div key={m} title={m+' · '+n+' 条'}>{n}<i style={{height:Math.max(4,34*n/max)}}/>{m.slice(-2)}月</div>)}</div></div>
 {seed&&<p>从「{seed.n.title}」出发，显示已有链接及共同话题下的记录。</p>}
 {rows.length>1&&<><div className="jcompare">{[a,b].map((r,i)=><div key={i}>
 <label>{i?'对照记录':'起始记录'}<select aria-label={i?'对照记录':'起始记录'} value={r.id} onChange={e=>compare(model.byId.get(e.target.value),i)}>{rows.map(t=><option key={t.id} value={t.id}>{t.date} · {t.n.title}</option>)}</select></label>
 <p>{excerpt(r,key||search)}</p><button onClick={()=>open(r.n)}>查看原文 <ArrowUpRight size={14}/></button></div>)}</div>
 {a!==b&&left.length>0&&right.length>0&&<div className="jchange">摘录用词对照 <b>{left.join(' · ')}</b><ArrowRight size={14}/><b>{right.join(' · ')}</b></div>}
 <div className="jwhy">{a.id===b.id?'选择另一条记录进行对照':bridge(a,b)}<span>{Math.round(Math.abs(Date.parse(b.date)-Date.parse(a.date))/86400000)} 天间隔</span></div></>}
 </div>
 <div className="jlinehead"><b>{long?'完整时间线':'重点回看'}</b><small>{visible.length} / {rows.length}</small>
 {rows.length>5&&<button onClick={()=>expand(!long)}>{long?'只看重点':'展开全部 '+rows.length+' 条'}<ArrowRight size={15}/></button>}</div>
 {rows.length>5&&!long&&<div className="jhint">保留最早与最近记录，优先展示主动复盘、收藏和带转折表达的原文。</div>}
 <div className="jflow">{visible.map((r,i)=>{
 const n=r.n,base=model.byId.get(n.trace?.base)
 return <div className="jstep" key={r.id}>
 <div className="jdate">{r.date}<small>{n.trace?'我的复盘':n.audit?'对话摘录':'笔记摘录'}</small></div>
 <div className="jpaper">
 <div className="jlabel">{n.trace?<button onClick={()=>base&&open(base.n)}>{n.trace.kind} · {base?.n.title||'原记录不可用'}</button>:seed&&r!==seed?bridge(seed,r):i?bridge(visible[i-1],r):'起点'}</div>
 <button className="jtitle" onClick={()=>open(n)}>{n.title}<ArrowUpRight size={15}/></button>
 <p>{excerpt(r,key||search)}</p>
 <div className="jbuttons">{rows.length>1&&<><button onClick={()=>{compare(r,0);window.scrollTo(0,0)}}>设为起点</button><button onClick={()=>{compare(r,1);window.scrollTo(0,0)}}>设为对照</button></>}
 {!n.example&&<button onClick={()=>{start(r);choose(0);write('')}}><Plus size={14}/>接着想</button>}</div></div></div>
 })}</div>
 </>}
 {form&&<div className="overlay" onMouseDown={e=>{if(!draft&&!busy&&e.target===e.currentTarget)start(null)}}><div role="dialog" aria-modal="true" aria-label="接着想" className="modal">
 <h2>接着想</h2><p>{form.date} · {form.n.title}</p>
 <div className="jtopics">{relations.map((k,i)=><button key={k} aria-pressed={kind===i} onClick={()=>choose(i)}>{k}</button>)}</div>
 <textarea autoFocus value={draft} onChange={e=>write(e.target.value)} placeholder={questions[kind]} style={{padding:14,border:'1px solid #e3ddd2',borderRadius:12,minHeight:132}}/>
 <div className="jhint">会新增一条今天的记录，关联原笔记并保留原文。</div>
 <div className="jbuttons"><button disabled={busy} onClick={()=>{if(!draft||confirm('放弃这次未保存的复盘？'))start(null)}}>取消</button>
 <button disabled={!draft.trim()||busy} onClick={()=>record(form.n,relations[kind],key,draft.trim(),()=>{start(null);write('');if(search)pick('');clearSearch();expand(true);setPair([form.id,'']);window.scrollTo(0,0)})}>{busy?'保存中…':'保存并关联'}</button></div>
 </div></div>}
 </div>
}
