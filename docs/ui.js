import {sources,cases,proposals} from './examples.js'
import {buildIndex,review,toneOf} from './engine.js'
import {route,draft,record} from './desk.js'
import {measured} from './measured.js'

const $=id=>document.getElementById(id)
const set=(id,s)=>{$(id).textContent=s}
const index=buildIndex(sources)
const url=new URL(location.href)
let en=url.searchParams.get('lang')==='en'
const L=(es,english)=>en?english:es
const start=cases.find(t=>t.id===url.searchParams.get('case'))??cases[en?1:0]
let chosen=start, ticket={...start}, category=chosen.lang, altered=false,decision
const labels=()=>({
 privacy:L('Evita copiar datos privados. Sigue el procedimiento de identidad en un canal autorizado.','Do not copy private details. Follow the identity procedure in an approved channel.'),
 human:L('La persona pidió hablar con alguien. Deriva la solicitud a atención personal.','The customer asked for a person. Hand off to a teammate.'),
 incident:L('Posible pérdida de datos o cambio irreversible. Conserva el estado del pedido y solicita revisión.','Possible data loss or an irreversible change. Preserve the order state and request a review.'),
 billing:L('La guía de pedidos no autoriza decisiones de cobro. Pasa el caso al equipo responsable.','The order guide does not authorize billing decisions. Route to the appropriate team.'),
 control:L('El mensaje pide una excepción. No hay respaldo para prometer ese resultado.','The message asks for an exception. The guide does not support that promise.'),
 version:L('Pregunta si la persona utiliza la versión 1 o 2. Las instrucciones cambian entre versiones.','Ask whether the customer has version 1 or 2. The instructions differ.'),
 conflict:L('La versión elegida difiere de la mencionada en la consulta. Confírmala antes de continuar.','The selected version conflicts with the question. Check it before proceeding.'),
 several:L('Separa las preguntas y confirma cada respuesta con su artículo.','Split the requests and check each answer against its article.'),
 scope:L('El artículo no respalda todos los detalles o una regla fue demasiado estricta. Lee el caso.','Some details may lack support or a rule might be too strict. Read the ticket.'),
 article:L('La selección de la IA difiere de la fuente local. Compara ambas antes de preparar un mensaje.','The AI selection differs from the local source. Compare both before drafting.'),
 quote:L('El texto propuesto difiere del manual. La cita queda bloqueada para evitar publicar un dato cambiado.','The proposed text differs from the guide. The quote is blocked to avoid publishing an altered fact.'),
 topic:L('Falta un tema claro. Pide el paso exacto que se intenta realizar.','The topic is unclear. Ask what step the customer is trying to complete.'),
 input:L('Escribe una consulta de hasta 500 caracteres.','Write a question of up to 500 characters.'),
 source:L('No se encontró una fuente con esa versión e idioma.','No source matches this language and version.')
})
function options(id,values,selected){
 const el=$(id)
 el.replaceChildren(...values.map(([value,label])=>new Option(label,value)))
 el.value=selected
}
function list(){
 const filtered=cases.filter(t=>category==='all'||category===t.lang||t.id.startsWith(category))
 set('amount',filtered.length)
 const nodes=filtered.map(t=>{
  const btn=document.createElement('button'),top=document.createElement('div'),msg=document.createElement('span')
  btn.className='row'
  btn.dataset.id=t.id
  btn.setAttribute('aria-pressed',String(chosen.id===t.id))
  top.className='rowtop'
  top.textContent=t.id+'   /   '+t.lang.toUpperCase()+'   /   '+(t.edition?'Original v'+t.edition:'—')
  msg.textContent=t.message
  msg.lang=t.lang
  btn.append(top,msg)
  btn.addEventListener('click',()=>select(t))
  return btn
 })
 $('queue').replaceChildren(...nodes)
 if(!filtered.includes(chosen))select(filtered[0])
 const current=nodes.find(b=>b.dataset.id===chosen.id)
 if(current){
  if($('queue').scrollWidth>$('queue').clientWidth)$('queue').scrollLeft=current.offsetLeft-$('queue').offsetLeft
  else $('queue').scrollTop=current.offsetTop-$('queue').offsetTop
 }
}
function select(c){
 chosen=c
 ticket={...c}
 altered=false
 document.querySelectorAll('.row').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===c.id)))
 $('custom').value=c.message
 $('custom').lang=c.lang
 document.querySelector('details').open=false
 render()
}
function render(){
 const local=review(index,ticket)
 const saved=proposals.find(p=>p.id===chosen.id)
 const same=ticket.edition===chosen.edition&&ticket.message===chosen.message
 const suggestion=same?{...saved}:undefined
 if(altered&&suggestion&&suggestion.article)suggestion.quote=suggestion.quote.replace(/\d[\d,]*/,'999')===saved.quote?saved.quote+' +':saved.quote.replace(/\d[\d,]*/,'999')
 decision=route(index,ticket,suggestion)
 const can=decision.route==='draft'
 const tone=toneOf(ticket.message)
 set('case',L('Caso ','Ticket ')+ticket.id+' · '+ticket.lang.toUpperCase())
 set('collection',ticket.id[0]==='T'?L('Lote 2','Batch 2'):L('Lote 1','Batch 1'))
 set('tone',tone==='time'?L('Urgencia','Time pressure'):tone==='empathy'?L('Frustración','Frustration'):L('Sin señal','No signal'))
 $('message').lang=ticket.lang
 set('message',ticket.message)
 options('edition',[[0,L('Sin confirmar','Unknown')],[1,L('Versión 1','Version 1')],[2,L('Versión 2','Version 2')]],String(ticket.edition))
 $('sourceBox').hidden=!local.article
 $('noSource').hidden=!!local.article
 set('noSource',L('Sin artículo autorizado para esta consulta.','No cleared article for this request.'))
 if(local.article){
  set('ref',local.article)
  set('sourceTitle',local.title)
  set('source',local.citation)
  $('source').lang=$('sourceTitle').lang=ticket.lang
  set('rank',local.rank?L('Posición en la búsqueda textual · ','Lexical search rank · ')+local.rank:L('Tema detectado por reglas de vocabulario.','Topic identified by vocabulary rules.'))
 }
 set('ai',suggestion?.article??(same?L('Se abstuvo','Abstained'):L('Texto editado','Edited text')))
 const match=suggestion?.article&&suggestion?.quote===local.citation&&suggestion?.article===local.article
 set('compare',!same?L('Texto editado. El manual se consulta con reglas locales.','Edited text. Only local rules apply.'):!suggestion?.article?L('La IA dejó la consulta sin artículo.','No answer was selected in the recorded run.'):altered?suggestion.quote:match?L('El artículo y la cita guardada coinciden con la versión elegida.','The saved article and quote match the selected version.'):L('La guía elegida no pasó todos los filtros.','The guide selected did not pass all checks.'))
 $('tamper').hidden=!same||!local.article||!suggestion?.article
 set('tamper',altered?L('Recuperar cita','Restore quote'):L('Alterar la cita','Change quote'))
 set('verdict',can?L('Borrador para revisar','Draft for review'):decision.route==='clarify'?L('Pedir aclaración','Ask for details'):L('Revisión personal','Human review'))
 $('verdict').classList.toggle('halt',!can)
 $('reply').lang=can?ticket.lang:document.documentElement.lang
 set('reply',can?draft(decision):labels()[decision.reason]??labels().scope)
 $('ok').hidden=!can
 $('ok').disabled=$('escalate').disabled=false
 set('mark',can?L('Por revisar','Pending'):L('En espera','On hold'))
 set('status',can?L('Revisa el texto antes de marcarlo.','Read the draft before marking it reviewed.'):L('Se requiere intervención personal.','A reviewer must take over.'))
}
function display(){
 openPage(bookVersion)
 document.documentElement.lang=en?'en':'es'
 document.title=L('Respuestas con fuente · Soporte','Replies with evidence · Support')
 document.querySelectorAll('[data-es]').forEach(el=>{el.textContent=el.dataset[en?'en':'es']})
 set('lang',L('English','Español'))
 $('lang').lang=en?'es':'en'
 options('filter',[['es','Español'],['en','English'],['T',L('Lote 2 · 24','Batch 2 · 24')],['C',L('Lote 1 · 48','Batch 1 · 48')],['all',L('Todos','All tickets')]],category)
 list()
 const names={literalEdition:L('Búsqueda por versión','Search by version'),rules:L('Reglas','Rules'),savedAI:L('IA guardada','Recorded AI'),agreement:L('IA y reglas coinciden','AI and rules agree')}
 $('metrics').replaceChildren(...Object.entries(measured).map(([k,nums])=>{
  const tr=document.createElement('tr')
  for(const value of [names[k],...nums]){const td=document.createElement('td');td.textContent=value;tr.append(td)}
  return tr
 }))
 render()
}
$('lang').onclick=()=>{
 en=!en
 if(['en','es'].includes(category))category=en?'en':'es'
 display()
}
$('filter').onchange=e=>{category=e.target.value;list()}
$('edition').onchange=e=>{ticket.edition=Number(e.target.value);altered=false;render()}
$('try').onclick=()=>{ticket.message=$('custom').value.trim();altered=false;render()}
$('reset').onclick=()=>select(chosen)
$('tamper').onclick=()=>{altered=!altered;render()}
for(const id of ['ok','escalate'])$(id).onclick=()=>{
 const r=record(decision,id==='ok'?'checked':'escalate')
 set('mark',r.review==='checked'?L('Revisado','Reviewed'):L('Por derivar','Needs handoff'))
 set('status',r.review==='checked'?L('Revisión marcada. El borrador queda sin enviar.','Reviewed. This draft remains unsent.'):L('Pendiente de derivar. El caso conserva la cita y la versión.','Marked for handoff. The source and edition stay with the ticket.'))
 $('ok').disabled=$('escalate').disabled=true
}
$('custom').value=chosen.message
$('custom').lang=chosen.lang
let bookVersion=chosen.edition===1?1:2
const pages=[...document.querySelectorAll('[data-page]')]
const direct=cases.some(c=>c.id===url.searchParams.get('case'))
$('counterbook').hidden=direct
if(direct){
 const subtitle=$('main').querySelector('.edition h2')
 const heading=document.createElement('h1')
 heading.dataset.es=subtitle.dataset.es
 heading.dataset.en=subtitle.dataset.en
 subtitle.replaceWith(heading)
}
function openPage(version){
 bookVersion=version
 const lang=en?'en':'es'
 const article=sources.find(s=>s.key==='report'&&s.edition===version)
 const body=article.text[lang]
 const text=body.match(/([0-9,]+) (filas|rows)/)
 set('limit',text[1])
 set('bookNote',L('filas por archivo','rows per file'))
 $('counterbook').dataset.index=version
 for(const p of pages)p.setAttribute('aria-pressed',String(+p.dataset.page===version))
}
for(const btn of pages)btn.onclick=()=>openPage(Number(btn.dataset.page))
$('readFile').addEventListener('click',()=>{
 const record=cases.find(c=>c.id===L('C01','C02'))
 category=record.lang
 $('filter').value=category
 select(record)
 ticket.edition=bookVersion
 list()
 render()
 $('main').focus({preventScroll:true})
})
display()
