// Page behavior: goal selector, loss dashboard wiring, "Talk with JT" form, print buttons.
// Nothing here stores or sends data on its own. The only network request is the Talk form's,
// and only when the visitor presses Send and the site is configured with a form endpoint.
(()=>{
'use strict'
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)]
const talk=$('#talk')

// ---- Print buttons
$$('[data-print]').forEach(b=>b.onclick=()=>print())

// ---- Goal selector: panels are all readable without JavaScript; with it, one shows at a time.
const picks=$$('.goal-pick'),panels=$$('.goal')
function showGoal(id,focus){
 for(const p of panels)p.hidden=p.id!=='goal-'+id
 for(const b of picks){const on=b.dataset.goal===id;b.setAttribute('aria-pressed',on?'true':'false')}
 if(focus){const p=$('#goal-'+id);p&&p.focus({preventScroll:true});p&&p.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
}
if(picks.length){
 document.body.classList.add('goals-js')
 picks.forEach(b=>{b.setAttribute('role','button');b.setAttribute('aria-controls','goal-'+b.dataset.goal)
  b.onclick=e=>{e.preventDefault();showGoal(b.dataset.goal,true)}
  b.onkeydown=e=>{if(e.key===' '){e.preventDefault();b.click()}}})
 const h=location.hash.match(/^#goal-([a-z]+)$/)
 showGoal(h&&$('#goal-'+h[1])?h[1]:picks[0].dataset.goal,false)
}

// ---- Prefill the Talk form goal (only within this page; nothing is stored)
function setGoal(id){
 if(!talk)return
 const sel=talk.elements.goal
 if(![...sel.options].some(o=>o.value===id))return
 sel.value=id;$('#talk-more').open=true;$('.goal-note',talk).hidden=false
}
$$('[data-set-goal]').forEach(a=>a.addEventListener('click',()=>setGoal(a.dataset.setGoal)))
if(talk){const g=new URLSearchParams(location.search).get('goal');if(g)setGoal(g)}

// ---- Loss dashboard: the calculator itself is in workflow-loss-dashboard.js
const dash=$('workflow-loss-dashboard'),calcBox=$('#calc-box')
if(calcBox){
 // Open on computers; on phones it opens when tapped or when a link points here.
 const show=()=>{if(location.hash==='#calculator')calcBox.open=true}
 calcBox.open=!matchMedia('(max-width:620px)').matches;show()
 addEventListener('hashchange',show)
 $$('a[href$="#calculator"]').forEach(a=>a.addEventListener('click',()=>{calcBox.open=true}))
}
if(dash){
 const setMode=m=>{dash.mode=m==='owner'?'owner':'team'}
 $$('[data-calc-mode]').forEach(a=>a.addEventListener('click',()=>setMode(a.dataset.calcMode)))
 const q=new URLSearchParams(location.search).get('calc');if(q)setMode(q)
 let added=''
 dash.addEventListener('estimate',e=>{
  if(!talk)return
  e.preventDefault()
  // Replace an earlier estimate and keep whatever the visitor typed.
  const t=talk.elements.impact,typed=(added?t.value.replace(added,''):t.value).trim()
  added=e.detail.text
  t.value=((typed?typed+'\n\n':'')+added).slice(0,1500);$('#talk-more').open=true;$('.impact-note',talk).hidden=false
  talk.elements.name.focus()})
}

// ---- Free first look request form
if(talk){
 const status=$('[role=status]',talk),d=talk.dataset,btn=$('button',talk)
 let lastSent=''
 talk.oninput=()=>{status.textContent='';$$('[aria-invalid]',talk).forEach(i=>{i.removeAttribute('aria-invalid');i.setCustomValidity('')})}
 const compose=()=>{
  const lines=['Free first look request | '+$('.brand').textContent.trim()]
  for(const i of $$('input,select,textarea',talk)){if(i.name==='website'||!i.value.trim())continue
   const label=i.labels[0].firstChild.textContent.trim(),val=i.tagName==='SELECT'?i.selectedOptions[0].textContent:i.value.trim();lines.push(label+': '+val)}
  return lines.join('\r\n')}
 const mailLink=(text,label)=>{const m=document.createElement('a');m.href='mailto:'+d.mailto+'?subject='+encodeURIComponent('Free first look request')+'&body='+encodeURIComponent(text.slice(0,1800));m.textContent=label;return m}
 talk.onsubmit=async e=>{
  e.preventDefault()
  for(const n of['name','email','problem']){const i=talk.elements[n]
   if(!i.value.trim()||!i.checkValidity()){i.setAttribute('aria-invalid','true');i.setCustomValidity(n==='email'?'Enter an email address JT can reply to.':'This field is required.');i.reportValidity();i.focus();return}}
  const text=compose()
  if(!d.mailto){status.textContent='Sending is turned off in this private preview. Nothing was sent.';return}
  if(!d.endpoint){status.textContent='';status.append(mailLink(text,'Open this message in your email app'),' (you decide when to send).');return}
  if(talk.elements.website.value){status.textContent='Thank you.';return}
  if(text===lastSent){status.textContent='This message was already sent.';return}
  btn.disabled=true;status.textContent='Sending to JT.'
  const body={subject:'Free first look request',_subject:'Free first look request',name:talk.elements.name.value.trim(),email:talk.elements.email.value.trim(),message:text,botcheck:'',_gotcha:talk.elements.website.value}
  if(d.key)body.access_key=d.key
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),15000)
  try{const r=await fetch(d.endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),signal:stop.signal})
   if(!r.ok)throw Error('HTTP '+r.status)
   lastSent=text;status.textContent='Sent. JT will reply to '+body.email+'.'
  }catch{status.textContent='Your message could not be sent. ';status.append(mailLink(text,'Email it instead'),' (opens your email app).')}
  finally{clearTimeout(timer);btn.disabled=false}
 }
}
})()
