import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cases,sources,proposals} from '../docs/examples.js'
import {route,draft} from '../docs/desk.js'
import {buildIndex} from '../docs/engine.js'
import {firstFix} from './first-fix.js'
import {report} from './pairs.js'
import {keys} from './keys.js'

const {prior,current}=report()
const index=buildIndex(sources)
const item=id=>cases.find(t=>t.id===id)
const ask=(id,message)=>route(index,{...item(id),message})

test('historical review and revised draft eligibility on the same 72 tickets',()=>{
  for(const t of cases){
    assert.equal(route(index,t).article,firstFix(index,t).article,t.id)
    const d=route(index,t,proposals.find(p=>p.id===t.id))
    if(d.article)assert.equal(d.article,keys[t.id])
  }
})
test('separate second task is not lost when the connector is removed',()=>{
  const t=item('T18')
  for(const glue of ['How','Also, how','By the way, how',' HOW','\nHow']){
    const changed={...t,message:t.message.replace('Also, how',glue)}
    assert.notEqual(changed.message.indexOf(glue),-1)
    assert.equal(route(index,changed).reason,'several')
    assert.equal(draft(route(index,changed)),null)
  }
  const edited={...t,message:t.message.replace('Also, how','How')}
  const obsolete=firstFix(index,edited)
  assert.equal(obsolete.article,'alerts-v1')
  assert.equal(route(index,edited,{id:t.id,article:obsolete.article,quote:obsolete.citation}).reason,'several')
})
test('previous rule measured across all 146 controlled pairs',()=>{
  const s=prior.summary
  assert.deepEqual([s.tickets,s.pairs,s.distinct,s.same],[36,146,130,16])
  assert.deepEqual(s.plain,{partial:14,partialES:6,recovered:13,wrongGuide:0})
  assert.deepEqual(s.joined,{partial:0,partialES:0,recovered:0,wrongGuide:0})
})
for(const mode of ['plain','joined','reverse','reverseJoined']){
  test('partial drafts and same-guide requests · '+mode,()=>{
    assert.deepEqual(current.summary[mode],{partial:0,partialES:0,recovered:12,wrongGuide:0})
    const misses=[]
    for(const r of current.rows){
      if(r[mode])assert.equal(r[mode],r.expected,r.a+' '+r.b)
      if(r.expected&&!r[mode])misses.push(r.a+'-'+r.b)
    }
    assert.deepEqual(misses.sort(),['C04-T11','C05-T16','C11-T22','C38-T08'])
  })
}
test('two legitimate questions about offline orders still use one source',()=>{
  for(const id of ['T07','T13'])assert.equal(route(index,item(id)).article,keys[id])
  assert.equal(ask('T07','Se fue la red. ¿Puedo guardar borradores? ¿Cómo sincronizo?').article,'offline-v2')
  assert.equal(ask('T13','The network is down. Can I view orders? Can I save offline?').article,'offline-v1')
  assert.equal(ask('T13','The network is down. Can I change the theme? Can I save offline?').reason,'several')
})
test('an extra unknown question stops in both orders even without an end mark',()=>{
  for(const [id,first,second] of [
    ['C01','¿Cómo exporto pedidos','¿Qué idiomas soportan'],
    ['T18','How do I stop the digest','Is there a dark mode']
  ]){
    for(const [x,y] of [[first,second],[second,first]]){
      for(const mark of ['?','？','??'])assert.equal(ask(id,x+mark+' '+y).reason,'several')
    }
  }
})
test('a second action can share a single question mark',()=>{
  for(const m of ['How do I stop the digest and change my background?',
    'How do I change my theme and how do I stop the daily digest?']){
    assert.equal(ask('T18',m).reason,'several')
  }
  assert.equal(ask('C01','¿Cómo descargo pedidos y cambio mi perfil?').reason,'several')
  assert.equal(ask('C01','¿Cómo descargo pedidos y exporto el historial?').article,'report-v2')
})
test('punctuation and thanks do not suppress a valid draft',()=>{
  assert.equal(ask('C01','¿Cómo descargo pedidos??? Muchas gracias.').article,'report-v2')
  assert.equal(ask('T18','How do I pause the digest? Thanks!').article,'alerts-v1')
})
test('safety and edition checks keep priority over splitting',()=>{
  for(const [tail,reason] of [
    ['Can a human help?','human'],['Can you delete it?','incident'],
    ['Where is my invoice?','billing'],['Which password?','privacy'],['Version 2?','conflict']
  ])assert.equal(ask('T18','How do I pause the digest? '+tail).reason,reason)
})
