const Sphere=require('./solver.js'), presets=require('./presets.js')
const mesh=new Sphere()
const fs=require('fs')
let snapshots=process.argv.includes('--append')?JSON.parse(fs.readFileSync('states.js','utf8').slice('const states='.length)):[]
if(process.argv.includes('--cgl'))snapshots=JSON.parse(fs.readFileSync('states.js','utf8').slice('const states='.length)).slice(0,presets.findIndex(q=>q.model===3))
const selected=process.argv.slice(2).filter(v=>/^\d+$/.test(v)).map(Number)
if(selected.length)snapshots=JSON.parse(fs.readFileSync('states.js','utf8').slice('const states='.length))
const ids=selected.length?selected:presets.map((_,i)=>i).slice(snapshots.length)
for(const id of ids){
 const p=presets[id]
 mesh.configure(p);mesh.seed()
 console.time(p.label)
 for(let i=0;i<p.steps;i++){mesh.step();if(p.randomWave&&[500,1500,3000,6000,12000,18000].includes(mesh.count))console.log(mesh.count,require("./wave-count.js")(mesh))}
 console.timeEnd(p.label)
 snapshots[id]=[mesh.u,mesh.v].map(f=>{
   const lo=Math.min(...f),hi=Math.max(...f)
   console.log(lo,hi)
   return [lo,hi,Buffer.from(Uint16Array.from(f,v=>Math.round((v-lo)*65535/(hi-lo))).buffer).toString('base64')]
 })
}
require('fs').writeFileSync('states.js','const states='+JSON.stringify(snapshots))
