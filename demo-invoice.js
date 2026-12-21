// Invoice approval simulation. Fictional data, fixed rules, no randomness, nothing stored or sent.
(()=>{'use strict'
const box=document.querySelector('[data-demo]');if(!box)return
box.hidden=false
const INVOICES=[['INV-101','Green Mountain Paper',420,1,1],['INV-102','Lakeside Fuel',1880,1,4],['INV-103','Ridge Electric',6200,2,2],['INV-104','Valley Office Supply',96,3,7],
 ['INV-105','North Branch Printing',735,3,3],['INV-106','Hilltop Cleaning',540,4,9],['INV-107','Birch Software',1200,5,2],['INV-108','Summit Freight',2950,6,5],
 ['INV-109','Maple Signs',310,8,6],['INV-110','Granite Insurance',7400,9,3],['INV-111','Riverbend Catering',265,10,8],['INV-112','Cedar IT Parts',1490,10,4]]
// A: approved on arrival + notice delay. B: approved within 1-2 days; owner-limit invoices add a day.
const LIMIT=5000,DAYS=20
const plan=INVOICES.map(([id,vendor,amount,arrive,delay],i)=>{
 const aDone=arrive+delay,aChased=delay>3
 const bBase=1+(i%2),bOwner=amount>LIMIT,bDone=arrive+bBase+(bOwner?1:0)
 return{id,vendor,amount,arrive,a:{done:aDone,chased:aChased},b:{done:bDone,owner:bOwner}}})
let day=0
const money=n=>'$'+n.toLocaleString('en-US')
const median=xs=>{const s=[...xs].sort((a,b)=>a-b),m=s.length>>1;return s.length?(s.length%2?s[m]:(s[m-1]+s[m])/2):null}
function status(p,side){
 if(day<p.arrive)return null
 const r=p[side],waited=Math.min(day,r.done)-p.arrive
 if(day>=r.done)return{t:waited>5?'Approved late':'Approved',k:waited>5?'late':'ok',waited}
 if(side==='a')return{t:waited>3?'Waiting, chased':'In someone\u2019s inbox',k:waited>5?'over':'wait',waited}
 if(waited>=3)return{t:'With backup approver',k:'wait',waited}
 if(waited>=2)return{t:'Reminder sent',k:'wait',waited}
 return{t:p.b.owner&&waited>=1?'Needs owner (over limit)':'Assigned',k:'wait',waited}
}
function board(side){
 const ul=box.querySelector('[data-board="'+side+'"]');ul.textContent=''
 for(const p of plan){const s=status(p,side);if(!s)continue
  const li=document.createElement('li');li.className='inv '+s.k
  const a=document.createElement('b');a.textContent=p.id
  const v=document.createElement('span');v.textContent=p.vendor+' · '+money(p.amount)
  const st=document.createElement('em');st.textContent=s.t+(s.waited?' · '+s.waited+(s.waited===1?' day':' days'):'')
  li.append(a,v,st);ul.append(li)}
}
function results(){
 const tb=box.querySelector('[data-results]');tb.textContent=''
 const calc=side=>{const arrived=plan.filter(p=>day>=p.arrive),done=arrived.filter(p=>day>=p[side].done)
  const times=done.map(p=>p[side].done-p.arrive)
  const overdue=arrived.filter(p=>Math.min(day,p[side].done)-p.arrive>5).length
  const interrupts=side==='a'?arrived.filter(p=>p.a.chased&&day>=p.arrive+4).length:arrived.filter(p=>p.b.owner&&day>=p.arrive+1).length
  return{done:done.length,waiting:arrived.length-done.length,med:median(times),overdue,interrupts}}
 const A=calc('a'),B=calc('b')
 const rows=[['Invoices approved',A.done,B.done],['Still waiting',A.waiting,B.waiting],['Median days to approval',A.med??'none yet',B.med??'none yet'],['Approved or waiting more than 5 days',A.overdue,B.overdue],['Owner interruptions',A.interrupts,B.interrupts]]
 for(const[k,a,b]of rows){const tr=document.createElement('tr');const th=document.createElement('th');th.scope='row';th.textContent=k;tr.append(th)
  for(const v of[a,b]){const td=document.createElement('td');td.textContent=String(v);tr.append(td)}tb.append(tr)}
}
function render(){box.querySelector('.demo-day').textContent='Day '+day+' of '+DAYS;board('a');board('b');results()
 box.querySelector('[data-step]').disabled=box.querySelector('[data-run]').disabled=day>=DAYS}
box.querySelector('[data-step]').onclick=()=>{if(day<DAYS)day++;render()}
box.querySelector('[data-run]').onclick=()=>{day=DAYS;render()}
box.querySelector('[data-reset]').onclick=()=>{day=0;render()}
render()
window.SWDemo={plan,setDay:d=>{day=d;render()}}
})()
