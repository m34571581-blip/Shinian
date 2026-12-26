// Sparse, inspectable topic vectors. Never send text to a service.
const lexicon=`体育竞赛 足球 球员 比赛 球队 赛制 赛场 联赛 战术 球迷
考勤 打卡 加班 上班 下班 签到 签退 出勤 排班 工时
求职 面试 岗位 招聘 求职 简历 职业 校招 应聘 实习 薪资
阅读 读书 阅读 书摘 摘录 重读 书籍 图书
笔记 笔记 便签 灵感 知识库 备忘录 想法 记录工具
影像 照片 摄影 相册 图片 拍照 镜头 拍摄
饮食 菜谱 食谱 菜单 食材 饮食 做饭 晚餐 早餐 食物 食品 冰箱
桥梁 桥梁 列车 车桥 铁路 跨中 轨道 脱轨 桥墩
环境温度 温度 温差 热荷载 热胀 气温 温度场
数据建模 模型 参数 校准 拟合 预测 数据集 训练集 验证集 代理模型
概率统计 样本 采样 抽样 概率 分布 方差 密度
研究写作 论文 摘要 期刊 审稿 研究方法 文献 参考文献 投稿
科研绘图 图表 图例 插图 坐标轴 绘图 配色 曲线
商业模式 收费 订阅 续费 付费 变现 营收 定价 会员 流失
跑步 跑步 长跑 马拉松 慢跑 跑量 配速
运动 运动 游泳 健身 锻炼 晨练 骑车 骑行
功能规划 功能 重叠 功能点 功能清单 防返工 原型
协作 设计师 对齐 前端 交接 同步场景 交互 协作 协同 场景清单 UE
会议 会议 纪要 例会 站会 开会
任务管理 待办 任务管理 项目进度 时间管理 日程 日历 计划表
园艺 植物 盆栽 浇水 灌溉 养花 阳台 种植 土壤
企业培训 培训 员工 入职 内训 考核
教育 课堂 学习 教学 课程 学生 老师 高校 学校 大学
语音 录音 语音 转写 听写 音频
校企合作 校企 科研经费 研究方向 产学研 横向课题
营销 广告 传播 推广 渠道 获客 引流 报纸
人工智能 大模型 人工智能 ChatGPT 提示词 AI 智能体 Agent
软件开发 编程 代码 软件开发 自动化 程序员 开发者 API
出行 交通 通勤 地铁 公交 出行 车站 打车
财务 预算 消费 账单 记账 理财 开销 收支
睡眠 睡眠 失眠 晚睡 起床 熬夜 作息
情绪 焦虑 情绪 压力 心理 疲惫 内耗
旅行 旅游 旅行 景点 机票 酒店 行程
数据保护 备份 隐私 加密 安全性 数据保护 恢复数据`.split('\n').map(line=>line.split(' '))
const filler=/为什么|怎么(?:样)?|如何|什么|是否|能否|可以|需要|问题|另外|还有|以及|一个|一种|我们|我想|一下|应该|现在|这个|那个|有的|进行|要不要|时候|哪些|能不能|怎样|关于|的话|自己|不同|办法|同时|我的|如果|但是|通过|比如|还是|想要|比较|这样|能让|希望|其实|还有/g
const transition=/^(?:另外|另一个|换个话题|还有一件事|还有个|还有一个|顺便|除此之外|我又想到|我还想|说到这里|再说说|对了|至于|另一方面)/
const dependent=/^(?:以下|一个和|培养的|外资企业|我培训的|有哪些|有什么|是为了|为了什么|请|帮我|你(?:也|指|说|先|可以)|我(?:可以|知道)|我们|从.{0,22}角度|并|以及|而且|其实|对于|像我|http|再补充|能再|顺便补充|还能|具体来说|这|它|这(?:个|样|种|些|也|会|能|是|就)|那么|如果|比如|例如|因此|所以|因为|但是|然而|假如|具体|为此|其中|能否再|要是|那又|那该|然后|首先|其次|最后|也就是|也就是说|是否还|该如何|还可以|但我|或者)/
const ask=/[？?]$|^(?:我想|我希望|我发现|有没有|可不可以|能不能|能否|如何|怎样|为什么|怎么|要不要|能否让|考虑|建议|尝试|计划|不如|如果能)/
const chars=s=>s.replace(filler,' ').toLowerCase().match(/[\u3400-\u9fff]{2,}|[a-z][a-z0-9_+-]+/g)||[]
function vector(s){
 const terms=new Set(),topics=new Set(),raw=s.toLowerCase()
 for(const [label,...words] of lexicon)if(words.some(w=>/^[a-z]/i.test(w)?new RegExp('\\b'+w+'\\b','i').test(raw):raw.includes(w)))topics.add(label)
 for(const w of chars(s)){
 if(/^[a-z]/.test(w)){terms.add(w);continue}
 for(let i=1;i<w.length;i++)terms.add(w.slice(i-1,i+1))
 }
 return {terms,topics}
}
function overlap(a,b){return [...a].filter(t=>b.has(t))}
function affinity(a,b){
 const topics=overlap(a.topics,b.topics),terms=overlap(a.terms,b.terms)
 return {value:topics.length*3+terms.length*2,why:[...new Set([...topics,...terms])].slice(0,3)}
}
function sentences(s){
 return s.split(/(?<=[。！？；])|(?<=[?;!])(?![a-zA-Z0-9_&=%])\s*|\n+|(?<=[，,])(?=另外|还有一件事|我还想|换个话题|顺便|对了|另一个)/u).map(x=>x.trim()).filter(Boolean)
}
function groups(q,wide){
 const result=[]
 for(const s of sentences(q)){
 const last=result.at(-1),v=vector(s)
 const change=transition.test(s)
 const linked=last&&(overlap(v.topics,last.v.topics).length||overlap(v.terms,last.v.terms).length>=(wide&&s.length>18?3:1))
 const independent=last&&!dependent.test(s)&&!(/^[^，,。]{1,8}[？?]$/.test(s)&&!v.topics.size&&!change&&!/是什么|为什么|如何|怎么|怎样/.test(s))&&!/^.{0,16}(?:是什么意思吗|参考.{0,4}文章|分析一下.{0,4}观点|这个事件|帮我分析|帮我看看)/.test(s)&&s.length>=5&&last.text.length>=5&&
 (change||(!linked&&(ask.test(s)&&(ask.test(last.text)||v.topics.size&&last.v.topics.size)||
 (v.topics.size&&last.v.topics.size&&s.length>=9&&last.text.length>=9))))
 if(!independent&&last){
 last.text+=s
 for(const k of ['terms','topics'])for(const t of v[k])last.v[k].add(t)
 }else result.push({text:s,v,change})
 }
 return result
}
function assignment(blocks,lines){
 // Maximum-weight one-to-one pairing. Only used for short, balanced replies.
 const weights=lines.map(s=>{const v=vector(s);return blocks.map(b=>affinity(b.v,v))})
 let best=-1,next=-1,path=[]
 function visit(ids,total){
 const j=ids.length
 if(j===lines.length){
 if(total>best){next=best;best=total;path=ids}else next=Math.max(next,total)
 return
 }
 for(let i=0;i<blocks.length;i++)if(!ids.includes(i))visit([...ids,i],total+weights[j][i].value)
 }
 visit([],0)
 if(best-next<2||best<2)return
 const matches=path.map((k,j)=>weights[j][k])
 if(matches.filter(m=>!m.value).length>1)return
 const answers=blocks.map(()=>[]),reasons=blocks.map(()=>new Set())
 let inferred=false
 path.forEach((k,j)=>{
 answers[k].push(lines[j])
 const m=matches[j]
 if(!m.value||weights[j].some((other,i)=>i!==k&&other.value>=m.value))inferred=true
 reasons[k]=new Set(m.why.length?m.why:['按其余回答推断'])
 })
 return {answers,reasons,inferred,shared:[]}
}
function pair(blocks,a){
 const lines=sentences(a)
 if(lines.length===blocks.length&&lines.length<=6){
 const assigned=assignment(blocks,lines)
 if(assigned)return assigned
 }
 const answers=blocks.map(()=>[]),reasons=blocks.map(()=>new Set()),shared=[]
 let prev=-1
 for(const s of sentences(a)){
 const v=vector(s)
 const rank=blocks.map((b,i)=>({...affinity(b.v,v),i})).sort((a,b)=>b.value-a.value)
 const best=rank[0]
 if(best.value&&best.value>rank[1].value){
 prev=best.i
 answers[prev].push(s)
 for(const w of best.why)reasons[prev].add(w)
 }else if(!best.value&&prev>=0&&dependent.test(s))answers[prev].push(s)
 else {shared.push(s);prev=-1}
 }
 return {answers,reasons,shared}
}
// A whole section stays intact, including its lists and code blocks.
function pairSections(blocks,a){
 const answers=blocks.map(()=>[]),reasons=blocks.map(()=>new Set()),shared=[]
 let fence='',buf=[]
 function end(){
 const t=buf.join('\n').trim()
 buf=[]
 if(!t)return
 const sample=t.split('\n').slice(0,3).join(' ').slice(0,250)
 const v=vector(sample)
 const scores=blocks.map((q,i)=>({...affinity(q.v,v),i})).sort((x,y)=>y.value-x.value)
 const hit=scores[0]
 if(hit.value>=3&&hit.value-scores[1].value>=2){
 answers[hit.i].push(t)
 for(const w of hit.why)reasons[hit.i].add(w)
 }else shared.push(t)
 }
 for(const line of a.split('\n')){
 const f=line.match(/^\s*(`{3,}|~{3,})/)?.[1]
 if(f){if(!fence)fence=f;else if(f.startsWith(fence))fence=''}
 if(!fence&&/^#{1,3}\s+/.test(line))end()
 buf.push(line)
 }
 end()
 return {answers,reasons,shared}
}
export function takeaways(body,actions=false){
 const clean=body.replace(/^[^\n]{1,60} · \d{4}-\d\d-\d\dT\S+\n/,'')
 const parts=clean.split(/\n(?:[^\n]{1,60} · \d{4}-\d\d-\d\dT\S+|(?:#+\s*)?(?:AI|助手|回复|回答|Assistant|ChatGPT|Claude|DeepSeek|豆包)(?=[:：]|\s*$)[:：]?)/im)
 if(actions){
 const reply=parts.slice(1).join('\n')
 const picked=sentences(reply.replace(/\x60\x60\x60[\s\S]*?\x60\x60\x60/g,'')).filter(t=>t.length>=12&&t.length<=140&&!/^(?:[>|#]|https?)|[？?]$/.test(t)&&/(?:建议你|你可以先|你可以把|可以试试|不妨|先做一个|下次.{1,14}先|从今天开始|具体做法是|第一步[，：]|先用.{1,24}再)/.test(t)&&body.includes(t))
 return [...new Set(picked)].slice(0,3)
 }
 const prompt=parts[0].trim().replace(/^(?:用户|我|user|human|提问|prompt)[:：]\s*/i,'')

 const idea=sentences(prompt).filter(t=>t.length>=10&&t.length<200&&!dependent.test(t)&&!/[?？]$/.test(t)&&/我发现|我认为|我觉得|我在想|我想做|意识到|我观察到|我希望|我打算|我突然想到|本质是|我想把|不如|如果能/.test(t))
 return [...new Set(idea)].filter(t=>body.includes(t))
}
function headline(s){
 const first=s.replace(transition,'').replace(/^[，,：: ]*/,'').replace(/^(?:我想|我希望|我发现|能不能|请你|请问|有个问题|请分别回答以下问题：)/,'')
 return (first.split(/[。；！？?\n]/)[0]||s).slice(0,38)
}
function insight(s,v){
 return sentences(s).map(t=>({t,score:affinity(v,vector(t)).value+(/关键|建议|不妨|核心|可以|应当|优先|本质|因为|试试/.test(t)?4:0)})).sort((a,b)=>b.score-a.score)[0]?.t.slice(0,160)||''
}
export function semanticNotes(n,wide=false){
 if(n.idea||!n.body||n.body.length>80000)return [n]
 const body=n.body.replace(/\r\n?/g,'\n')
 const raw=body.replace(/^[^\n]{1,60} · \d{4}-\d\d-\d\dT\S+\n/,'').replace(/^(?:#+\s*)?(?:用户|我|user|human|提问|prompt)(?:[:：]|\s*\n)\s*/i,'')
 const sep=raw.match(/\n[ \t]*(?:[^\n]{1,60} · \d{4}-\d\d-\d\dT\S+|(?:#{1,6}\s*)?(?:AI|助手|回复|答复|回答|Assistant|ChatGPT|Claude|DeepSeek|豆包)(?=[:：]|\s*$)[:：]?)/im)
 const q=(sep?raw.slice(0,sep.index):raw).trim(),a=sep?raw.slice(sep.index+sep[0].length).trim():''
 if(!q||q.length>5000||/```|~~~|^\s*\||^\s*#{1,6}\s|^\s*\d+[.、)]/m.test(q))return [n]
 const blocks=groups(q,wide)
 if(blocks.length<2||blocks.length>16)return [n]
 const complex=/```|~~~|^\s*\||^\s*#{1,6}\s|^\s*\d+[.、)]/m.test(a)||a.length>5000
 const {answers,reasons,shared,inferred}=complex?pairSections(blocks,a):pair(blocks,a)
 const context=shared.join('\n\n')
 const uncertain=!!a&&(!!inferred||!!context||answers.some(list=>!list.length))||!a&&wide
 if(!wide&&(uncertain||complex))return [n]
 if(wide&&!a&&!blocks.slice(1).every((b,i)=>b.change||ask.test(b.text)||b.v.topics.size))return [n]
 if(!wide&&!a&&!blocks.slice(1).every((b,i)=>b.change||b.v.topics.size&&blocks[i].v.topics.size))return [n]
 const group='semantic:'+(n.audit?.id||n.group||n.source)+':'+n.turn
 return blocks.map(({text,v},i)=>{
 const reply=answers[i].join('\n')
 const keys=[...v.topics].slice(0,3)
 const reason=[...reasons[i]].slice(0,3).join('、')||keys.join('、')||'话题转折'
 const evidence=insight(reply||text,v)
 return {...n,id:i?undefined:n.id,links:i?[]:n.links,turn:i+1,group,cat:undefined,prompt:text,title:headline(text),
 body:reply?text+'\n\n'+reply:text,tags:[...new Set([...keys,...Array.from(text.matchAll(/(?:^|\s)#([\p{L}\d_-]+)/gu),x=>x[1])])],
 idea:{index:i+1,count:blocks.length,round:n.turn||1,context,match:!uncertain,semantic:true,reason,evidence},
 review:uncertain,original:body}
 })
}
