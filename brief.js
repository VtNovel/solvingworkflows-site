const form=document.querySelector('#brief-form'), {type:kind,mission,goal}=form.elements
const statusLine=form.querySelector('[role=status]')
function sync(){
 mission.disabled=mission.parentElement.hidden=kind.value!=='Nonprofit'
 statusLine.textContent=''
}
form.hidden=false
sync()
kind.onchange=sync
// /consultation-brief/?type=nonprofit preselects a nonprofit brief
if(new URLSearchParams(location.search).get('type')==='nonprofit'){kind.selectedIndex=1;sync()}
form.onreset=()=>{const selected=kind.selectedIndex;queueMicrotask(()=>{kind.selectedIndex=selected;goal.setCustomValidity('');sync()})}
form.oninput=()=>{goal.setCustomValidity('');statusLine.textContent=''}
let lastSent=''
function mailLink(text,label){
 const m=document.createElement('a')
 m.href='mailto:'+form.dataset.mailto+'?subject='+encodeURIComponent(form.dataset.subject)+'&body='+encodeURIComponent(text.slice(0,1800))
 m.textContent=label
 return m
}
form.onsubmit=async e=>{
 e.preventDefault()
 if(!goal.value.trim()){goal.setCustomValidity('Describe a challenge or goal.');goal.reportValidity();return}
 const brand=document.querySelector('.brand').textContent.trim(),lines=['Consultation brief | '+brand]
 for(const input of form.querySelectorAll('input,select,textarea')){
 if(input.name==='website')continue
 if(!input.disabled&&input.value.trim())lines.push(input.labels[0].firstChild.textContent.replace(/\s*\(optional\)$/,'')+': '+input.value.trim())
 }
 const text=lines.join('\r\n'),a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/plain;charset=utf-8'}))
 a.download=kind.value+'-consultation-brief.txt'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 const d=form.dataset
 if(d.endpoint){
  if(form.elements.website.value){statusLine.textContent='Download requested.';return}
  if(text===lastSent){statusLine.textContent='Download requested. This brief was already sent.';return}
  const button=form.querySelector('button:not([type])'),reply=form.elements.reply.value.trim()
  statusLine.textContent='Download requested. Sending a copy to '+brand+'.'
  button.disabled=true
  const body={subject:d.subject,_subject:d.subject,name:form.elements.person.value.trim(),email:reply,message:text,botcheck:'',_gotcha:''}
  if(d.key)body.access_key=d.key
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),15000)
  try{
   const r=await fetch(d.endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),signal:stop.signal})
   if(!r.ok)throw Error('HTTP '+r.status)
   lastSent=text
   statusLine.textContent='Download requested. A copy was emailed to '+brand+'. Expect a reply at '+reply+'.'
  }catch{
   statusLine.textContent='Download requested, but the copy could not be sent. '
   statusLine.append(mailLink(text,'Email it instead'),' (opens your email app).')
  }finally{clearTimeout(timer);button.disabled=false}
  return
 }
 statusLine.textContent='Download requested. Check your downloads. Nothing was sent.'
 if(d.mailto)statusLine.append(' ',mailLink(text,'Email this brief'),' (opens your email app; you decide when to send).')
}
