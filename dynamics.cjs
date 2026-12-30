const S=require('./solver'),presets=require('./presets'),assert=require('node:assert/strict')
const states=JSON.parse(require('fs').readFileSync('states.js','utf8').slice('const states='.length))
function load(id){
 const s=new S()
 s.configure(presets[id]);s.count=s.p.steps
 ;[s.u,s.v]=states[id].map(([lo,hi,d])=>Float64Array.from(new Uint16Array(Buffer.from(d,'base64').buffer),x=>lo+x*(hi-lo)/65535))
 return s
}
const s=load(7)
function phase(j){
 let x=0,y=0
 for(let i=0;i<256;i++){x+=s.v[256*j+i]*s.cos[i];y+=s.v[256*j+i]*s.sin[i]}
 return Math.atan2(y,x)
}
const diff=x=>Math.atan2(Math.sin(x),Math.cos(x))
function winding(){
 let sum=0
 for(let j=2;j<64;j++)sum+=diff(phase(j)-phase(j-1))
 return sum/(2*Math.PI)
}
console.log('spiral turns',winding())
assert(Math.abs(winding())>1)
let last=phase(17),angle=0
for(let i=0;i<480;i++){
 s.step()
 if(i%10===9){const q=phase(17);angle+=diff(q-last);last=q}
}
console.log('rotations in 480 steps',angle/(2*Math.PI),'spiral turns',winding())
assert(Math.abs(angle)>2*Math.PI)
for(const id of process.argv.length>2?process.argv.slice(2):[8,9])if(states[id]){
 const a=load(id),b=load(id)
 for(let i=0;i<b.v.length;i++)b.v[i]+=1e-7*b.sin[i%256]*Math.sqrt(1-b.x[i>>8]**2)
 for(let t=0;t<=2400;t++){
 if(t%400===0){
 let e=0
 for(let j=0;j<a.v.length;j++)e+=(a.v[j]-b.v[j])**2*a.weights[j>>8]/512
 console.log('GS',t,Math.sqrt(e))
 }
 a.step();b.step()
 }
}
