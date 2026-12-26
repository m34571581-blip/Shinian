import assert from 'node:assert/strict'
const {parseSource}=await import(process.argv[2]||'./knowledge.mjs')
// Each tuple contains manually marked source spans, paired with their reply spans in intended order.
const cases=[
[['为什么比赛要规定每队的人数？','我还想知道公司周末怎么判定打卡。'],['足球规则经过多年演变。','加班考勤可以按签到和签退的顺序判断。']],
[['面试前怎么讲项目经历？','读书笔记怎么定期回顾？'],['求职时用结果说明贡献。','阅读摘录可以按周复习。']],
[['我想给相册做自动分类。','另外想给家里设计一个每周菜谱。'],['照片可以按拍摄地聚类。','菜单可以按食材安排。']],
[['桥梁温度怎么采样？','还有一件事，简历长度要控制吗？'],['温度样本需要覆盖四季。','简历突出与岗位相关的项目。']],
[['怎么降低订阅流失？','周末如何安排跑步训练？'],['续费前给用户展示使用成果。','跑步先安排轻松跑。']],
[['为何原型总出现重复功能？','我又想到一个问题，怎样提高论文图表的可读性？'],['在需求评审前检查现有功能。','图表可以减少颜色种类。']],
[['我发现书摘一直没有机会重读。','我想把会议纪要自动转成待办。'],['为读书安排固定时间。','会议结束后提取责任人。']],
[['我想做个跨设备同步的便签。','另外，考虑给植物装自动浇水。'],['笔记同步要解决冲突。','根据土壤湿度控制灌溉。']],
[['为什么地铁站发免费报纸？','企业培训怎么验证效果？','我还想给旧照片做备份。'],['报纸有广告收入。','培训后可以用真实任务考核。','照片保留两份副本。']],
[['能否用录音整理课堂内容？','能否让手机识别冰箱里过期的食物？'],['语音转写后按课程复习。','根据食品保质期提醒。']],
[['做产品时如何防止功能重叠？','如何让设计师和前端提前对齐场景？'],['用功能清单查重。','设计师和前端一起走查交互。']],
[['如何在阳台种番茄？','要不要把游泳加入晨练？'],['番茄需要充足日照。','游泳可以从短距离开始。']],
[['为什么周末打卡和工作日不一样？跨天加班又如何判断？'],['考勤系统需要处理跨天状态。']],
[['我想给笔记加标签。这样以后找起来更快。'],['先控制标签数量。']],
[['怎么写摘要？摘要需要多少字？有哪些注意事项？'],['摘要要交代研究方法和结果。']],
[['我想找实习，但不知道怎样修改简历。'],['简历要围绕岗位要求。']],
[['为什么要给桥梁安装传感器？如果传感器坏了怎么办？'],['传感器需要定期检查。']],
[['论文图例太小了。可以增大图例的字号吗？'],['可以调整图例。']],
[['如何备份笔记？'],['首先导出文件。然后复制到另一个设备。最后验证恢复。']],
[['我想做个运动记录工具，能同时记录跑步和游泳。'],['同一条运动记录可以附带不同项目。']]
]
let right=0,exact=0,total=0,found=0,single=0,reverse=0
for(const [i,[q,a]] of cases.entries()){
 const text='用户：'+q.join('')+'\nAI：'+[...a].reverse().join('')
 const out=parseSource({name:'test.txt',key:'case'+i,text},process.argv[2]?'auto':'semantic')
 const hits=q.filter((x,j)=>out.some(r=>r.body.includes(x)&&r.body.includes(a[j])&&q.every((z,k)=>k===j||!r.body.includes(z))&&a.every((z,k)=>k===j||!r.body.includes(z)))).length
 const ok=out.length===q.length&&hits===q.length
 if(!ok)console.log('case',i+1,'expected',q.length,'got',out.length,'matched',hits)
 exact+=+ok;right+=hits;found+=out.length;total+=q.length
 if(q.length===1)single+=+ok;else reverse+=+ok
}
console.log({exact,right,total,found,single,reverse})
if(!process.argv[2])assert.ok(exact>=15&&single===8)
if(!process.argv[2]){
const text='用户：我发现夜间散步后，入睡比以前更容易。\nAI：我认为应该记录入睡时间。建议你连续七天写下睡眠变化。'
const quotes=parseSource({name:'a.md',text},'quotes')
const actions=parseSource({name:'a.md',text},'actions')
assert.equal(quotes.length,1)
assert.equal(actions.length,1)
assert.ok(quotes[0].body.startsWith('我发现')&&actions[0].body.startsWith('建议你'))
assert.ok([...actions,...quotes].every(r=>r.review&&text.includes(r.body)))
const unsure=parseSource({name:'a.md',text:'用户：如何整理相册？怎样安排晨练？\nAI：都需要坚持。'},'semantic')
assert.equal(unsure.length,2)
assert.ok(unsure.every(n=>n.review&&n.idea.context.includes('都需要坚持')))
}
