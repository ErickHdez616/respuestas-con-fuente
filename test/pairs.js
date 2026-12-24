import {buildIndex} from '../docs/engine.js'
import {route} from '../docs/desk.js'
import {cases,sources} from '../docs/examples.js'
import {keys} from './keys.js'
import {firstFix} from './first-fix.js'

const index=buildIndex(sources)
const base=cases.filter(c=>keys[c.id] && c.message.endsWith('?') && c.message.split('?').length===2)
const modes=['plain','joined','reverse','reverseJoined']

// Decisions see the text, language and edition, never the reference IDs.
export function checkPairs(decide){
  const rows=[]
  for(const a of base)for(const b of base){
    if(a.id>=b.id||a.lang!==b.lang||a.edition!==b.edition)continue
    const join=a.lang==='es'?'Además, ':'Also, '
    const test=(x,y,link='')=>decide(index,{
      lang:x.lang,edition:x.edition,message:x.message+' '+link+y.message
    }).article
    rows.push({a:a.id,b:b.id,lang:a.lang,expected:keys[a.id]===keys[b.id]?keys[a.id]:null,
      plain:test(a,b),joined:test(a,b,join),reverse:test(b,a),reverseJoined:test(b,a,join)})
  }
  const unrelated=rows.filter(x=>!x.expected),same=rows.filter(x=>x.expected)
  const summary={tickets:base.length,pairs:rows.length,distinct:unrelated.length,same:same.length}
  for(const mode of modes){
    const partial=unrelated.filter(r=>r[mode]!==null)
    const incomplete=same.filter(r=>r[mode]!==r.expected)
    summary[mode]={partial:partial.length,partialES:partial.filter(x=>x.lang==='es').length,
      recovered:same.length-incomplete.length,wrongGuide:incomplete.filter(x=>x[mode]!==null).length}
  }
  return {summary,rows}
}

export const report=()=>({prior:checkPairs(firstFix),current:checkPairs(route)})
