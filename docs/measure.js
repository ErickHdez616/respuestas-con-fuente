import {buildIndex,retrieve,review,crossCheck} from './engine.js'

function count(cases,key,choose) {
  let supported=0, correct=0, wrong=0, incorrectTopic=0, withheld=0, correctStop=0
  const disagreements=[]
  for(const ticket of cases) {
    const expected=key[ticket.id], chosen=choose(ticket)
    if(expected)supported++
    if(chosen&&chosen===expected)correct++
    else if(chosen){
      wrong++
      if(expected)incorrectTopic++
    }else if(expected)withheld++
    else correctStop++
    if(chosen!==expected)disagreements.push(ticket.id)
  }
  return {n:cases.length,supported,correct,wrong,incorrectTopic,withheld,correctStop,
    precision:correct+wrong?correct/(correct+wrong):null,
    recall:supported?correct/supported:null,disagreements}
}

export function evaluate(sources,cases,key,proposals) {
  const index=buildIndex(sources)
  const model=new Map(proposals.map(p=>[p.id,p]))
  const ids=new Set(cases.map(c=>c.id))
  if(ids.size!==cases.length||proposals.length!==cases.length||model.size!==ids.size||
     Object.keys(key).length!==ids.size)throw new Error('Mismatched sets')
  for(const t of cases){
    if(!model.has(t.id)||!Object.hasOwn(key,t.id))throw new Error('Missing case')
    if(key[t.id]!==null&&!index.some(a=>a.id===key[t.id]&&a.edition===t.edition&&a.lang===t.lang))
      throw new Error('Unsupported key')
  }
  const stats=f=>count(cases,key,f)
  const where=cases.filter(t=>key[t.id])
  const hitAt=k=>where.filter(t=>retrieve(index,t).slice(0,k).some(h=>h.article===key[t.id])).length
  return {
    rank:{eligible:where.length,at1:hitAt(1),at3:hitAt(3)},
    literalAll:stats(t=>retrieve(index,t,true)[0]?.article??null),
    literalEdition:stats(t=>retrieve(index,t)[0]?.article??null),
    rules:stats(t=>review(index,t).article),
    savedAI:stats(t=>model.get(t.id).article),
    agreement:stats(t=>crossCheck(index,t,model.get(t.id)).article)
  }
}
