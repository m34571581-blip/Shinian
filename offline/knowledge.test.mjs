import assert from 'node:assert/strict'
import {parseSource,edges} from './knowledge.mjs'
const parse=(text,mode='auto',name='test.md')=>parseSource({text,when:1,name,key:'test'},mode)
for(const [u,a] of [['**我：**','**AI：**'],['### 👤 用户','### 🤖 助手'],['## Prompt:','## Response:'],['**You:**','**ChatGPT:**'],['## User','## Assistant'],['> 用户：','> AI：'],['你说：','ChatGPT 说：'],['【用户】','【助手】']]){
 let text=[u,'温度场',a,'### 试验','问题：这个是例子','~~~','User: 假标记','~~~',u,'回顾',a,'没问题'].join('\n')
 let r=parse(text)
 assert.equal(r.length,2,u);assert.equal(r[0].prompt,'温度场',u);assert.ok(r[0].body.includes('假标记'));assert.equal(r[1].turn,2)
 assert.deepEqual(parse(text,'question').map(x=>x.body),['温度场','回顾'])
}
assert.equal(parse('第一段\n\n第二段').length,2)
assert.equal(parse('## 题一\n内容\n## 题二\n内容').length,2)
assert.equal(parse('1. 苹果\n2. 梨').length,2)
assert.equal(parse('内容一\n---\n内容二').length,2)
assert.equal(parse('a\n\nb','file').length,1)
const c={mapping:{a:{message:{author:{role:'user'},content:{parts:['标题']}}},b:{parent:'a',message:{author:{role:'assistant'},content:{parts:['原文']}}},c:{parent:'b',message:{author:{role:'user'},content:{parts:['新问题']}}},d:{parent:'a',message:{author:{role:'assistant'},content:{parts:['其他分支']}}}},current_node:'c'}
const r=parse(JSON.stringify([c]))
assert.equal(r.length,2);assert.ok(!r[0].body.includes('其他分支'))
assert.equal(parse(JSON.stringify([{chat_messages:[{sender:'human',text:'a'},{sender:'assistant',text:'b'},{sender:'human',text:'c'}]}])).length,2)
assert.equal(parse(JSON.stringify([{id:'1',body:'记录\n\n第二段'}])).length,1)
const test=[{id:'1',title:'A',body:'模型',tags:['论文'],links:[]},{id:'2',title:'B',body:'测试',tags:['论文'],links:[]}]
assert.equal(edges(test)[0].kind,'auto')
test[0].links.push('2');assert.equal(edges(test)[0].kind,'manual')
assert.equal(edges(r.map((n,i)=>({...n,title:n.prompt,links:[],id:String(i)})))[0].kind,'thread')
console.log('PASS')
const auditText=['发言人 消息','助手 回复','助手 回复','提问者 消息'].map((who,i)=>'### 000'+i+'｜2026-01-02T10:00:0'+i+'+08:00｜'+who+'\n\n<!-- BEGIN 000'+i+' id-'+i+' sha256='+'a'.repeat(64)+(i===1||i===2?' reply_to="id-0"':'')+' -->\n正文\n---\n### User\n<!-- END 000'+i+' id-'+i+' -->').join('\n\n')
assert.deepEqual(parse(auditText).map(x=>x.audit.count),[3,1])
assert.equal(parse(auditText,'message').length,4)
assert.equal(parse(auditText,'question').length,2)
assert.throws(()=>parse(auditText.replace('END 0001','END 0009')))

import {uniqueImports,prepareBatch} from './knowledge.mjs'
const saved=[{id:'local',body:'第一条  灵感',title:'手改标题'},{id:'gone',body:'旧记录',trash:true}]
const input=[{id:'a',body:'第一条 灵感',audit:{id:'new'}},{id:'b',body:'第二条',title:'手改标题',links:['a','c']},{id:'c',body:'第二条 '},{body:'旧记录'}]
const delta=uniqueImports(saved,input)
assert.deepEqual(delta.duplicates.map(d=>d.reason),['库中已有','本批重复','回收站已有'])
assert.equal(delta.rows.length,1)
const batch=prepareBatch(saved,delta.rows,delta.aliases)
assert.deepEqual(batch[0].links,['local'])
assert.equal(prepareBatch([...saved,...batch],delta.rows,delta.aliases).length,0)
assert.equal(uniqueImports([],['a\r\nb','a\nb','A\nb','a\nb!'].map(body=>({body}))).rows.length,3)
assert.equal(uniqueImports([],['a\n    b','a\n        b'].map(body=>({body}))).rows.length,2)
assert.equal(uniqueImports(saved,parse('## 新标题\n\n2026-12-16 12:00 · 生活随记 #标签\n\n第一条 灵感\n\n[[#引用]]')).rows.length,0)
console.log('Incremental import PASS')

const sample='请分别回答以下问题：如何读书？如何记笔记；如何复盘？\n回复\n概览\nQ1 读书\t规则\nQ2 笔记\t方法\nQ3 复盘\t步骤\n# Q1：阅读\n1. 选择\n2. 开始\n# Q2：笔记\n```\nQ4：示例\n```\n# Q3：复盘\n回顾\n# 总收口：共同方法\n总结'
const split=parse(sample)
assert.deepEqual(split.map(x=>x.title),['阅读','笔记','复盘'])
assert.ok(split[1].body.startsWith('如何记笔记；')&&!split[1].body.includes('回顾'))
assert.ok(split[2].idea.context.includes('概览')&&split[2].idea.context.includes('共同方法')&&!split[2].body.includes('总收口'))
assert.equal(parse(sample,'turn').length,1)
assert.equal(parse(sample.replaceAll('\n','\\\n')).length,3)
assert.equal(parse('请分别回答以下问题：为什么？如何做？').length,2)
assert.equal(parse('用户：请给我一个方案\nAI：建议分步进行\n1. 准备\n2. 收尾','idea').length,1)
assert.equal(parse(JSON.stringify([{body:sample}])).length,1)
assert.equal(parse(JSON.stringify([{body:sample}]),'idea').length,3)
assert.equal(uniqueImports(split,parse(sample)).rows.length,0)
console.log('Multi-idea PASS')
