import assert from 'node:assert/strict'
import {chronology,filterTime,voice,bridge,highlights,contrast} from './history.mjs'
import {prepareBatch,uniqueImports} from './knowledge.mjs'
const note=(i,body,extra={})=>({id:'n'+i,title:'记录'+i,body,links:[],tags:[],created:Date.UTC(2026,2,i+1),...extra})
const a=note(1,'用户：我觉得 AI 能提高工作效率。\nAI：建议明天找工作。')
const b=note(2,'我发现 AI 还需要独立思考。',{links:[a.id],trace:{base:a.id,kind:'修正',topic:'AI 与工作方式'}})
const c=note(3,'A · 2026-05-01T10:00:00+08:00\n原型如何设计？\n\nB · 2026-05-01T10:01:30+08:00\n应该面试。')
assert.equal(voice(a),'我觉得 AI 能提高工作效率。')
assert.equal(voice(c),'原型如何设计？')
assert.equal(voice({...c,tags:['AI 建议']}),'')
const m=chronology([c,b,a,note(5,'面试',{trash:true}),note(6,'问题',{audit:{role:'assistant'}})])
assert.deepEqual(m.rows.map(r=>r.id),['n1','n2','n3'])
assert.deepEqual(filterTime(m,'AI 与工作方式','','').map(r=>r.id),['n1','n2'])
assert.equal(filterTime(m,'','面试','').length,0)
assert.match(bridge(m.rows[0],m.rows[1]),/已关联/)
assert.deepEqual(contrast(m.rows[0],m.rows[1],'AI 与工作方式').map(x=>x[0]),['工作效率','独立思考'])
const items=chronology(Array.from({length:15},(_,i)=>note(i,'每周写下第'+i+'条想法'))).rows
const h=highlights(items)
assert.equal(h.length,5);assert.equal(h[0],items[0]);assert.equal(h.at(-1),items.at(-1))
const d=uniqueImports([],[a,b])
const batch=prepareBatch([],d.rows,d.aliases)
assert.equal(batch[1].trace.base,batch[0].id)
assert.equal(batch[1].links[0],batch[0].id)
console.log('History PASS')
