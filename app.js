// Page behavior: goal selector, savings calculator UI, "Talk with JT" form, print buttons.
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

// ---- Calculator
const box=$('[data-calc]'),C=window.SWCalc
let current=null
if(box&&C){
 box.hidden=false
 const out=$('.results',box),note=$('.calc-note',box),forms=$$('.calc-form',box),radios=$$('input[name=calc-mode]',box)
 const KIND={employees:'employees',minutes:'minutes',rate:'rate',days:'days',percent:'percent',implementation:'money',recurring:'money',software:'money',overtime:'money',other:'money',weeklyHours:'weeklyHours',weeks:'weeks'}
 const OPT=new Set(['recurring','software','overtime','other','implementation'])
 const defaults=new Map($$('input[type=text]',box).map(i=>[i,i.value]))
 const mode=()=>radios.find(r=>r.checked).value
 const money=C.fmt.money,hours=C.fmt.hours,months=C.fmt.months
 function read(form){
  const v={};let ok=true
  for(const i of $$('input[type=text]',form)){
   const k=i.name,optional=OPT.has(k)
   const r=C.check(i.value,KIND[k],optional),err=$('#'+i.id+'-err')
   if(r&&typeof r==='object'){ok=false;err.textContent=r.error;i.setAttribute('aria-invalid','true')}
   else{err.textContent='';i.removeAttribute('aria-invalid');v[k]=r}
  }
  return ok?v:null
 }
 const row=(k,v)=>'<tr><th scope="row">'+k+'</th><td>'+v+'</td></tr>'
 function render(){
  const m=mode(),form=forms.find(f=>f.dataset.mode===m),v=read(form)
  if(!v){out.innerHTML='<p class="calc-wait">Correct the highlighted figure to see results.</p>';current=null;return}
  if(m==='simple'){
   const r=C.simple(v)
   out.innerHTML='<h3>What this lost time costs today</h3><table class="tbl calc-tbl"><caption class="sr">Quick estimate</caption><tbody>'+row('Hours consumed per year',hours(r.hoursLost))+row('Equivalent 8-hour working days',hours(r.days))+row('Annual value of that time',money(r.value))+'</tbody></table>'
    +'<div class="recover"><p class="ask">How much of this could your business realistically recover?</p><p>That depends on the process, and finding out is the work. <a class="link" href="#contact" data-event="calc-simple-talk">Let\u2019s examine the process together</a></p><p class="muted">Want to try your own recovery and cost assumptions? Choose <b>Detailed</b> above.</p></div>'
   current=['Mode: quick estimate','People affected: '+v.employees,'Minutes lost per person per day: '+v.minutes,'Hourly cost: '+money(v.rate),'Working days per year: '+v.days,'Hours consumed per year: '+hours(r.hoursLost),'Equivalent 8-hour days: '+hours(r.days),'Annual value of that time: '+money(r.value)]
   return
  }
  const fn=m==='employees'?C.employees:C.owner,r=fn(v),sc=C.scenarios(fn,v)
  let ask='',html='<h3>Your estimate</h3><table class="tbl calc-tbl"><caption class="sr">Estimate from the figures entered</caption><tbody>',text=[]
  if(m==='employees'){
   html+=row('Hours lost per year',hours(r.hoursLost))+row('Value of that time',money(r.productivityCost))+row('Hours you could recover',hours(r.hoursRecovered))+row('Capacity value of recovered time',money(r.capacityValue))
   if(r.hardSavings>0)html+=row('Verifiable cash savings per year',money(r.hardSavings))
   html+=row('Working days recovered (8-hour)',r.recoveredDays.toFixed(1))+row('First-year economic benefit after costs',money(r.firstYearEconomic))+row('Economic payback',months(r.economicPayback))
   html+=row('First-year cash result',money(r.firstYearCash))+row('Cash-only payback',r.hardSavings>0?months(r.cashPayback):'None shown: no verified cash savings entered')
   text=['Mode: employee time','People affected: '+v.employees,'Minutes lost per person per day: '+v.minutes,'Hourly cost: '+money(v.rate),'Working days per year: '+v.days,'Share expected to recover: '+v.percent+'%','One-time cost: '+money(v.implementation),'Ongoing cost per year: '+money(v.recurring),
    'Hours lost per year: '+hours(r.hoursLost),'Hours recoverable: '+hours(r.hoursRecovered),'Capacity value: '+money(r.capacityValue),'Verifiable cash savings: '+money(r.hardSavings),'First-year benefit after costs: '+money(r.firstYearEconomic),'Estimated payback: '+months(r.economicPayback)]
  }else{
   html+=row('Hours you could recover per year',hours(r.hoursRecovered))+row('Equivalent 8-hour days',r.days.toFixed(1))+row('Equivalent 40-hour weeks',r.weeks40.toFixed(1))+row('Value of that time',money(r.value))
   if(v.implementation||v.recurring)html+=row('First-year benefit after costs',money(r.firstYearNet))+row('Estimated payback',months(r.payback))
   text=['Mode: owner time','Hours per week on repetitive administration: '+v.weeklyHours,'Working weeks per year: '+v.weeks,'Share expected to recover: '+v.percent+'%','Value of an hour: '+money(v.rate),'One-time cost: '+money(v.implementation||0),'Ongoing cost per year: '+money(v.recurring||0),
    'Hours recoverable per year: '+hours(r.hoursRecovered),'Equivalent 8-hour days: '+r.days.toFixed(1),'Value of that time: '+money(r.value),'First-year benefit after costs: '+money(r.firstYearNet)]
   ask='<p class="ask">What would you do with '+hours(r.hoursRecovered)+' hours, about '+r.weeks40.toFixed(1)+' working weeks, returned to you each year?</p>'
  }
  html+='</tbody></table>'+ask+'<h3>Three scenarios</h3><table class="tbl calc-tbl num"><caption class="sr">Conservative, moderate and optimistic scenarios</caption><thead><tr><th scope="col">Scenario</th><th scope="col">Recovery</th><th scope="col">Hours</th><th scope="col">Value</th><th scope="col">Payback</th></tr></thead><tbody>'
  for(const s of sc){const x=s.result,val=m==='employees'?x.capacityValue:x.value,pb=m==='employees'?x.economicPayback:x.payback
   html+='<tr><th scope="row">'+s.name+'</th><td data-label="Recovery">'+s.percent+'%</td><td data-label="Hours">'+hours(x.hoursRecovered)+'</td><td data-label="Value">'+money(val)+'</td><td data-label="Payback">'+months(pb)+'</td></tr>'
   text.push(s.name+' scenario ('+s.percent+'% recovered): '+hours(x.hoursRecovered)+' hours, '+money(val)+', payback '+months(pb))}
  html+='</tbody></table><p class="muted">Recovered time is capacity, not guaranteed cash savings. Estimates only; not a quote or a guarantee.</p>'
  out.innerHTML=html;current=text
 }
 function setMode(m){radios.forEach(r=>r.checked=r.value===m);forms.forEach(f=>f.hidden=f.dataset.mode!==m);note.textContent='';render()}
 radios.forEach(r=>r.onchange=()=>setMode(r.value))
 forms.forEach(f=>{f.oninput=()=>{note.textContent='';render()};f.onsubmit=e=>e.preventDefault()})
 $$('[data-calc-mode]').forEach(a=>a.addEventListener('click',()=>{if(a.getAttribute('href')==='#calculator')setMode(a.dataset.calcMode)}))
 const q=new URLSearchParams(location.search).get('calc');if(['simple','owner','employees'].includes(q))setMode(q)
 $('[data-calc-reset]',box).onclick=()=>{for(const[i,v]of defaults)i.value=v;render();note.textContent='Figures reset to the examples.'}
 $('[data-calc-print]',box).onclick=()=>{document.body.classList.add('print-calc');print();document.body.classList.remove('print-calc')}
 $('[data-calc-download]',box).onclick=()=>{
  if(!current){note.textContent='Correct the highlighted figure first.';return}
  const brand=$('.brand').textContent.trim(),body=['Savings estimate | '+brand,'Created '+new Date().toLocaleDateString(),'',...current,'','Recovered time is capacity, not guaranteed cash savings. Estimates depend entirely on the figures entered.'].join('\r\n')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+body],{type:'text/plain;charset=utf-8'}));a.download='savings-estimate.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  note.textContent='Download requested. The file stays on your device.'}
 $('[data-calc-send]',box).onclick=()=>{
  if(!current){note.textContent='Correct the highlighted figure first.';return}
  if(!talk){location.href='/#contact';return}
  const t=talk.elements.impact,add=current.join('\n');t.value=(t.value.trim()&&!t.value.includes('Mode: ')?t.value.trim()+'\n\n'+add:add).slice(0,1500);$('#talk-more').open=true;$('.impact-note',talk).hidden=false
  note.textContent='Added to the review request form below. Nothing has been sent.';talk.elements.name.focus()}
 setMode(mode())
}

// ---- Free workflow review request form
if(talk){
 const status=$('[role=status]',talk),d=talk.dataset,btn=$('button',talk)
 let lastSent=''
 talk.oninput=()=>{status.textContent='';$$('[aria-invalid]',talk).forEach(i=>{i.removeAttribute('aria-invalid');i.setCustomValidity('')})}
 const compose=()=>{
  const lines=['Free workflow review request | '+$('.brand').textContent.trim()]
  for(const i of $$('input,select,textarea',talk)){if(i.name==='website'||!i.value.trim())continue
   const label=i.labels[0].firstChild.textContent.trim(),val=i.tagName==='SELECT'?i.selectedOptions[0].textContent:i.value.trim();lines.push(label+': '+val)}
  return lines.join('\r\n')}
 const mailLink=(text,label)=>{const m=document.createElement('a');m.href='mailto:'+d.mailto+'?subject='+encodeURIComponent('Free workflow review request')+'&body='+encodeURIComponent(text.slice(0,1800));m.textContent=label;return m}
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
  const body={subject:'Free workflow review request',_subject:'Free workflow review request',name:talk.elements.name.value.trim(),email:talk.elements.email.value.trim(),message:text,botcheck:'',_gotcha:talk.elements.website.value}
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
