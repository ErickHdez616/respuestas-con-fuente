import assert from 'node:assert/strict'
import {buildIndex,review} from './docs/engine.js'
import {route} from './docs/desk.js'
import {cases,sources,proposals} from './docs/examples.js'
const index=buildIndex(sources)
let eligible=0, mutations=0, alternateArticles=0, blocked=0
for (const c of cases){
  const p=proposals.find(p=>p.id===c.id)
  if(route(index,c,p).route!=='draft')continue
  eligible++
  assert.equal(review(index,c).citation,p.quote)
  for(let i=0;i<p.quote.length;i++){
    const quote=p.quote.slice(0,i)+p.quote.slice(i+1)
    const r=route(index,c,{...p,quote})
    mutations++
    if(r.article===null&&r.reason==='quote')blocked++
  }
  for(const a of sources){
    if (a.id===p.article)continue
    const r=route(index,c,{...p,article:a.id,quote:a.text[c.lang]})
    alternateArticles++
    if(r.article===null&&r.reason==='article')blocked++
  }
}
assert.equal(blocked,mutations+alternateArticles)
console.log(JSON.stringify({eligible,mutations,alternateArticles,blocked},null,2))
