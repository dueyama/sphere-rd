// Sum the wrapped phase difference around every cell and the two polar caps.
function waveCount(mesh){
 const {u,v,w,n,p}=mesh
 const u0=p.model===3?0:p.a,v0=p.model===3?0:p.b/p.a
 const phase=u.map((x,i)=>Math.atan2(v[i]-v0,x-u0))
 const counts=[0,0]
 function delta(i,j){
   const d=phase[j]-phase[i]
   return d-2*Math.PI*Math.round(d/(2*Math.PI))
 }
 function add(d){
   const charge=Math.round(d/(2*Math.PI))
   counts[+(charge>0)]+=Math.abs(charge)
 }
 let north=0,south=0
 for(let k=0;k<w;k++){
   const next=(k+1)%w,last=w*(n-1)
   north+=delta(next,k);south+=delta(last+k,last+next)
   for(let j=0;j<n-1;j++){
     const a=j*w+k,b=j*w+next
     add(delta(a,b)+delta(b,b+w)+delta(b+w,a+w)+delta(a+w,a))
   }
 }
 add(north);add(south)
 return counts
}
if(typeof module!=='undefined')module.exports=waveCount
