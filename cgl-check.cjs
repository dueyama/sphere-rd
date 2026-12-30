const Sphere=require('./solver'),presets=require('./presets')
for(const p of presets.filter(p=>p.model===3)){
 const s=new Sphere()
 s.configure(p);s.seed()
 for(let t=0;t<p.steps;t++)s.step()
 const phase=s.u.map((x,i)=>Math.atan2(s.v[i],x))
 const count=[0,0]
 for(let j=0;j<s.n-1;j++)for(let k=0;k<s.w;k++){
  const a=j*s.w+k,h=j*s.w+((k+1)%s.w)
  let sum=0,prev=phase[a]
  for(let i of [h,h+s.w,a+s.w,a]){
   const d=phase[i]-prev
   sum+=d-2*Math.PI*Math.round(d/(2*Math.PI))
   prev=phase[i]
  }
  if(Math.abs(sum)>Math.PI)count[+(sum>0)]++
 }
 console.log(p.label,p.steps,count)
}
