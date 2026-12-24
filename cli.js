import {sources,cases,proposals} from './docs/examples.js'
import {buildIndex,review,crossCheck} from './docs/engine.js'
import {evaluate} from './docs/measure.js'
import {keys} from './test/keys.js'

const [command,...args]=process.argv.slice(2)
if (command==='case'&&args.length===1){
  const ticket=cases.find(t=>t.id===args[0])
  if(!ticket)throw new Error('Expected a case such as C01 or T01')
  const model=proposals.find(p=>p.id===ticket.id)
  const index=buildIndex(sources)
  console.log(JSON.stringify({ticket,model,local:review(index,ticket),agreement:crossCheck(index,ticket,model)},null,2))
}else if(command==='score'&&!args.length){
  const result={}
  for(const prefix of ['C','T']){
    const selected=cases.filter(t=>t.id.startsWith(prefix))
    const ps=proposals.filter(t=>t.id.startsWith(prefix))
    const reference=Object.fromEntries(selected.map(t=>[t.id,keys[t.id]]))
    result[prefix]=evaluate(sources,selected,reference,ps)
  }
  console.log(JSON.stringify(result,null,2))
}else{
  console.error('Use node cli.js score or node cli.js case C01')
  process.exitCode=2
}
