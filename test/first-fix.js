import {review,fold} from '../docs/engine.js'

// Original local review after the first two fixes, without model proposals.
export function firstFix(index,ticket){
  const local=review(index,ticket)
  const stop=reason=>({article:null,citation:null,hits:[],route:'handoff',reason})
  if(local.route!=='draft')return local
  const txt=fold(ticket.message)
  if(/\b(?:borr(?:a|ar|e|an|en|o|ando|amos|ado|alo|ala|alos|alas)|remove|removing|purge|erase|wip[eing]+|reembols\w*|reintegro|transfer\w*|anular|desaparec\w*)\b/.test(txt))
    return stop('incident')
  const moreThanOne=(ticket.message.match(/[?]/g)??[]).length>1 || /[.!?]\s*(?:¿\s*)?(?:tambi[eé]n|adem[aá]s|also|by the way|another thing|otra cosa|secondly)\b/i.test(ticket.message)
  if(moreThanOne && /\b(?:tambien|ademas|por otra parte|also|by the way|another thing|as well as|otra cosa|secondly)\b/.test(txt))
    return stop('several')
  return local
}
