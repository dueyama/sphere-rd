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
const {browserLanguage,english}=require('./language')
for(const [locale,expected] of [['ja','ja'],['ja-JP','ja'],['en-US','en'],['fr-FR','en'],['zh-CN','en']])assert.equal(browserLanguage(locale),expected)
for(const p of presets)assert(english[p.label],p.label)
const html=require('node:fs').readFileSync('index.html','utf8')
for(const [,key] of html.matchAll(/(?:>|title="|aria-label=")([^<>"\n]*[ぁ-龥][^<>"\n]*)(?=<|")/g))assert(english[key],key)
const waveCount=require('./wave-count.js')
for(const [flag,expected] of [['spiral',[1,1]],['randomWave',[16,16]]]){
 const id=presets.findIndex(p=>p[flag])
 mesh.configure(presets[id])
 ;[mesh.u,mesh.v]=states[id].map(([lo,hi,data])=>Float64Array.from(new Uint16Array(Buffer.from(data,'base64').buffer),x=>lo+(hi-lo)*x/65535))
 assert.deepEqual(waveCount(mesh),expected)
}
const origins=require('./origins')
assert.equal(origins.length,4)
for(const entry of origins){
 assert(entry.ja&&entry.en&&entry.papers.length)
 for(const [author,title,doi] of entry.papers)assert(author&&title&&/^10\.\d+\//.test(doi))
}
for(const [id,expected] of [[10,[26,26]],[11,[60,60]]]){
 mesh.configure(presets[id])
 ;[mesh.u,mesh.v]=states[id].map(([lo,hi,data])=>Float64Array.from(new Uint16Array(Buffer.from(data,'base64').buffer),x=>lo+(hi-lo)*x/65535))
 assert.deepEqual(waveCount(mesh),expected)
}
// Both halves of the stripe snapshot should have an extended connected region.
// Use the midpoint of the saved V range as a reproducible image threshold.
const bands=presets.findIndex(q=>q.model===2&&q.dv===6.4)
const bandV=new Uint16Array(Buffer.from(states[bands][1][2],'base64').buffer)
const visited=new Uint8Array(n*w),largest=[0,0]
for(let i=0;i<bandV.length;i++){
 if(visited[i])continue
 const side=+(bandV[i]>32767),stack=[i]
 let area=0
 while(stack.length){
  const j=stack.pop()
  if(j<0||j>=bandV.length||visited[j]||+(bandV[j]>32767)!==side)continue
  visited[j]=1
  area+=mesh.weights[Math.floor(j/w)]/(2*w)
  stack.push(j-w,j+w,j%w?j-1:j+w-1,j%w===w-1?j-w+1:j+1)
 }
 largest[side]=Math.max(largest[side],area)
}
console.log('Schnakenberg connected fractions',largest)
assert(largest.every(area=>area>.30))

for(const degree of [128,168]){
 const high=new S(256,degree)
 high.configure(presets[0])
 const mode=(s,l)=>s.u.map((_,i)=>(1-s.x[i/s.w|0]**2)**(l/2)*Math.sin(l*(i%s.w)*2*Math.PI/s.w))
 const f=mode(high,degree)
 high.diffuse(f,high.v,high.factors[0])
 assert(high.v.every((v,i)=>Math.abs(v-f[i]*high.factors[0][degree])<1e-11))
 mesh.u.set(mode(mesh,84));mesh.v.set(mesh.u.map((_,i)=>mesh.x[i/w|0]))
 mesh.count=73
 mesh.transferTo(high)
 const expected=mode(high,84)
 assert(high.u.every((v,i)=>Math.abs(v-expected[i])<1e-11))
 assert(high.v.every((v,i)=>Math.abs(v-high.x[i/high.w|0])<1e-11))
 high.u.set(f);high.transferTo(mesh)
 assert(mesh.u.every(v=>Math.abs(v)<1e-11))
 assert.equal(mesh.count,73)
}

const {harmonicExample}=require('./render')
mesh.configure(presets[0])
for(const l of [2,6,16]){
 const field=harmonicExample(mesh,l,l/2)
 mesh.diffuse(field,mesh.v,mesh.factors[0])
 assert(mesh.v.every((x,i)=>Math.abs(x-field[i]*mesh.factors[0][l])<1e-11))
}
