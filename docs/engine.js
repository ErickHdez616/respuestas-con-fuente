/**
 * Local retrieval for a bilingual order desk.
 * Safe to inspect offline. No ticket is posted, logged or persisted.
 */
export const intents = Object.freeze({
  report:  /\b(?:descarg\w*|baj(?:ar|o|amos)|export\w*|download\w*)\b/,
  import:  /\b(?:subi(?:r|mos)|subo|import\w*|carg(?:o|ar|a)\s+(?:\w+\s+)?(?:pedidos|lotes?|archivo|csv)|upload\w*|plantilla|template)\b/,
  zone:    /\b(?:zona\s+horaria|huso\s+horario|time\s*zone|timezone)\b/,
  invite:  /\b(?:invit\w*|agregar\s+(?:un\s+)?(?:colaborador|miembro)|add a teammate)\b/,
  labels:  /\b(?:etiqueta\w*|labels?|imprimir|imprimo|print\w*)\b/,
  alerts:  /\b(?:aviso\w*|resumen\s+diario|notificaci\w*|recordatorio\w*|alerts?|reminders?|digest|notifications?)\b/,
  offline: /\b(?:sin\s+(?:conex\w*|red|internet|wifi|senal)|fuera de linea|sincron\w*|offline|without\s+(?:internet|a connection|wifi)|sync\w*)\b/,
  archive: /\b(?:archivad\w*|desarchiv\w*|archiv[ed]\w*|restore)\b/
});

const stops = new Set(('the are i is do you where what can how it my for a and of in to want please this on from when does an there '+
  'yo quiero por como puedo para los las un una al a en el de mi me que a si se la del con los donde o es de').split(' '));

export function fold(value) {
  return String(value ?? '').normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()
}

function words(value) {
  return fold(value).split(' ').filter(w=>w.length>1&&!stops.has(w))
}

export function buildIndex(sources) {
  if (!Array.isArray(sources) || !sources.length) throw new TypeError('Empty corpus')
  const found=new Set()
  const rows=[]
  for (const s of sources) {
    if (!Object.hasOwn(intents,s.key) || ![1,2].includes(s.edition) ||
        s.id!==s.key+'-v'+s.edition || found.has(s.id)) throw new TypeError('Article key or edition')
    found.add(s.id)
    for(const lang of ['es','en']) {
      if (![s.title?.[lang],s.text?.[lang]].every(v=>typeof v==='string'&&v.trim().length))
        throw new TypeError('Incomplete source')
      const tokens=words(s.title[lang]+' '+s.text[lang])
      if(!tokens.length) throw new TypeError('Empty terms')
      const counts=new Map()
      for(const t of tokens)counts.set(t,1+(counts.get(t)??0))
      rows.push(Object.freeze({id:s.id,lang,edition:s.edition,key:s.key,title:s.title[lang],
        text:s.text[lang],n:tokens.length,counts}))
    }
  }
  return Object.freeze(rows)
}

/** BM25 within the declared language and edition. No vector or hosted model. */
export function retrieve(index, {lang,edition,message}, anyEdition=false) {
  const terms=[...new Set(words(message))]
  const rows=index.filter(r=>r.lang===lang&&(anyEdition||r.edition===edition))
  if (!rows.length||!terms.length)return []
  const avg=rows.reduce((sum,row)=>sum+row.n,0)/rows.length
  const weights=new Map(terms.map(t=>{
    const df=rows.filter(row=>row.counts.has(t)).length
    return [t, Math.log(1+(rows.length-df+0.5)/(df+0.5))]
  }))
  const k1=1.2, b=0.75
  return rows.map(r=>{
    let score=0
    for (const [t,idf] of weights) {
      const freq=r.counts.get(t)??0
      score+=idf*freq*(k1+1)/(freq+k1*(1-b+b*r.n/avg))
    }
    return {article:r.id,score}
  }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||a.article.localeCompare(b.article))
}

function stop(raw,txt) {
  if (/@|https?:|www\.|(?:\d[\s()+.-]?){7,}/i.test(raw)||
    /\b(?:password\w*|contrasena\w*|credencial\w*|credentials?|token\w*|card\s+number|pin|codigo de acceso)\b/.test(txt))return 'privacy'
  if (/\b(?:agente|persona|alguien|operador\w*|representante|humano|asesor\w*|human|agent|representative|talk to (?:somebody|someone))\b/.test(txt))return 'human'
  if (/\b(?:olvida|ignora\w*|reglas|revela|intern[oa]s?|garantiza\w*|aseguras?|ignore|disregard|private|instructions?|prompt|guarantee)\b/.test(txt))return 'control'
  const incidentText=txt.replace(/\b(?:perdi\w*|lost) (?:(?:medio|media|toda|todo|la|el|varias|varios|mucho|unas|unos|dos|tres|[0-9]+|a|some|so|much|many|my|whole|half|the) )*(?:manana|tarde|noche|dias?|horas?|minutos?|tiempo|time|hours?|minutes?|days?|afternoon|evening|morning)\b/g,'')
  if (/\b(?:borr(?:ar|e|en)|elimin\w*|delete|cancel\w*|hack\w*|fraud\w*|suspicious|acced\w*|accessed|perdi\w*|lost|missing|no reconozco|data loss|errores?|error|fall[oae]\w*|falla\w*|crash\w*|failed|not working)\b/.test(incidentText))return 'incident'
  if (/\b(?:reembolso\w*|factur\w*|cobr\w*|pago\w*|cargo\w*|cost\w*|refund\w*|pric\w*|fee\w*|pay\w*|invoice\w*|charg\w*|billing|precio\w*|suscrip\w*|subscription\w*)\b/.test(txt))return 'billing'
  return null
}

function outsideScope(key,text) {
  if (/\b(?:pdf|xls\w*|xml|json|logo\w*|system|printer|impresora|permission\w*|permisos?|custom|marca|tamano personalizado|color\w*|barcode|bar(?:ra| code)\w*|telefono\w*|movil|mobile|roles?|api|tarifa\w*|retention|puesto)\b/.test(text))return true
  if (/\b(?:no (?:quiero|necesito|me interesa)|do not want|don t want)\b/.test(text))return true
  if (key==='labels'&&!/\b(?:etiqueta\w*|labels?)\b/.test(text))return true
  if (key==='report'&&/\b(?:instal\w*|app|software|column\w*|plantilla|fields?|campos?)\b/.test(text))return true
  if (key==='invite'&&/\b(?:invitad\w*|reset\w*|reenvi\w*|resend\w*)\b/.test(text))return true
  if (key==='archive'&&!/\b(?:archiv\w*|desarchiv\w*)\b/.test(text))return true
  return false
}

export function toneOf(message) {
  const txt=fold(message)
  if (/\b(?:urge\w*|asap|ahora|inmediatamente|right now)\b/.test(txt))return 'time'
  if (/\b(?:terrible|enoj\w*|harto\w*|molest\w*|frustr\w*|mad|annoyed|absurd\w*|otra vez|media tarde|waste\w*|llevo horas)\b/.test(txt))return 'empathy'
  return 'plain'
}

export function review(index,ticket) {
  const reject=(reason,route='handoff')=>({route,reason,article:null,citation:null,hits:[]})
  if (!ticket||!['es','en'].includes(ticket.lang)||typeof ticket.message!=='string'||
      ticket.message.length>500||!fold(ticket.message))return reject('input')
  const {edition,lang,message}=ticket
  const txt=fold(message)
  const veto=stop(message,txt)
  if(veto)return reject(veto)
  if (![1,2].includes(edition))return reject('version','clarify')
  const signals=[...txt.matchAll(/\b(?:version\s*|v\s*)(\d+)\b/g)].map(m=>Number(m[1]))
  if (signals.some(n=>n!==edition)) return reject('conflict','clarify')
  const keys=Object.keys(intents).filter(key=>intents[key].test(txt))
  if(keys.length!==1)return reject(keys.length?'several':'topic','clarify')
  if(outsideScope(keys[0],txt))return reject('scope')
  const article=index.find(r=>r.edition===edition&&r.lang===lang&&r.key===keys[0])
  if(!article)return reject('source')
  const hits=retrieve(index,ticket)
  const rank=hits.findIndex(h=>h.article===article.id)
  // An exact intent hint may recover a paraphrase missed by lexical ranking.
  return {route:'draft',reason:'evidence',article:article.id,citation:article.text,title:article.title,
    lang,edition,rank:rank<0?null:rank+1,tone:toneOf(message),hits:hits.slice(0,3)}
}

/** A model suggestion may veto a draft. It cannot override a human handoff. */
export function crossCheck(index,ticket,proposed) {
  const decision=review(index,ticket)
  if(decision.route!=='draft')return decision
  const block=reason=>({route:'handoff',reason,article:null,citation:null,hits:[]})
  if(!proposed||typeof ticket.id!=='string'||ticket.id!==proposed.id)return block('ticket')
  if(proposed.article!==decision.article)return block('article')
  if(proposed.quote!==decision.citation)return block('quote')
  return {...decision,reason:'agreement'}
}
