const $=id=>document.getElementById(id)
const icons={info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',reset:'<path d="M3 4v6h6M4 9a8.5 8.5 0 1 1 0 7"/>',focus:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><circle cx="12" cy="12" r="3"/>',rotate:'<path d="M18 8a10 5 0 1 0 3 6m-7-9 4 3-4 3"/>',step:'<path d="M5 5v14l10-7zM19 5v14"/>',pause:'<path stroke-width="4" d="M8 6v12m8-12v12"/>',play:'<path fill="currentColor" d="M6 4v16l13-8z"/>'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'
document.querySelectorAll('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon)+b.innerHTML)
const mesh=new Sphere(),canvas=$('globe'),ctx=canvas.getContext('2d')
let gpu=null
try{if(typeof GPUModel!=='undefined'){
 const candidate=new GPUModel(mesh)
 let error=0
 for(const id of [0,5,6,7,10]){
   mesh.configure(id===10?{...presets[id],a:.45}:presets[id]);mesh.seed();candidate.upload(mesh)
   candidate.run(2,mesh.p);mesh.step();mesh.step()
   const ref={u:mesh.u.slice(),v:mesh.v.slice()}
   candidate.read(mesh)
   for(let i=0;i<mesh.u.length;i++)error=Math.max(error,Math.abs(mesh.u[i]-ref.u[i]),Math.abs(mesh.v[i]-ref.v[i]))
 }
 if(!(error<.0001))throw Error('GPU error '+error)
 candidate.error=error
 gpu=candidate
}}catch(e){console.warn(e)}
let index=0,p,playing=true,spin=false,view=initialView(),vx=-.00018,vy=0,zoom=1,channel=1,lut=colors(0),palette=0,lo,hi,map,img,dirty=true,remap=true,drag=null
const fixed=x=>x.toFixed(4)
function setPlaying(on){
 playing=on
 $('play').innerHTML=icon(on?'pause':'play')
 $('play').ariaLabel=$('play').title=on?'一時停止':'再生'
 $('status').lastChild.textContent=on?'計算中':'一時停止'
 $('status').style.color=on?'':'#ffd396'
}
function thumbnail(c,id){
 const f=decode(states[id][1]),g=c.getContext('2d'),pic=g.createImageData(64,64)
 if(presets[id].spiral){
   render(pic.data,projection(64,polarView(),mesh.x),f,0,lut,.9,3.9)
   g.putImageData(pic,0,0);return
 }
 let start=0,best=0
 for(let x=0;x<256;x+=16){
   let q=0;for(let y=45;y<83;y+=2)for(let k=0;k<38;k+=2)q+=f[y*256+((x+k)%256)]
   if(q>best){start=x;best=q}
 }
 const [a,b]=states[id][1]
 for(let i=0;i<4096;i++){
   let v=f[(45+Math.floor((i>>6)*.6))*256+((start+Math.floor((i%64)*.6))%256)]
   pic.data.set(lut[Math.round(1023*(v-a)/(b-a))],i*4);pic.data[i*4+3]=255
 }
 g.putImageData(pic,0,0)
}
const startZero=[true,false,false,true]
let seed=123
const phaseColors=['#ee617f','#ffcd62','#3ee6bb','#4395ff','#a064e9','#ee617f']
const phaseLut=Array.from({length:1024},(_,i)=>{
 const q=5*i/1023,k=Math.min(4,Math.floor(q))
 return [1,3,5].map(j=>{const v=n=>parseInt(phaseColors[n].slice(j,j+2),16);return v(k)+(q-k)*(v(k+1)-v(k))})
})
function legend(){
 ;[lo,hi]=p.model===3?[[-1,1],[-1,1],[-Math.PI,Math.PI],[0,1.05]][channel]:p.spiral?[[.25,3.5],[.9,3.9]][channel]:[[[.2,1],[0,.44]],[[.5,4],[.75,2]],[[.1,3.6],[.3,1.1]]][p.model][channel]
 $('lo').textContent=lo.toFixed(2);$('hi').textContent=hi.toFixed(2)
 const complex=p.model===3
 $('fieldname').textContent=complex?['実部','虚部','位相','振幅'][channel]:'濃度 '+(channel?'V':'U')
 $('scale').style.background=channel===2?'linear-gradient(90deg,'+phaseColors.join(',')+')':gradient(palette)
 if(channel===2){$('lo').textContent='−π';$('hi').textContent='+π'}
 $('colors').parentElement.hidden=channel===2
 $('u').textContent=complex?'実部':'U';$('v').textContent=complex?'虚部':'V'
 $('phase').hidden=$('amp').hidden=!complex
 ;['u','v','phase','amp'].forEach((id,i)=>$(id).classList.toggle('active',channel===i))
 dirty=true
}
const gradient=i=>'linear-gradient(90deg,'+palettes[i].join(',')+')'
palettes.forEach((_,i)=>{
 let b=document.createElement('button');b.title=['海と光','夕焼け','青藍','藤色'][i];b.ariaLabel=b.title;b.style.background=gradient(i);b.classList.toggle('active',!i)
 b.onclick=()=>{palette=i;lut=colors(i);legend();Array.from($('colors').children).forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.choice canvas').forEach(c=>thumbnail(c,+c.dataset.id))}
 $('colors').append(b)
})
function controls(){
 $('params').replaceChildren();$('extra').replaceChildren()
 const specs=p.model===3?[['a','分散 c₁',-2,2,.01],['b','非線形分散 c₃',-2,2,.01]]:p.model?[[ 'a','a',.01,2,.01],['b','b',.1,3,.01]]:[['a','供給率  F',.005,.1,.0001],['b','除去率  k',.03,.08,.0001]]
 specs.push(['du','拡散係数  Dᵤ',.01,p.model?3:.4,.01],['dv','拡散係数  Dᵥ',.01,p.model?30:.3,.01],['radius','半径  R',12,72,1])
 if(p.model===3){specs.splice(3,1);specs[2][1]='拡散係数 D';specs.splice(2,0,['omega','角周波数 ω',-4,4,.05])}
 specs.forEach(([key,title,min,max,step],j)=>{
   let l=document.createElement('label'),o=document.createElement('output'),r=document.createElement('input')
   l.append(title,o,r);$(j<(p.model===3?3:2)?'params':'extra').append(l)
   Object.assign(r,{type:'range',min,max,step,value:p[key]})
   function update(){
     o.value=(+r.value).toFixed(step===1?0:step===.01?2:4)
     r.style.background='linear-gradient(to right,var(--mint) '+(r.value-min)/(max-min)*100+'%,#343e4d 0)'
   }
   r.oninput=()=>{p[key]=+r.value;mesh.configure(p);update();document.querySelector('.selected')?.classList.remove('selected')}
   update()
 })
}
function reset(fromZero){
 $('error').hidden=true;mesh.configure(p)
 if(fromZero)mesh.seed(p.model===3?seed:123)
 else{[mesh.u,mesh.v]=states[index].map(decode);mesh.count=p.steps}
 gpu?.upload(mesh);dirty=true;stats()
}
function polarView(){return [1,0,0,0,0,-1,0,1,0]}
function choose(id){
 const previous=p?.model
 index=id;p={...presets[id]};$('model').selectedIndex=p.model
 if(p.model!==previous)channel=p.model===3?2:1
 $('start').hidden=![0,3].includes(p.model)
 $('random').hidden=p.model!==3
 document.querySelector('h1').textContent=p.name
 $('choices').replaceChildren()
 presets.forEach((q,i)=>{
   if(q.model!==p.model)return
   let b=document.createElement('button')
   b.className='choice'+(i===id?' selected':'')
   b.innerHTML='<canvas width="64" height="64" data-id="'+i+'"></canvas><span>'+q.label+'<span class="values">'+(p.model===3?'c₁ ':p.model?'a ':'F ')+fixed(q.a)+'   '+(p.model===3?'c₃ ':p.model?'b ':'k ')+fixed(q.b)+'</span></span>'
   b.onclick=()=>choose(i);$('choices').append(b);thumbnail(b.firstChild,i)
 })
 if(p.spiral){view=polarView();remap=true}
 controls();legend();begin(startZero[p.model])
}
function begin(zero){
 if(!zero){p={...presets[index]};controls();document.querySelectorAll('.choice').forEach(b=>b.classList.toggle('selected',+b.firstChild.dataset.id===index))}
 if(!$('start').hidden)startZero[p.model]=zero
 $('zero').classList.toggle('active',zero);$('ready').classList.toggle('active',!zero)
 reset(zero)
}
$('model').onchange=e=>choose(presets.findIndex(q=>q.model===e.target.selectedIndex))
$('restart').onclick=$('zero').onclick=()=>begin(true)
$('ready').onclick=()=>begin(false)
$('random').onclick=()=>{seed=crypto.getRandomValues(new Uint32Array(1))[0];begin(true)}
$('phase').onclick=()=>{channel=2;legend()};$('amp').onclick=()=>{channel=3;legend()}
$('defaults').onclick=()=>{p={...presets[index]};controls();mesh.configure(p);document.querySelectorAll('.choice').forEach(b=>b.classList.toggle('selected',+b.firstChild.dataset.id===index))}
$('play').onclick=()=>setPlaying(!playing)
$('step').onclick=()=>{setPlaying(false);advance(1)}
function setSpin(enabled){
 spin=enabled
 $('spin').ariaPressed=String(spin)
 $('spin').innerHTML=icon('rotate')+'自動回転 '+(spin?'ON':'OFF')
 $('spin').title=spin?'自動回転を止める':'自動回転を開始'
}
$('spin').onclick=()=>setSpin(!spin)
setSpin(true)
$('u').onclick=()=>{channel=0;legend()};$('v').onclick=()=>{channel=1;legend()}
$('home').onclick=()=>{vx=-.00018;vy=0;view=p.spiral?polarView():initialView();zoom=1;resize()}
$('info').onclick=()=>{
 $('formula').textContent=['U′ = F(1−U) − UV²\nV′ = UV² − (F+k)V','U′ = a − (b+1)U + U²V\nV′ = bU − U²V','U′ = a − U + U²V\nV′ = b − U²V','∂ₜA = (1+iω)A + D(1+i c₁)ΔₛA − (1+i c₃)|A|²A'][p.model]
 $('data').textContent='Δt = '+p.dt+'　'+(gpu?'GPU · WebGL 2（起動時のCPU比較で最大絶対誤差 '+gpu.error.toExponential(2)+'）':'CPU · JavaScript')+'。'+(p.model===3?'ω による一様な位相回転は exp(iωΔt) で適用します。実部と虚部を独立な一様乱数で初期化します。乱数シード '+(startZero[3]?seed:123)+'。':p.spiral?'両極の周りで位相が1周する初期条件です。初期状態に渦巻きの腕はなく、計算で形成されます。':p.model?'一様定常解に乱数で摂動を加えます。':'初期条件は '+(p.spots||64)+' 個の'+(p.rods?'短い棒':'点')+'です。')
 document.querySelector('dialog').showModal()
}
$('close').onclick=()=>document.querySelector('dialog').close()
$('save').onclick=()=>{draw();let a=document.createElement('a');a.href=canvas.toDataURL();a.download=p.name+'-'+mesh.count+'.png';a.click()}
function resize(){
 let size=Math.floor(Math.min($('view').clientWidth,$('view').clientHeight)*zoom)
 canvas.style.width=canvas.style.height=size+'px'
 canvas.width=canvas.height=Math.min(1200,Math.round(size*devicePixelRatio))
 img=ctx.createImageData(canvas.width,canvas.height);remap=dirty=true
}
new ResizeObserver(resize).observe($('view'))
function rotate(dx,dy){
 view=turn(view,dx,dy);dirty=remap=true
}
canvas.onpointerdown=e=>{
 if(drag||e.button!==0)return
 canvas.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY}
}
canvas.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y,r=canvas.clientWidth/2
 if(!x&&!y)return
 drag.x=e.clientX;drag.y=e.clientY
 rotate(x/r,y/r)
}
canvas.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 if(spin)[vx,vy]=spinDirection(e.clientX-drag.startX,e.clientY-drag.startY,vx,vy)
 drag=null
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null}
canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();rotate((e.key==='ArrowRight')*.05236-(e.key==='ArrowLeft')*.05236,(e.key==='ArrowDown')*.05236-(e.key==='ArrowUp')*.05236)}}
canvas.onwheel=e=>{e.preventDefault();zoom=Math.min(2,Math.max(.55,zoom*Math.exp(-e.deltaY*.002)));resize()}
function draw(){
 if(gpu){gpu.draw(ctx,channel===2?phaseLut:lut,view,channel,lo,hi);dirty=false;return}
 if(remap){map=projection(canvas.width,view,mesh.x);remap=false}

 render(img.data,map,channel===1?mesh.v:mesh.u,0,channel===2?phaseLut:lut,lo,hi,channel>=2?mesh.v:null,channel)
 ctx.putImageData(img,0,0);dirty=false
}
let rate=0,steps=0,stamp=performance.now(),last=stamp,credit=0,paint=0
function stats(){$('time').textContent='t = '+(mesh.count*p.dt).toFixed(2)+' · '+(gpu?'GPU':'CPU')+' · '+rate+' step/s'}
function advance(n){
 try{
   if(gpu){gpu.run(n,p);mesh.count+=n}
   else for(let i=0;i<n;i++)mesh.step()
   dirty=true;steps+=n;stats()
 }catch(e){fail(e)}
}
function fail(e){setPlaying(false);$('error').textContent=e.message;$('error').hidden=false;dirty=false}
function frame(t){
 let elapsed=Math.max(0,Math.min(100,t-last));last=t
 if(playing&&!document.hidden){
   credit=Math.min(credit+elapsed*.06*parseFloat($('speed').value),gpu?8:4)
   if(credit>=1){advance(Math.floor(credit));credit%=1}
 }
 if(spin&&!drag)rotate(vx*elapsed,vy*elapsed)
 if(t-stamp>=1000){if(gpu&&steps)try{gpu.read(mesh)}catch(e){fail(e)}rate=Math.round(steps*1000/(t-stamp));stamp=t;steps=0;stats()}
 if(dirty&&(t-paint>=30||drag||!playing)){try{draw()}catch(e){fail(e)}paint=t}
 requestAnimationFrame(frame)
}
const presetLink=new URLSearchParams(location.search).get('preset')
const requested=presets.findIndex(q=>presetLink==='cgl'?q.model===3:presetLink==='cgl-dense'?q.model===3&&q.radius===60:presetLink==='spiral'?q.spiral:presetLink==='chaos'?q.chaos:presetLink==='chaos2'&&q.chaos&&q.a===.026)
if(requested>=0){
 setSpin(false)
 if(new URLSearchParams(location.search).get('start')==='ready')startZero[presets[requested].model]=false
}
choose(Math.max(0,requested));resize();setPlaying(true);draw();requestAnimationFrame(frame)
