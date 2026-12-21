// Savings calculator math. Pure functions, no DOM. Used by app.js in the browser and by tests/calc.js in Node.
// Every result is an estimate. Recovered time is valued as capacity, never counted as cash.
(function(root){
 const LIMITS={
  employees:[0,10000],minutes:[0,480],rate:[0,1000],days:[1,366],percent:[0,100],money:[0,10000000],
  weeklyHours:[0,100],weeks:[1,53]
 }
 // Returns a number, or an error message for invalid input. Blank optional fields count as 0.
 function check(value,kind,optional){
  if(value===''||value===null||value===undefined){if(optional)return 0;return {error:'Enter a number.'}}
  const t=typeof value==='number'?null:String(value).replace(/[$,\s]/g,'')
  if(t!==null&&!/^-?(\d+\.?\d*|\.\d+)$/.test(t))return {error:'Enter a number.'}
  const n=t===null?value:Number(t)
  if(!Number.isFinite(n))return {error:'Enter a number.'}
  const [lo,hi]=LIMITS[kind]
  if(n<lo)return {error:'Enter '+lo+' or more.'}
  if(n>hi)return {error:'Enter '+hi.toLocaleString('en-US')+' or less.'}
  return n
 }
 // Months to recover an up-front cost from a positive monthly benefit. null when never reached.
 function payback(upfront,annualNet){
  if(!(upfront>0))return upfront===0&&annualNet>0?0:null
  if(!(annualNet>0))return null
  const m=upfront/(annualNet/12)
  return Number.isFinite(m)?m:null
 }
 // Mode A: employee productivity.
 function employees(i){
  const hoursLost=i.employees*i.minutes*i.days/60
  const productivityCost=hoursLost*i.rate
  const hoursRecovered=hoursLost*i.percent/100
  const capacityValue=hoursRecovered*i.rate
  const software=i.software||0,overtime=i.overtime||0,other=i.other||0
  // Overtime savings are cash, but overtime hours are already part of the lost time valued above.
  // So overtime counts toward cash savings only, never added again to the economic benefit.
  const hardSavings=software+overtime+other
  const recurring=i.recurring||0,implementation=i.implementation||0
  const annualEconomic=capacityValue+software+other
  const firstYearEconomic=annualEconomic-implementation-recurring
  const firstYearCash=hardSavings-implementation-recurring
  return {hoursLost,productivityCost,hoursRecovered,recoveredDays:hoursRecovered/8,capacityValue,hardSavings,recurring,implementation,
   annualEconomic,firstYearEconomic,firstYearCash,
   economicPayback:payback(implementation,annualEconomic-recurring),
   cashPayback:hardSavings>0?payback(implementation,hardSavings-recurring):null}
 }
 // Simple mode: what the lost time costs today. No recovery or implementation assumptions.
 function simple(i){
  const hoursLost=i.employees*i.minutes*i.days/60
  return {hoursLost,days:hoursLost/8,value:hoursLost*i.rate}
 }
 // Mode B: owner time freedom.
 function owner(i){
  const hoursRecovered=i.weeklyHours*i.weeks*i.percent/100
  const value=hoursRecovered*i.rate
  const implementation=i.implementation||0,recurring=i.recurring||0
  return {hoursRecovered,days:hoursRecovered/8,weeks40:hoursRecovered/40,value,implementation,recurring,
   firstYearNet:value-implementation-recurring,payback:payback(implementation,value-recurring)}
 }
 // Three scenarios from the visitor's own recoverable percentage.
 const SCENARIOS=[['Conservative',0.5],['Moderate',1],['Optimistic',1.25]]
 function scenarios(fn,i){
  return SCENARIOS.map(([name,k])=>{const percent=Math.min(100,Math.round(i.percent*k*10)/10);return {name,percent,result:fn({...i,percent})}})
 }
 const money=n=>(n<0?'-':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US')
 const hours=n=>Math.round(n).toLocaleString('en-US')
 const months=m=>m===null?'Not reached with these figures':m===0?'Immediate':m<1?'Under 1 month':(Math.round(m*100)/100).toLocaleString('en-US')+' months'
 const api={LIMITS,check,payback,simple,employees,owner,scenarios,SCENARIOS,fmt:{money,hours,months}}
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.SWCalc=api
})(this)
