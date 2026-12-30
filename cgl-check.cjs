const Sphere=require('./solver'),presets=require('./presets'),waveCount=require('./wave-count')
for(const p of presets.filter(p=>p.model===3)){
 const s=new Sphere()
 s.configure(p);s.seed()
 for(let t=0;t<p.steps;t++)s.step()
 console.log(p.label,p.steps,waveCount(s))
}
