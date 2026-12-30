const S=require('./solver'),assert=require('node:assert/strict')
const mesh=new S(),{x,w,n,L}=mesh
mesh.configure(require('./presets')[0])
for(const [l,func] of [[0,()=>1],[1,z=>z],[2,(z,a)=>(1-z*z)*Math.cos(2*a)],[3,(z,a)=>z*(1-z*z)*Math.sin(2*a)],[84,(z,a)=>(1-z*z)**42*Math.cos(84*a)]]){
 const f=Float64Array.from(mesh.u,(_,i)=>func(x[i/w|0],i%w*2*Math.PI/w))
 mesh.diffuse(f,mesh.v,mesh.factors[0])
 const e=Math.max(...mesh.v.map((v,i)=>Math.abs(v-f[i]*Math.exp(-.16*l*(l+1)/44**2))))
 console.log(l,e);assert(e<1e-11)
}
const {turn,initialView}=require('./rotation')
let m=initialView(),start=m.slice()
for(let j=0;j<3600;j++)m=turn(m,.6*Math.PI/1800,.8*Math.PI/1800)
assert(Math.max(...m.map((v,i)=>Math.abs(v-start[i])))<1e-11)
const {spinDirection}=require('./rotation')
assert.deepEqual(spinDirection(0,0,0,.00018),[0,.00018])
assert.deepEqual(spinDirection(5,0),[.00018,0])
assert.deepEqual(spinDirection(-150,0),[-.00018,0])
assert(Math.abs(Math.hypot(...spinDirection(50,-80))-.00018)<1e-15)
// Check phase rotation independently of the reaction and complex diffusion.
const presets=require('./presets')
const states=JSON.parse(require('node:fs').readFileSync('states.js','utf8').slice('const states='.length))
assert.equal(states.length,presets.length)
for(const state of states)for(const [lo,hi,data] of state){
 assert(hi>lo);assert.equal(Buffer.from(data,'base64').length,2*n*w)
}
const cgl=presets.find(p=>p.model===3)
for(const omega of [0,cgl.omega]){
 mesh.configure({...cgl,omega})
 mesh.u.fill(1);mesh.v.fill(0);mesh.step()
 const phase=Math.atan2(mesh.v[0],mesh.u[0])
 assert(Math.abs(phase-(omega*cgl.dt-Math.atan(cgl.b*cgl.dt)))<1e-10)
 console.log('CGL omega',omega,'phase change',phase)
}
