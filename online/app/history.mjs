// These are lenses for retrieval, not claims of causality or changes of mind.
const lenses=[
 ['AI 与工作方式',/\b(?:AI|GPT|ChatGPT|LLM|Agent|prompt)\b|人工智能|大模型|智能体|提示词|自动化|AI化/i],
 ['产品判断',/产品经理|产品感|产品sense|需求|原型|用户体验|产品思维|产品判断|产品岗位|\bPM\b/i],
 ['职业选择',/面试|招聘|求职|简历|转行|校招|职业|岗位|薪酬|公务员|实习|体制内/],
 ['判断与反思',/独立思考|判断力|反例|质疑|反思|复盘|第一性|然后呢|二阶|幸存者|反向思考|认知偏差|客观/],
 ['灵感与行动',/\bideas?\b|想法.{0,18}(实现|收集|管理|筛选|排序)|灵感|点子|行动力|优先级|付诸|执行力/i],
 ['协作与流程',/协作|沟通|返工|协同|交付|培训|团队|流程|对齐|场景清单/],
 ['科研与写作',/论文|审稿|文献|科研|研究生|投稿|学术|摘要|研究方法/],
 ['精力与情绪',/疲惫|焦虑|情绪|精力|睡眠|紧绷|压力|内耗/]
]
export const relations=['延伸','追问','修正','反例','验证','实践']
export function voice(n){
 if(n.audit?.role==='assistant'||n.tags?.includes('AI 建议'))return ''
 const body=n.body.trim()
 if(/^\s*(?:#{1,6}\s*)?(?:assistant|AI|助手|ChatGPT|回复|回答)(?:[:：]|\s*$)/i.test(body.split('\n')[0]))return ''
 if(n.idea?.count&&!n.idea.match&&/^\s*#*\s*(?:Q|A|回答|问题)\d+[:：]/i.test(body))return ''
 const raw=body.replace(/^[^\n]{1,60} · \d{4}-\d\d-\d\dT\S+\n/,'').replace(/^(?:#{1,6}\s*|\*\*)?(?:用户|我|user|human|提问|prompt)(?:[:：]|\s*\n)\s*/i,'')
 if(n.idea?.count)return raw.split(/\n\n|\n#*\s*Q\d+[:：]/i)[0].trim()
 return raw.split(/\n[ \t]*(?:[^\n]{1,60} · \d{4}-\d\d-\d\dT\S+|(?:#{1,6}\s*|\*\*)?(?:AI|助手|回复|回答|Assistant|ChatGPT|Claude|DeepSeek|Gemini|豆包|Kimi|GPT|答)(?:\*\*)?(?=[:：]|\s*$|\*\*)[:：]?)/im)[0].trim()
}
const fmt=new Intl.DateTimeFormat('sv-SE')
const day=t=>fmt.format(new Date(t))
const clean=s=>s.toLowerCase().trim()
export function chronology(notes){
 const rows=notes.filter(n=>!n.trash).map(n=>{
 const text=voice(n),date=n.audit?.at?.match?.(/^\d{4}-\d\d-\d\d/)?.[0]||day(n.created)
 return {n,id:n.id,text,date,keys:new Set()}
 }).filter(r=>r.text).sort((a,b)=>a.n.created-b.n.created||a.n.turn-b.n.turn)
 const topics=new Map(),byId=new Map(rows.map(r=>[r.id,r]))
 const add=(r,key)=>{if(!key||r.keys.has(key))return
 r.keys.add(key)
 if(!topics.has(key))topics.set(key,[])
 topics.get(key).push(r)}
 const segment=globalThis.Intl?.Segmenter?new Intl.Segmenter('zh',{granularity:'word'}):null
 for(const r of rows){
 for(const [k,re] of lenses)if(r.text.length>3&&re.test(r.text))add(r,k)
 for(const t of r.n.tags||[])if(!['观点摘录','AI 建议'].includes(t))add(r,'#'+t)
 if(r.n.trace?.topic)add(r,r.n.trace.topic)
 if(segment)for(const w of segment.segment(r.text.slice(0,320))){
 if(w.isWordLike&&w.segment.length>=3&&!/^(为什么|怎么样|什么样|不知道|我觉得|我认为|我现在|是不是|有没有|我们|他们|可以|应该|可能|一个|一下|怎么|自己的|这里面|实际上|情况下|不一定|能不能|也就是|一方面|告诉我|需要|是什么|请你)/.test(w.segment))add(r,w.segment)
 }
 }
 const list=[...topics].filter(([k,g])=>g.length>1||g.some(r=>r.n.trace?.topic===k)).map(([key,items])=>{
 const days=new Set(items.map(r=>r.date)).size
 const score=Math.log2(1+items.length)*Math.sqrt(days)*(lenses.some(([k])=>k===key)?1.45:key.startsWith('#')?1.2:1)
 return {key,items,days,score}
 }).sort((a,b)=>b.score-a.score)
 return {rows,list,byId}
}
export function excerpt(r,topic){
 const lens=lenses.find(([k])=>k===topic)?.[1]
 const key=clean(topic.replace(/^#/,''))
 const pieces=r.text.split(/(?<=[。！？!?；])|\n+/).map(s=>s.trim()).filter(Boolean)
 const score=s=>(lens?.test(s)||key&&clean(s).includes(key)?5:0)+(/我认为|我觉得|我发现|我在想|后来|原来|以前|但现在|意识到|恰恰|不再|反而|其实|我希望|我想|我感觉/.test(s)?3:0)+(/[？?]/.test(s)?1:0)-(/^(请你|帮我|请从|请结合)/.test(s)?3:0)
 const s=pieces.sort((a,b)=>score(b)-score(a))[0]||r.text
 const pos=lens?s.search(lens):clean(s).indexOf(key)
 const start=Math.max(0,pos-45)
 return (start?'…':'')+s.slice(start,start+160)+(s.length>start+160?'…':'')
}
export function filterTime(model,key,search,seed){
 const start=model.byId.get(seed),query=clean(search||'')
 const near=new Set(start?[start.id,...start.n.links]:[])
 return model.rows.filter(r=>{
 if(query&&!clean([r.text,r.n.title,...r.n.tags].join(' ')).includes(query))return false
 if(start)return near.has(r.id)||r.n.links.includes(start.id)||[...r.keys].some(k=>start.keys.has(k))
 return !key||r.keys.has(key)
 })
}
export function bridge(older,newer){
 if(!older||!newer)return ''
 const on=older.n.links.includes(newer.id)||newer.n.links.includes(older.id)
 const shared=[...newer.keys].filter(k=>older.keys.has(k)).sort((a,b)=>Number(b.startsWith('#'))-Number(a.startsWith('#')))
 return [on?'已关联':'',...shared.slice(0,2)].filter(Boolean).join(' · ')||'按时间相邻'
}
export function relationRecord(n,ids){
 if(!relations.includes(n.trace?.kind))return
 return {kind:n.trace.kind,topic:String(n.trace.topic||'').slice(0,100),base:ids.get(n.trace.base)||''}
}
export function highlights(rows,key=""){
 if(rows.length<=5)return rows
 const selected=new Set([rows[0],rows.at(-1)])
 const score=r=>{
 const phrase=excerpt(r,key)
 return r.n.trace?20:r.n.star?14:
 5*Number(/独立思考|判断力|我改变|后来发现|我不再|修正|验证了|问题在于|方向错误|结果证明|亲自试/.test(r.text))+
 4*Number(/我觉得|我发现|我认为|现在我|我在想|以前|我感觉|我意识到/.test(r.text))+
 4*Number(/反而|但是|但现|却|相反|不再|改变|更容易|不同意|错误|加速|过去|重新/.test(r.text))+
 2*Number(/怎么|如何|为什么|应该|需要|我想/.test(r.text))-
 5*Number(r.text.length<10)+
 6*Number(/独立思考|改变了|反而|我意识到|付诸实施|我以前|但现在|方向错误|试过|我的判断|优先级|我认为|后来发现/.test(phrase))-
 4*Number(/^(?:请你|帮我|请帮我|需要你)/.test(r.text))
 }
 const start=rows[0].n.created,span=Math.max(1,rows.at(-1).n.created-start)
 while(selected.size<5){
 let best=null,value=-Infinity
 for(const r of rows)if(!selected.has(r)){
 const dist=Math.min(...[...selected].map(a=>Math.abs(a.n.created-r.n.created)/span))
 const rank=score(r)+dist*16
 if(rank>value){value=rank;best=r}
 }
 if(!best)break
 selected.add(best)
 }
 return rows.filter(r=>selected.has(r))
}
// Only display phrases present in the source. These are cues, not inferred beliefs.
const cues=/独立思考|判断力|方向错误|工作效率|工作量|疲惫|工作能力|产品能力|复用|重复工作|重复任务|重复做|时间不够|优先级|付诸实施|放弃|容错|试错|风险|决策|取舍|验证|能力基座|反例|二阶效应|第一性原理|用户体验|反馈|商业模式|面试|职业选择|职业发展|原型|交付|成长|实习|流程|管理|沟通|协作|信息差|同质化|输入质量|稀缺|创新|实践|提效|焦虑|成本|执行力|准确性|不确定性|样本|误差|精度|分布|校准|训练|实验|模型|结果|证据/g
export function contrast(a,b,topic){
 const find=r=>{
 const t=excerpt(r,topic)
 return [...new Set([...(t.match(cues)||[]),...[...r.keys].filter(k=>k!==topic&&t.includes(k.replace(/^#/,''))&&!k.startsWith('#'))])]
 }
 const l=find(a),r=find(b)
 return [l.filter(w=>!r.includes(w)).slice(0,3),r.filter(w=>!l.includes(w)).slice(0,3)]
}
