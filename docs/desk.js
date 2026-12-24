import {review,crossCheck,fold} from './engine.js'

/**
 * Corrections after the first evaluation. Benchmarks call the frozen engine.
 * A reviewed draft is not a sent reply. This app implements no sending step.
 */
export function route(index,ticket,proposed=undefined){
  const local=review(index,ticket)
  const stop=reason=>({article:null,citation:null,hits:[],route:'handoff',reason})
  if(local.route!=='draft')return local
  const txt=fold(ticket.message)
  if(/\b(?:borr(?:a|ar|e|an|en|o|ando|amos|ado|alo|ala|alos|alas)|remove|removing|purge|erase|wip[eing]+|reembols\w*|reintegro|transfer\w*|anular|desaparec\w*)\b/.test(txt))
    return stop('incident')
  const moreThanOne=(ticket.message.match(/[?]/g)??[]).length>1 || /[.!?]\s*(?:¿\s*)?(?:tambi[eé]n|adem[aá]s|also|by the way|another thing|otra cosa|secondly)\b/i.test(ticket.message)
  if(moreThanOne && /\b(?:tambien|ademas|por otra parte|also|by the way|another thing|as well as|otra cosa|secondly)\b/.test(txt))
    return stop('several')
  if(proposed!==undefined){
    const allowed=['article','id','quote']
    if(!proposed||Object.keys(proposed).sort().join('|')!==allowed.join('|'))return stop('quote')
    return crossCheck(index,ticket,proposed)
  }
  return local
}

export function draft(result) {
  if(result.route!=='draft')return null
  const en=result.lang==='en'
  const open={
    empathy:en?'I’m sorry this took so long.':'Lamento que te haya tomado tanto tiempo.',
    time:en?'I understand you need this soon.':'Entiendo que te urge.',
    plain:en?'Thanks for checking.':'Gracias por preguntar.'
  }[result.tone]
  const rows=/^(report|import)-/.test(result.article)
  const caveat=rows?(en?'The limit counts rows, which may differ from the number of orders.':'El límite cuenta filas. Un pedido puede ocupar más de una.'):''
  return [open,result.citation,caveat].filter(Boolean).join(' ')
}

export function record(result,choice){
  if(!['escalate','checked'].includes(choice))throw new TypeError('Unknown action')
  if(result.route!=='draft'&&choice==='checked')throw new Error('Missing evidence')
  return Object.freeze({review:choice,article:result.article,reason:result.reason,sent:false})
}
