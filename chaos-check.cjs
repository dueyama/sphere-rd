const S=require('./solver'),s=new S()
const [a,b]=process.argv.slice(2).map(Number)
s.configure({...require('./presets')[0],a,b});s.seed()
let prev=s.v.slice(),log=[]
for(let i=1;i<=12000;i++){
 s.step()
 if(i%200===0){
 let plus=0,minus=0
 for(let j=0;j<s.v.length;j++){
  let w=s.weights[j>>8]/5.12
  if(s.v[j]>.19&&prev[j]<=.19)plus+=w
  if(s.v[j]<=.19&&prev[j]>.19)minus+=w
 }
 log.push([plus,minus]);prev.set(s.v)
 if(i%3000===0){
 console.log(a,b,i,log.map(v=>Math.round(Math.min(...v))).join(','))
 if(Math.max(...log.flat())<.05)break
 log=[]
 }
 }
}
