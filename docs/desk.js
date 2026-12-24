import {review,crossCheck,fold} from './engine.js'

// One draft can draw from a single guide. Every separate question must
// support that guide. This is a vocabulary check, not semantic entailment.
function covers(index,ticket,candidate){
  const message=ticket.message.normalize('NFKC')
  let units=message.split(/[?]+|[.!]\s+(?=(?:¿\s*)?(?:tambi[eé]n|adem[aá]s|por otra parte|also|by the way|another thing|otra cosa|secondly)\b)/i)
    .map(x=>x.trim()).filter(x=>fold(x))
  // Do not treat a trailing salutation as another task.
  if(units.length>1&&/^(?:gracias|muchas gracias|thanks|thank you)$/.test(fold(units.at(-1))))units.pop()
  // Some compound requests share one question mark. Split only common
  // action verbs. This intentionally leaves other phrasing for a person.
  units=units.flatMap(unit=>unit.split(/\s+(?:and|y)\s+(?=(?:(?:how (?:do|can) i|c[oó]mo (?:puedo|hago para))\s+)?(?:change|edit|stop|pause|add|turn|set|move|download|upload|export|update|make|invite|enable|disable|adjust|cambi(?:ar|o)|edit(?:ar|o)|modific(?:ar|o)|deten(?:er|go)|paus(?:ar|o)|mov(?:er|emos)|descarg(?:ar|o)|sub(?:ir|o)|export(?:ar|o)|agreg(?:ar|o)|actualiz(?:ar|o)|activ(?:ar|o)|desactiv(?:ar|o)|cre(?:ar|o))\b)/i))
  if(units.length<2)return true
  for(const fragment of units){
    let result=review(index,{...ticket,message:fragment})
    if(result.article===candidate)continue
    // An explicit outage can supply context for saving / viewing orders.
    // It cannot authorize a second topic or defeat an earlier veto.
    if(result.reason!=='topic'||!candidate.startsWith('offline-'))return false
    const text=fold(fragment)
    const outage=ticket.lang==='es'
      ? /\b(?:se (?:nos |me )?fue (?:el internet|la red|el wifi)|(?:red|internet|wifi) (?:no funciona|se cayo))\b/.test(text)
        && /\b(?:guard\w*|pedidos? a medias|consult\w*|borradores?)\b/.test(text)
      : /\b(?:wifi|internet|network|connection) (?:is down|went down|is out)\b/.test(text)
        && /\b(?:sav(?:e|ing)|view|drafts?|see)\b/.test(text)
    if(!outage)return false
    const hint=ticket.lang==='es'?' sin red':' offline'
    result=review(index,{...ticket,message:fragment+hint})
    if(result.article!==candidate)return false
  }
  return true
}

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
  if(!covers(index,ticket,local.article))return stop('several')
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
