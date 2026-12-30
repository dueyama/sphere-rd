// Publish only the standalone app, without development scripts or local notes.
const fs=require('node:fs')
const files=['LICENSE','favicon.ico','favicon.svg','index.html','style.css','app.js','language.js','origins.js','wave-count.js','render.js','rotation.js','solver.js','gpu.js','presets.js','states.js']
fs.mkdirSync('dist',{recursive:true})
for(const file of files)fs.copyFileSync(file,'dist/'+file)
