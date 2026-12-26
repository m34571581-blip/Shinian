import {relationRecord} from './history.mjs'
const roles=/^(?:user|human|you|me|我|用户|提问者|提问|问题|问|Q|你|您|我的提问|我说|你说|您说|You said|prompt|🙋 User|👤 User|用户消息)$/i
const ai=/^(?:ai|assistant|chatgpt|gpt(?:[-\d.o]+)?|claude|gemini|deepseek|copilot|kimi|豆包|通义千问|助手|回答|答|回复|A|模型|AI助手|AI 回复|🤖 Assistant|🤖 ChatGPT|模型回复|response)(?:\s*(?:说|said|回复|回答))?$/i
const role=s=>roles.test(s)?'user':ai.test(s)?'assistant':''
function mark(line){
 if(line.length>100000)return
 const s=line.trim().replace(/^(?:>\s*|#{1,6}\s*|[-*]\s+)+/,'').replace(/^(?:\[\d{2,4}[-/:\d T.]+\]\s*)/,'').replace(/^(?:\*\*|__|【|\[)+/,'')
 const cleaned=s.replace(/^(?:👤|🙋|🧑|🤖|🗨️|💬|🧠|📝|🧑‍💻)\s*/u,'').replace(/^(用户|问题|提问|问|回答|Prompt|Response|User|Assistant|Q|A)\s*(?:#?\d+)(?=[:：.、 )]|$)\s*[.、)]?\s*/i,'$1').replace(/^(User|Assistant|ChatGPT|用户|我|AI)\s*[(（][^()（）]{1,36}[)）]/i,'$1')
 const m=cleaned.match(/^([^:：\]】]{1,34}?)(?:\*\*|__)?(?:[】\]]\s*[:：]?|[:：]|$)(.*)$/)
 if(!m)return
 let r=role(m[1].trim().replace(/(?:\*\*|__)$/,''))
 if(!r)return
 let value=m[2].replace(/^(?:\*\*|__)\s*/,'').trim()
 if(!value&&!/[:：#*【\[]/.test(line)&&/^[我你问答QA]$/i.test(s))return
 return {r,value,weak:/^(?:问题|问|Q|提问|回答|答|A)$/i.test(m[1].trim())}
}
function stamp(t,fallback){
 if(!t)return fallback
 const n=Number(t)
 const ms=Number.isFinite(n)?(n<1e11?n*1000:n):Date.parse(t)
 return Number.isFinite(ms)&&Math.abs(ms)<8640000000000000?ms:fallback
}
function content(x){
 if(typeof x==='string')return x
 if(Array.isArray(x))return x.map(content).filter(Boolean).join('\n')
 if(!x||typeof x!=='object'||['thinking','reasoning','tool_use','tool_result'].includes(x.type))return ''
 return content(x.parts??x.text??x.content??x.value??'')
}
function conversations(obj){
 const records=obj?.conversations??obj?.chats??obj
 const list=Array.isArray(records)?records:[records]
 if(list.length&&list.every(x=>x?.role||x?.sender||x?.author))return [{messages:list}]
 return list.filter(c=>c&&(c.messages||c.mapping||c.chat_messages||c.turns||c.prompt||c.question))
}
function messages(c){
 let list=c.messages||c.chat_messages||c.turns||[]
 if(c.mapping){
 const nodes=c.mapping,seen=new Set()
 let k=c.current_node||c.currentNode||Object.keys(nodes).filter(id=>!nodes[id].children?.length).pop()
 list=[]
 while(k&&nodes[k]&&!seen.has(k)){seen.add(k);list.push(nodes[k].message??nodes[k]);k=nodes[k].parent}
 list.reverse()
 }
 if(c.prompt||c.question)list=[{role:'user',content:c.prompt||c.question},{role:'assistant',content:c.response||c.answer}]
 if(!Array.isArray(list))return []
 return list.flatMap(m=>{
 if(!m||m.metadata?.is_visually_hidden_from_conversation)return []
 const r=role(m.author?.role||m.role||m.sender||m.author||'')
 const value=(content(m.fragments?.filter(x=>x.type!=='THINK'))||content(m.content)||content(m.text)||content(m.fragments?.filter(x=>x.type!=='THINK'))).trim()
 return r&&value?[{r,value,date:m.create_time||m.created_at||m.timestamp||m.inserted_at}]:[]
 })
}
function splitText(text,mode){
 const lines=text.split('\n')
 let fence='',marks=[],heads=[],breaks=[],paragraphs=[],bullets=[]
 lines.forEach((line,i)=>{
 const f=line.match(/^\s*(`{3,}|~{3,})/)?.[1]
 if(f){if(!fence)fence=f;else if(f[0]===fence[0]&&f.length>=fence.length)fence='';return}
 if(fence)return
 const m=mark(line)
 if(m)marks.push({i,...m})
 const h=line.match(/^ *(#{1,6})\s+/)
 if(h)heads.push({i,d:h[1].length})
 if(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line))breaks.push(i)
 if(!line.trim()&&lines[i-1]?.trim())paragraphs.push(i)
 if(/^(?:[-*+]|\d+[.)、])\s+/.test(line))bullets.push(i)
 })
 const strong=marks.filter(x=>x.r==='user'&&!x.weak)
 const users=strong.length?strong:marks.filter(x=>x.r==='user')
 if((mode==='auto'||mode==='turn'||mode==='question')&&users.length&&(users.length>1||marks.length>1||mode!=='auto')){
 return users.map((u,j)=>{
 const end=users[j+1]?.i??lines.length
 const reply=marks.find(a=>a.r==='assistant'&&a.i>u.i&&a.i<end)
 const prompt=[u.value,...lines.slice(u.i+1,reply?.i??end)].join('\n').trim()
 let body=mode==='question'?prompt:lines.slice(j?u.i:0,end).join('\n').trim()
 return {body,prompt:prompt||body}
 }).filter(x=>x.body)
 }
 let indices=[]
 if(mode==='paragraph')indices=paragraphs
 else if(mode==='bullet')indices=bullets
 else if(mode==='rule'||(mode==='auto'&&breaks.length&&breaks[0]!==0))indices=breaks
 else if(mode==='heading'||mode==='auto'){
 const levels=[...new Set(heads.map(x=>x.d))].sort()
 const depth=levels.find(d=>heads.filter(h=>h.d===d).length>1)
 indices=heads.filter(h=>h.d===depth).map(h=>h.i)
 if(mode==='auto'&&!indices.length&&bullets.length>=2)indices=bullets
 if(mode==='auto'&&!indices.length&&!heads.length&&!marks.length&&paragraphs.length)indices=paragraphs
 }
 if(indices.length&&indices[0]>0&&/^\s*(?:#+\s+[^\n]*)?\s*$/.test(lines.slice(0,indices[0]).join('\n')))indices.shift()
 const cuts=[...new Set([0,...indices,lines.length])]
 return cuts.slice(1).map((end,j)=>{
 let start=cuts[j]
 if(breaks.includes(start)&&mode!=='file')start++
 const body=lines.slice(start,end).join('\n').trim()
 const heading=lines.slice(start,end).find((l,i)=>indices.includes(start+i)&&/^#{1,6}\s+/.test(l))||lines.slice(start,end).filter(l=>/^#{1,6}\s+/.test(l)).at(-1)
 return {body,prompt:((heading&&indices.length&&heads.some(h=>indices.includes(h.i)))?heading:body).replace(/^(?:[-*+]|\d+[.)、])\s+/,'')}
 }).filter(x=>x.body)
}
function turns(msg,mode){
 let groups=[]
 for(const m of msg){
 if(!groups.length||m.r==='user')groups.push([])
 groups.at(-1).push(m)
 }
 if(mode==='file')groups=[msg]
 return groups.filter(g=>g.length).map(g=>({date:g[0].date,prompt:g[0].value,body:mode==='question'?(g[0].r==='user'?g[0].value:''):g.map(m=>(m.r==='user'?'我：':'AI：')+m.value).join('\n\n')})).filter(r=>r.body)
}
// Strict envelope parser. Message bodies may contain any Markdown, including role examples.
export function audited(text){
 const rows=[]
 const rx=/^###\s+(\d+)[｜|]([^｜|\n]+)[｜|](.+?)\s+(消息|回复|提问|回答)[ \t]*\n(?:[ \t]*\n)*<!--[ \t]*BEGIN\s+(\d+)\s+([\w.-]+)(?:[ \t]+sha256=([a-f0-9]{64}))?(?:[ \t]+reply_to="([^"\n]*)")?[ \t]*-->[ \t]*\n([\s\S]*?)\n<!--[ \t]*END\s+\5\s+\6[ \t]*-->/gmi
 const ids=new Set()
 for(const [_,num,date,author,type,seq,id,sha,parent,body] of text.matchAll(rx)){
 if(num!==seq||ids.has(id)||!Number.isFinite(Date.parse(date)))throw Error('消息编号、日期或唯一标识异常，请检查原文件')
 ids.add(id)
 rows.push({num,date,author,r:/消息|提问/.test(type)?'user':'assistant',id,sha,parent,body})
 }
 if(rows.length!==(text.match(/^<!--\s*BEGIN\s+\d+[ \t]+/gmi)||[]).length)throw Error('消息标记缺失或不匹配，已停止自动拆分，请检查导出文件')
 return rows
}
const topics=[
 ['职业发展',/求职|简历|招聘|岗位|面试|应届|职业|薪资|跳槽|校招|实习生/gi],
 ['组织协作',/售前|交付|流程|协作|培训|项目经理|管理层|返工|沟通|团队|汇报/gi],
 ['产品与设计',/产品|用户|原型|需求|体验|设计|交互|功能|游戏|玩家|运营|收费|定价/gi],
 ['商业观察',/投资|市场|行业|企业|商业|开源|定价|竞争|品牌|战略|变现|营收|成本/gi],
 ['AI 与技术',/\b(?:ai|agent|prompt|token[s]?|gpt|skill[s]?|llm|trae)\b|人工智能|大模型|自动化|智能体|算法|编程|算力|模型|AI/gi],
 ['社会与教育',/社会|教育|政策|学校|制度|研究生|小学生|教师|公务员|考研|就业/gi],
 ['个人成长',/思考|认知|成长|焦虑|疲惫|判断力|目标|情绪|价值观|人生|时间管理/gi]
]
function topicOf(s){
 const rank=topics.map(([name,re])=>[name,(s.match(re)||[]).length]).sort((a,b)=>b[1]-a[1])
 return rank[0][1]?rank[0][0]:''
}
function auditedTurns(messages,name,mode){
 const groups=[],byId=new Map()
 for(const m of messages){
 if(mode!=='message'&&m.r==='assistant'&&byId.has(m.parent)){
 const group=byId.get(m.parent)
 group.push(m)
 byId.set(m.id,group)
 continue
 }
 if(!groups.length||m.r==='user'||mode==='message')groups.push([])
 groups.at(-1).push(m)
 byId.set(m.id,groups.at(-1))
 }
 let last=0,session='',prior=''
 return groups.flatMap((g,i)=>{
 const m=g[0],t=Date.parse(m.date),q=m.body
 if(t-last>3600000||t<last){session='session:'+m.id;prior=''}
 last=t
 if(mode==='question'&&m.r!=='user')return []
 const keep=mode==='question'?[m]:g
 const prompt=(q.split(/\n###\s*\n/).pop()||q).trim().replace(/^(请你|请|帮我|麻烦你|我想知道|我想要|我需要|我觉得|我在想|现在|分析一下|从.{1,40}?角度分析一下|我感觉)+[，,：: ]*/,'')||q.trim()
 const follow=/^(请你回答我的问题|继续|继续回答|再说说|展开讲讲|好的|是的|再详细一点)[。！!？? ]*$/.test(prompt)
 const title=follow&&prior?'追问 · '+prior.slice(0,22):/^https?:\/\/\S+$/.test(prompt)?'链接摘录 · '+prompt.split('/')[2]:undefined
 const cat=topicOf(prompt)||undefined
 if(!follow)prior=prompt
 return [{body:keep.map(x=>x.author+' · '+x.date+'\n'+x.body).join('\n\n'),prompt,title,cat,created:t,source:name,turn:i+1,group:session,
   audit:{id:m.id,mode:mode==='question'?'question':mode==='message'?'message':'turn',first:m.num,last:keep.at(-1).num,count:keep.length,author:m.author,at:m.date,role:m.r},
   tags:[...new Set(Array.from(q.matchAll(/(?:^|\s)#([\p{L}\d_-]+)/gu),a=>a[1]))]}]
 })
}
// Compare complete content, never just titles or topic similarity.
export function importKey(n){
 const body=n.body.normalize('NFC').replace(/\r\n?/g,'\n').trim()
 if(/^(?: {4}|\t| *```| *~~~)/m.test(body))return body
 return body.replace(/[\t \u3000\u00a0]+/g,' ').replace(/ *\n+ */g,'\n')
}
export function uniqueImports(data,items){
 const keys=new Map(),rows=[],duplicates=[],aliases=new Map()
 for(const n of data){
 const k=importKey(n)
 if(!keys.has(k)||keys.get(k).trash)keys.set(k,{id:n.id,title:n.title,trash:n.trash})
 }
 for(const n of items){
 const key=importKey(n)
 if(!key)continue
 if(n.id)aliases.set(n.id,key)
 const found=keys.get(key)
 if(found){
 duplicates.push({reason:found.batch?'本批重复':found.trash?'回收站已有':'库中已有',title:found.title||n.title||key.slice(0,32)})
 continue
 }
 keys.set(key,{title:n.title,batch:true})
 rows.push(n)
 }
 return {rows,duplicates,aliases}
}
export function prepareBatch(data,items,aliases){
 const {rows}=uniqueImports(data,items)
 const ids=new Map(data.map(n=>[n.id,n.id])),targets=new Map()
 for(const n of data)if(!targets.has(importKey(n))||!n.trash)targets.set(importKey(n),n.id)
 const batch=rows.map(n=>{
 const id=crypto.randomUUID()
 targets.set(importKey(n),id)
 return {...n,id}
 })
 for(const [id,k] of aliases)if(targets.has(k))ids.set(id,targets.get(k))
 return batch.map(n=>({...n,trace:relationRecord(n,ids),links:[...new Set((Array.isArray(n.links)?n.links:[]).map(i=>ids.get(i)).filter(i=>i&&i!==n.id))]}))
}
// Partition only at top-level topic boundaries. Ignore tables, quotes and fenced examples.
const speakerLine=/^(?:[^\n]{1,60} · \d{4}-\d\d-\d\dT\S+|(?:#{1,6}\s*)?(?:AI|助手|回复|答复|回答|Assistant|ChatGPT|Claude|DeepSeek|豆包)(?=[:：]|\s*$)[:：]?)/im
const leadIn=/^.{0,60}?(?:分别回答|分别分析|分别解答|以下(?:几个|这些|\d+个)?(?:问题|想法|灵感)|有(?:几个|[一二三四五六七八九十\d]+个)(?:问题|想法|灵感))[^：:\n？?]{0,25}[:：]\s*/i
function numbered(s,pattern){
 let fence='',hits=[],offset=0
 for(const line of s.split('\n')){
 const f=line.match(/^\s*(`{3,}|~{3,})/)?.[1]
 if(f){if(!fence)fence=f;else if(f.startsWith(fence))fence=''}
 else if(!fence&&!/[\t|]/.test(line)){
 const m=line.match(pattern)
 if(m)hits.push({i:offset,no:Number(m[1]),title:m[2].replace(/\*\*/g,'').trim()})
 }
 offset+=line.length+1
 }
 if(hits.length<2||hits.some((x,i)=>x.no!==i+1))return []
 return hits.map((x,i)=>({...x,text:s.slice(x.i,hits[i+1]?.i).trim()}))
}
const section=/^ {0,3}(?:#{1,6}\s*)?(?:\*\*)?(?:Q|问题|问|想法|灵感|Idea|答复|回答|A)\s*(\d{1,3})\s*[：:、.）)]\s*(.*)$/i
const listItem=/^ {0,3}(?:#{1,6}\s*)?(?:\*\*)?(?:[（(]?)(\d{1,3})\s*\\?[、.）)]\s*(.+)$/
function splitIdeas(n,forced){
 if(n.idea||n.backup&&!forced)return [n]
 const text=n.body.replace(/\\[ \t]*$/gm,'').trim()
 const bare=text.replace(/^[^\n]{1,60} · \d{4}-\d\d-\d\dT\S+\n/,'').replace(/^(?:#+\s*)?(?:用户|我|user|human|提问|prompt)(?:[:：]|\s*\n)\s*/i,'').replace(/^###\s*\n/,'')
 const sep=bare.match(speakerLine)
 let q=(sep?bare.slice(0,sep.index):bare).trim()
 let a=sep?bare.slice(sep.index+sep[0].length).trim():''
 let parts=numbered(a||q,section)
 if(!a&&parts.length&&parts[0].i>0&&parts[0].i>(q.match(leadIn)?.[0]?.length||0)){
 const head=q.slice(0,parts[0].i).trim()
 if(leadIn.test(head)||/[？?]/.test(head)){a=q.slice(parts[0].i);q=head;parts=numbered(a,section)}
 }
 const explicit=leadIn.test(q)
 const clean=q.replace(leadIn,'').trim()
 let numberedQs=numbered(clean,section)
 if(!numberedQs.length)numberedQs=numbered(clean,listItem)
 let qs=numberedQs.length?numberedQs.map(x=>x.text):clean.split(/(?<=[？?；;])\s*/).map(x=>x.trim()).filter(Boolean)
 if(!parts.length&&a&&(explicit||numberedQs.length)){
 const numberedAnswers=numbered(a,listItem)
 if(numberedAnswers.length===qs.length)parts=numberedAnswers
 }
 if(!parts.length&&a)return [n]
 if(!a&&/^(?:#{1,6}\s*)?(?:A|回答)\d+[：:]/im.test(clean))return [n]
 if(!a){
 if(!explicit&&!forced&&!numberedQs.length)return [n]
 if(!explicit&&!forced&&!/^(?:问题|Q|想法|灵感|Idea)\s*1/i.test(clean))return [n]
 if(qs.length<2)return [n]
 parts=qs.map(()=>({text:'',title:''}))
 }
 if(parts.length<2)return [n]
 const match=parts.length===qs.length
 let before=a?a.slice(0,parts[0].i).trim():'',after=''
 if(before&&clean)before=before.split('\n').filter(l=>!l.includes(clean)).join('\n').trim()
 const last=parts.at(-1)
 const tail=last.text.search(/\n[ \t]*(?:#{1,6}[ \t]*)?(?:\*\*)?(?:总收口|全文总结|总体总结|总览回顾|综合总结|共同总结|总结与展望|以上问题总结|总结一下)(?:[：:\s*]|$)/)
 if(tail>=0){after=last.text.slice(tail).trim();last.text=last.text.slice(0,tail).trim()}
 const context=[!match?q:numberedQs.length?clean.slice(0,numberedQs[0].i).trim():'',before,after].filter(Boolean).join('\n\n')
 return parts.map((x,i)=>{
 const ask=match?qs[i]:''
 const title=x.title||ask.replace(/^(?:(?:问题|Q|想法|灵感|Idea)\s*)?[（(]?\d+\s*[：:、.）)]\s*/i,'').slice(0,42)
 const answer=x.text.replace(/\n+---\s*$/,'').trim()
 const body=[ask,answer].filter(Boolean).join('\n\n')
 const cat=topicOf(title+' '+ask)||topicOf(x.text.slice(0,500))
 return {...n,id:i?undefined:n.id,links:i?[]:n.links,title,body,prompt:title||body,cat:cat||undefined,
 tags:[...new Set(Array.from(body.matchAll(/(?:^|\s)#([\p{L}\d_-]+)/gu),m=>m[1]))],
 group:'ideas:'+(n.audit?.id||n.group||n.source)+':'+n.turn,turn:i+1,
 idea:{index:i+1,count:parts.length,round:n.turn,context,match}}
 })
}
import {semanticNotes,takeaways} from './semantic.mjs'
export function parseSource(src,mode='auto'){
 if(mode==='quotes'||mode==='actions'){
 const actions=mode==='actions'
 const notes=structural(src,'turn')
 return notes.flatMap((n,j)=>{
 if(n.audit?.role==='assistant'||/^\s*(?:助手|AI|assistant|ChatGPT)[:：]/i.test(n.body))return []
 const list=takeaways(n.body,actions)
 return list.map((t,i)=>({...n,body:t,prompt:t,title:t.replace(/^(?:我发现|我认为|我觉得|我在想)[，, ]*/,'').slice(0,38)||t,cat:topicOf(t)||undefined,id:undefined,links:[],tags:[actions?'AI 建议':'观点摘录'],group:'quote:'+(n.audit?.id||src.key)+':'+j,turn:i+1,quote:true,original:n.body,review:true,idea:undefined,audit:undefined}))
 })
 }
 const wide=mode==='semantic'
 const notes=structural(src,wide?'auto':mode)
 if(mode!=='auto'&&!wide)return notes
 return notes.flatMap(n=>{
 if(n.idea||n.backup&&!wide)return [n]
 if(n.backup&&wide){
 const parts=splitIdeas(n,false)
 if(parts.length>1)return parts
 }
 return semanticNotes(n,wide).map(x=>x.idea?.semantic?{...x,cat:topicOf(x.prompt)||undefined}:x)
 })
}
function structural(src,mode='auto'){
 const forced=mode==='idea'
 const text=src.text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim()
 const structured=/^<!--\s*BEGIN\s+\d+/mi.test(text)||/\.jsonl?$/i.test(src.name)||/^[\[{]/.test(text)||/^## .+\n\n\d{4}-\d\d-\d\d /.test(text)
 const raw={body:text,prompt:text,source:src.name,turn:1,group:src.key,created:src.when}
 if(!structured&&['auto','idea','turn'].includes(mode)){
 const users=text.split('\n').filter(l=>{const m=mark(l);return m?.r==='user'&&!m.weak})
 if(users.length<=1){
 const single=splitIdeas(raw,forced)
 if(single.length>1)return mode==='turn'?[raw]:single
 if((leadIn.test(text)||forced)&&speakerLine.test(text)&&!users.length)return [raw]
 }
 }
 const notes=parseBase(src,forced?'auto':mode)
 return forced||mode==='auto'?notes.flatMap(n=>splitIdeas(n,forced)):notes
}

function parseBase(src,mode='auto'){
 let text=src.text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim()
 let name=src.name,when=src.when
 if(mode==='auto'&&/^## .+\n\n\d{4}-\d\d-\d\d \d\d:\d\d · /.test(text)){
 const blocks=text.split(/\n\n---\n\n(?=## .+\n\n\d{4}-\d\d-\d\d \d\d:\d\d · )/)
 return blocks.map((b,i)=>{
 const [,title,date,cat,tags,body]=b.match(/^## (.+)\n\n(\d{4}-\d\d-\d\d \d\d:\d\d) · (.*?)( #.*)? *\n\n([\s\S]*)$/)||[]
 if(!body)throw Error('无法解析备份，请检查正文')
 return {title,created:Date.parse(date.replace(' ','T')),cat:cat.trim(),tags:tags?.trim().slice(1).split(' #')||[],body:body.trim().replace(/\n\n\[\[#[^\n]+\]\]$/,'').trim(),source:name,turn:i+1}
 })
 }
 if(['auto','turn','question','message'].includes(mode)&&/^<!--\s*BEGIN\s+\d+/mi.test(text)){
 const ms=audited(text)
 if(ms.length)return auditedTurns(ms,name,mode)
 }

 const decorate=(arr,label,group,t)=>arr.map((x,i)=>({...x,source:label,group,turn:i+1,created:stamp(x.date,t),tags:[...new Set(Array.from(x.body.matchAll(/(?:^|\s)#([\p{L}\d_-]+)/gu),m=>m[1]))]}))
 if(/\.jsonl?$/i.test(name)||/^[\[{]/.test(text)){
 let j
 try{j=/\.jsonl$/i.test(name)?text.split('\n').filter(x=>x.trim()).map(JSON.parse):JSON.parse(text)}catch{if(/\.jsonl?$/i.test(name))throw Error('JSON 格式不完整')}
 if(j){
 if(Array.isArray(j)&&j.every(x=>typeof x?.body==='string'))return j.filter(x=>x.body.trim()).map(x=>({...x,source:typeof x.source==='string'?x.source:'',turn:Number(x.turn)||0,prompt:x.body,backup:true}))
 const cs=conversations(j)
 if(cs.length)return cs.flatMap((c,i)=>decorate(turns(messages(c),mode),name+' · '+(c.title||c.name||'对话 '+(i+1)),src.key+':'+i,stamp(c.create_time||c.created_at,when)))
 if(/\.jsonl?$/i.test(name))throw Error('未识别的 JSON 对话结构')
 }
 }
 return decorate(splitText(text,mode),name,src.key,when)
}
const stop=new Set('我们 你们 他们 一个 可以 如何 什么 这个 这些 为什么 自己 这样 根据 内容 进行 需要 可能 通过 以及 一下 之间 是否 时候 问题 回答 例如 以下 因为 如果 请你 今天 之前 现在 使用 结果 没有 还是 已经 主要 希望 关于 用户 对于 帮我 生成 对话 其中 哪些 一个 方式 方法 作用 分析 你的 我的 提问 相关 assistant chatgpt user the for and with this that from what how you are can have 这个 通过 提供 继续 说明 建议 一个 下面 需要 以下 主要 什么 user ai prompt response'.split(' '))
const segment=globalThis.Intl?.Segmenter?new Intl.Segmenter('zh',{granularity:'word'}):null
export function words(note){
 const s=(note.title+' '+note.body.slice(0,750)).toLowerCase()
 const tokens=segment?Array.from(segment.segment(s),p=>p.segment):s.match(/[a-z][a-z0-9]+|[\u4e00-\u9fff]{2,4}/g)||[]
 return [...new Set(tokens.filter(t=>t.length>=2&&!stop.has(t)&&/^[\p{L}][\p{L}\d]+$/u.test(t)))].slice(0,42)
}
export function edges(notes){
 const byId=new Map(notes.map(n=>[n.id,n])),pairs=new Map(),index=new Map(),groups=new Map()
 function link(a,b,kind,why){
 if(a===b||!byId.has(b))return
 const k=JSON.stringify([a,b].sort())
 if(!pairs.has(k))pairs.set(k,{a,b,kind,why})
 }
 for(const n of notes){
 for(const id of n.links)link(n.id,id,'manual','手动关联')
 if(n.group){if(!groups.has(n.group))groups.set(n.group,[]);groups.get(n.group).push(n)}
 for(const term of new Set([...n.tags.map(t=>'#'+t),...words(n)])){
 if(!index.has(term))index.set(term,[])
 index.get(term).push(n.id)
 }
 }
 for(const g of groups.values()){g.sort((a,b)=>a.turn-b.turn);g.slice(1).forEach((n,i)=>{if(n.turn===g[i].turn+1)link(g[i].id,n.id,'thread','同一来源 · 相邻记录')})}
 const hits=new Map()
 for(const [term,ids] of index){
 const tag=term.startsWith('#')
 if(!tag&&ids.length>Math.max(5,Math.min(36,notes.length*.42)))continue
 ids.forEach((id,i)=>{
 for(let j=i+1;j<Math.min(ids.length,i+(tag?3:19));j++){
 const other=ids[j],k=JSON.stringify([id,other].sort())
 if(!hits.has(k))hits.set(k,{a:id,b:other,terms:[],score:0})
 const hit=hits.get(k);hit.terms.push(term);hit.score+=tag?12:term.length>=3?3:1
 }
 })
 }
 const degree=new Map()
 for(const h of [...hits.values()].sort((a,b)=>b.score-a.score)){
 if(h.score<2&&!h.terms.some(t=>byId.get(h.a).title.includes(t)&&byId.get(h.b).title.includes(t)))continue
 if([h.a,h.b].some(id=>degree.get(id)>=4))continue
 link(h.a,h.b,'auto','共同词 · '+h.terms.slice(0,3).join('、'))
 for(const id of [h.a,h.b])degree.set(id,(degree.get(id)||0)+1)
 }
 return [...pairs.values()]
}
