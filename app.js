const $=id=>document.getElementById(id)
const icons={info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',reset:'<path d="M3 4v6h6M4 9a8.5 8.5 0 1 1 0 7"/>',focus:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><circle cx="12" cy="12" r="3"/>',rotate:'<path d="M18 8a10 5 0 1 0 3 6m-7-9 4 3-4 3"/>',step:'<path d="M5 5v14l10-7zM19 5v14"/>',pause:'<path stroke-width="4" d="M8 6v12m8-12v12"/>',play:'<path fill="currentColor" d="M6 4v16l13-8z"/>'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
const base=new Sphere()
const requestedDegree=Number(new URLSearchParams(location.search).get('degree'))
const degree=[84,128,168].includes(requestedDegree)?requestedDegree:Number($('degree').value)
let mesh=degree===84?base:new Sphere(256,degree)
const canvas=$('globe'),ctx=canvas.getContext('2d')
function verifiedGPU(mesh){
let candidate
try{if(typeof GPUModel!=='undefined'){
 candidate=new GPUModel(mesh)
 let error=0
 for(const id of (mesh===base?[0,5,6,7,10]:[10])){
   mesh.configure(id===10?{...presets[id],a:.45}:presets[id]);mesh.seed();candidate.upload(mesh)
   candidate.run(2,mesh.p);mesh.step();mesh.step()
   const ref={u:mesh.u.slice(),v:mesh.v.slice()}
   candidate.read(mesh)
   for(let i=0;i<mesh.u.length;i++)error=Math.max(error,Math.abs(mesh.u[i]-ref.u[i]),Math.abs(mesh.v[i]-ref.v[i]))
 }
 if(!(error<.0001))throw Error('GPU error '+error)
 candidate.g.canvas.addEventListener('webglcontextlost',()=>{
   // Ignore retired contexts from a deliberate resolution change.
   if(gpu!==candidate)return
   mesh.count=candidate.cpuCount
   gpu=null;batch=1;credit=0
   fail(Error('GPUとの接続が切れました。最後に読み取った状態からCPUで再生できます。'))
   remap=true;updateRelief();countCores()
 })
 candidate.error=error
 return candidate
}}catch(e){candidate?.g.getExtension('WEBGL_lose_context')?.loseContext();console.warn(e)}
return null
}
let gpu=verifiedGPU(mesh)
function gridInfo(){
 $('degree').value=String(mesh.L)
 const grid=mesh.n+' × '+mesh.w
 $('gridHint').textContent=ja?grid+' 点 · 高次ほど計算が重くなります。':grid+' grid · Higher degrees run slower.'
 $('grid').textContent=ja?
   '最大次数 ℓ = '+mesh.L+'。緯度方向はガウス・ルジャンドル求積の '+mesh.n+' 点、経度方向は等間隔の '+mesh.w+' 点です。計算済みデータは84次で作成し、高次では新しい格子に移して続けます。選んだ次数で最初から計算するには「時刻 0」を選びます。':
   'Maximum degree ℓ = '+mesh.L+' with '+mesh.n+' Gauss–Legendre latitudes and '+mesh.w+' equally spaced longitudes. Snapshots start from degree 84 and continue on the selected grid. Choose Time 0 for a full run at this degree.'
}
gridInfo()
$('degree').onchange=()=>{
 const L=Number($('degree').value)
 if(L===mesh.L)return
 try{
   gpu?.read(mesh)
   const next=L===84?base:new Sphere(256,L)
   const engine=verifiedGPU(next)
   next.configure(p)
   if(mesh.count===0)next.seed(seeds.get(index)??123)
   else mesh.transferTo(next)
   engine?.upload(next)
   gpu?.g.getExtension('WEBGL_lose_context')?.loseContext()
   gpu=engine;mesh=next;updateRelief()
   remap=dirty=true
   batch=1;steps=rate=credit=0;stamp=last=performance.now()
   countCores();stats()
 }catch(e){fail(e)}
 gridInfo()
}
let index=0,p,playing=true,spin=false,view=initialView(),vx=-.00018,vy=0,zoom=1,channel=1,lut=colors(0),palette=0,lo,hi,map,img,dirty=true,remap=true,drag=null
const fixed=x=>x.toFixed(4)
function setPlaying(on){
 playing=on
 $('play').innerHTML=icon(on?'pause':'play')
 $('play').ariaLabel=$('play').title=tr(on?'一時停止':'再生')
 $('status').lastChild.textContent=on?tr('計算中'):(ja?'一時停止':'Paused')
 $('status').style.color=on?'':'#ffd396'
}
function thumbnail(c,id){
 const f=decode(states[id][1]),g=c.getContext('2d'),pic=g.createImageData(64,64)
 if(presets[id].model===3){
   const real=decode(states[id][0])
   render(pic.data,projection(64,initialView(),base.x),real,0,phaseLut,-Math.PI,Math.PI,f,2)
   g.putImageData(pic,0,0);return
 }
 if(presets[id].spiral){
   render(pic.data,projection(64,polarView(),base.x),f,0,lut,.9,3.9)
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
const startZero=[true,true,true,true]
const seeds=new Map()
const phaseColors=['#ee617f','#ffcd62','#3ee6bb','#4395ff','#a064e9','#ee617f']
const phaseLut=Array.from({length:1024},(_,i)=>{
 const q=5*i/1023,k=Math.min(4,Math.floor(q))
 return [1,3,5].map(j=>{const v=n=>parseInt(phaseColors[n].slice(j,j+2),16);return v(k)+(q-k)*(v(k+1)-v(k))})
})
const relief=$('relief')
const initialHeight=new URLSearchParams(location.search).get('relief')
if(['3','6','10'].includes(initialHeight))relief.value=initialHeight
function updateRelief(){
 const hint=$('reliefHint')
 relief.disabled=!gpu
 if(!gpu)relief.value='0'
 hint.hidden=!!gpu&&relief.value==='0'
 hint.textContent=!gpu?(ja?'立体表示には WebGL 2 が必要です。':'Surface relief requires WebGL 2.'):
   channel===2?(ja?'色は位相、高さは実部を表します。':'Color shows phase. Height follows the real part.'):
   (ja?'表示成分の値に応じて高さが変わります。計算には影響しません。':'Height follows the displayed field. The simulation is unchanged.')
 dirty=true
}
relief.onchange=updateRelief
function legend(){
 updateRelief()
 ;[lo,hi]=p.model===3?[[-1,1],[-1,1],[-Math.PI,Math.PI],[0,1.05]][channel]:p.range?p.range[channel]:(p.spiral||p.randomWave)?[[.25,3.5],[.9,3.9]][channel]:[[[.2,1],[0,.44]],[[.5,4],[.75,2]],[[.1,3.6],[.3,1.1]]][p.model][channel]
 $('lo').textContent=lo.toFixed(2);$('hi').textContent=hi.toFixed(2)
 const complex=p.model===3
 $('fieldname').textContent=complex?tr(['実部','虚部','位相','振幅'][channel]):(ja?'濃度 ':'Concentration ')+(channel?'V':'U')
 $('scale').style.background=channel===2?'linear-gradient(90deg,'+phaseColors.join(',')+')':gradient(palette)
 if(channel===2){$('lo').textContent='−π';$('hi').textContent='+π'}
 $('colors').parentElement.hidden=channel===2
 $('u').textContent=complex?tr('実部'):'U';$('v').textContent=complex?tr('虚部'):'V'
 $('phase').hidden=$('amp').hidden=!complex
 ;['u','v','phase','amp'].forEach((id,i)=>$(id).classList.toggle('active',channel===i))
 dirty=true
}
const gradient=i=>'linear-gradient(90deg,'+palettes[i].join(',')+')'
palettes.forEach((_,i)=>{
 let b=document.createElement('button');b.dataset.label=['海と光','夕焼け','青藍','藤色'][i];b.title=tr(b.dataset.label);b.ariaLabel=b.title;b.style.background=gradient(i);b.classList.toggle('active',!i)
 b.onclick=()=>{palette=i;lut=colors(i);legend();Array.from($('colors').children).forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.choice canvas').forEach(c=>thumbnail(c,+c.dataset.id))}
 $('colors').append(b)
})
function controls(){
 $('params').replaceChildren();$('extra').replaceChildren()
 const specs=p.model===3?[['a','分散 c₁',-2,2,.01],['b','非線形分散 c₃',-2,2,.01]]:p.model?[[ 'a','a',.01,p.model===1?3:2,.01],['b','b',.1,p.model===1?7:3,.01]]:[['a','供給率  F',.005,.1,.0001],['b','除去率  k',.03,.08,.0001]]
 specs.push(['du','拡散係数  Dᵤ',.01,p.model?3:.4,.01],['dv','拡散係数  Dᵥ',.01,p.model?30:.3,.01],['radius','半径  R',12,72,1])
 if(p.model===3){specs.splice(3,1);specs[2][1]='拡散係数 D';specs.splice(2,0,['omega','角周波数 ω',-4,4,.05])}
 specs.forEach(([key,title,min,max,step],j)=>{
   let l=document.createElement('label'),o=document.createElement('output'),r=document.createElement('input')
   l.append(tr(title),o,r);$(j<(p.model===3?3:2)?'params':'extra').append(l)
   Object.assign(r,{type:'range',min,max,step,value:p[key]})
   function update(){
     o.value=(+r.value).toFixed(step===1?0:step===.01?2:4)
     r.style.background='linear-gradient(to right,var(--mint) '+(r.value-min)/(max-min)*100+'%,#343e4d 0)'
   }
   r.oninput=()=>{p[key]=+r.value;mesh.configure(p);update();if(!playing&&p.model===1)countCores();document.querySelector('.selected')?.classList.remove('selected')}
   update()
 })
}
function reset(fromZero){
 $('error').hidden=true;mesh.configure(p)
 if(fromZero)mesh.seed(seeds.get(index)??123)
 else{
   [base.u,base.v]=states[index].map(decode)
   base.count=p.steps
   if(mesh!==base)base.transferTo(mesh)
 }
 gpu?.upload(mesh);dirty=true;stats();countCores()
}
function polarView(){return [1,0,0,0,0,-1,0,1,0]}
const explanations=()=>ja?[
 'V が U を消費して増える反応です。供給率 F と除去率 k で斑点や枝の成長が変わります。',
 'U と V が互いに変換される反応です。斑点や縞、回転する波を比較できます。',
 'U が2個と V が1個から U が3個になる反応です。供給量 a、b と拡散の違いで模様が変わります。',
 '振動の強さとタイミングを扱う複素ギンツブルグ・ランダウ方程式です。位相と振幅で渦を観察できます。'
]:[
 'V grows by consuming U. Feed and removal rates control how spots and branches spread.',
 'U and V convert into one another. Compare spots, stripes and rotating waves.',
 'Two U molecules and one V produce three U. The feeds a and b and the diffusion rates shape the pattern.',
 'The complex Ginzburg–Landau equation describes oscillations. Compare phase and amplitude to locate vortex cores.'
]
function choose(id){
 const previous=p?.model
 index=id;p={...presets[id]};$('model').selectedIndex=p.model
 if(p.model!==previous)channel=p.model===3?2:1
 $('random').hidden=!!p.spiral
 renderChoices(id,true)
 if(p.spiral){view=polarView();remap=true}
 if(startZero[p.model])controls()
 legend();begin(startZero[p.model])
}
function renderChoices(id,selected){
 $('about').textContent=explanations()[p.model]+(slugs[id]==='bands'?
  (ja?' 初めは点が混じります。「計算済み」では1万ステップ後の長い縞を観察できます。':' Early spots can merge into bands. Choose Snapshot to see the stripes after 10,000 steps.'):'')
 showOrigin(p.model)
 document.querySelector('h1').textContent=p.name
 $('choices').replaceChildren()
 for(const i of (p.model===1?[5,12,13,7]:presets.map((_,i)=>i))){
   const q=presets[i]
   if(q.model!==p.model)continue
   let b=document.createElement('button')
   b.className='choice'+(selected&&i===id?' selected':'')
   b.innerHTML='<canvas width="64" height="64" data-id="'+i+'"></canvas><span>'+tr(q.label)+'<span class="values">'+(p.model===3?'c₁ ':p.model?'a ':'F ')+fixed(q.a)+'   '+(p.model===3?'c₃ ':p.model?'b ':'k ')+fixed(q.b)+'</span></span>'
   b.onclick=()=>choose(i);$('choices').append(b);thumbnail(b.firstChild,i)
 }
}
$('language').onclick=()=>{
 ja=!ja
 try{localStorage.setItem('sphere-rd.language',ja?'ja':'en')}catch{}
 translatePage()
 renderChoices(index,!!document.querySelector('.choice.selected'))
 controls();gridInfo();legend();setPlaying(playing);setSpin(spin);countCores()
 for(const b of $('colors').children)b.title=b.ariaLabel=tr(b.dataset.label)
 if(!$('error').hidden)$('error').textContent=tr($('error').dataset.message)
}
function begin(zero){
 if(!zero){restoreDefaults()}
 startZero[p.model]=zero
 $('zero').ariaPressed=String(zero);$('ready').ariaPressed=String(!zero)
 $('zero').classList.toggle('active',zero);$('ready').classList.toggle('active',!zero)
 reset(zero)
 rate=steps=credit=0;stamp=last=performance.now();stats()
}
$('model').onchange=e=>choose(presets.findIndex(q=>q.model===e.target.selectedIndex))
$('restart').onclick=$('zero').onclick=()=>begin(true)
$('ready').onclick=()=>begin(false)
$('random').onclick=()=>{seeds.set(index,crypto.getRandomValues(new Uint32Array(1))[0]);begin(true)}
$('phase').onclick=()=>{channel=2;legend()};$('amp').onclick=()=>{channel=3;legend()}
function restoreDefaults(){
 p={...presets[index]}
 controls()
 mesh.configure(p)
 document.querySelectorAll('.choice').forEach(b=>b.classList.toggle('selected',+b.firstChild.dataset.id===index))
}
$('defaults').onclick=()=>{restoreDefaults();if(!playing)countCores()}
function refreshPaused(){
 try{
   gpu?.read(mesh);countCores()
   steps=rate=credit=0;stats()
 }catch(e){fail(e)}
}
$('play').onclick=()=>{
 setPlaying(!playing)
 if(!playing)refreshPaused()
 else{
   $('error').hidden=true
   stamp=last=performance.now()
 }
}
$('step').onclick=()=>{setPlaying(false);advance(1);refreshPaused()}
function setSpin(enabled){
 spin=enabled
 $('spin').ariaPressed=String(spin)
 $('spin').innerHTML=icon('rotate')+tr('自動回転')+' '+(spin?'ON':'OFF')
 $('spin').title=tr(spin?'自動回転を止める':'自動回転を開始')
}
$('spin').onclick=()=>setSpin(!spin)
setSpin(true)
$('u').onclick=()=>{channel=0;legend()};$('v').onclick=()=>{channel=1;legend()}
$('home').onclick=()=>{vx=-.00018;vy=0;view=p.spiral?polarView():initialView();zoom=1;resize()}
$('info').onclick=()=>{
 if(!$('examples').childElementCount)setupExamples()
 $('formula').textContent=(p.model===3?'':(ja?'反応項（拡散は下記）':'Reaction terms (diffusion below)')+'\n')+['U′ = F(1−U) − UV²\nV′ = UV² − (F+k)V','U′ = a − (b+1)U + U²V\nV′ = bU − U²V','U′ = a − U + U²V\nV′ = b − U²V','∂ₜA = (1+iω)A + D(1+i c₁)ΔₛA − (1+i c₃)|A|²A'][p.model]
 const method=gpu?'GPU · WebGL 2 ('+(ja?'起動時の2ステップ検査でのCPUとの最大絶対差 ':'max CPU difference in the two-step startup check ')+gpu.error.toExponential(2)+')':'CPU · JavaScript'
 const init=p.spiral?(ja?'両極に位相の特異点を設け、渦の腕は計算で形成されます。':'The initial phase winds around the polar axis. Spiral arms develop during the simulation.'):
  p.model===3?(ja?'独立な一様乱数で実部と虚部を初期化し、位相回転には exp(iωΔt) を使います。':'Real and imaginary parts start from independent uniform noise. The phase rotation uses exp(iωΔt).'):
  p.model?(ja?'一様定常解に乱数で摂動を加えます。':'Uniform noise perturbs the homogeneous steady state.'):
  (ja?(p.spots||64)+' 個の'+(p.rods?'短い棒':'点')+'から開始します。':'Start with '+(p.spots||64)+(p.rods?' short rods.':' spots.'))
 const seed=startZero[p.model]?(seeds.get(index)??123):123
 const modes=(mesh.L+1)**2,angle=(360/mesh.L).toFixed(1)
 $('resolution').textContent=ja?
  '1成分あたり '+modes+' 個の実球面調和モードを使います。赤道を一周する波なら最大 '+mesh.L+' 周期で、最短波長は約 '+angle+' 度です。これは表現の限界で、精度の保証ではありません。ズームしても計算の解像度は変わりません。':
  'Each field uses '+modes+' real spherical harmonic modes. Up to '+mesh.L+' cycles fit around the equator, a shortest wavelength of about '+angle+'°. This is a representation limit, not an accuracy guarantee. Zoom changes only the view.'
 const note=p.model===3?(ja?' 渦の推定数は複素振幅の原点を囲む位相の巻き数から求めます。正負は巻き方向を表します。初期のノイズや格子の粗さで誤差が生じます。':' Estimated cores count phase windings around zero complex amplitude. Signs indicate winding direction. Initial noise and grid resolution affect the count.'):p.randomWave||p.spiral?(ja?' 渦の推定数は定常点の周りの位相の巻き数から求めます。初期のノイズや格子の粗さで誤差が生じます。':' Estimated cores use phase winding around the steady state. Initial noise and grid resolution affect the count.'):''
 $('data').textContent='Δt = '+p.dt+' · '+method+' · '+init+(p.spiral?'':(ja?' 乱数シード ':' Seed ')+seed)+note
 document.querySelector('dialog').showModal()
 document.querySelector('dialog').scrollTop=0
}
$('close').onclick=()=>document.querySelector('dialog').close()
$('save').onclick=()=>{draw();let a=document.createElement('a');a.href=canvas.toDataURL();a.download=p.name+'-'+mesh.count+'.png';a.click()}
function resize(){
 let size=Math.max(1,Math.floor(Math.min($('view').clientWidth,$('view').clientHeight)*zoom))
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
 if(gpu){gpu.draw(ctx,channel===2?phaseLut:lut,view,channel,lo,hi,+relief.value/100);dirty=false;return}
 if(!canvas.width)return
 if(remap){map=projection(canvas.width,view,mesh.x);remap=false}

 render(img.data,map,channel===1?mesh.v:mesh.u,0,channel===2?phaseLut:lut,lo,hi,channel>=2?mesh.v:null,channel)
 ctx.putImageData(img,0,0);dirty=false
}
let rate=0,steps=0,stamp=performance.now(),last=stamp,credit=0,paint=0
function stats(){$('time').textContent='t = '+(mesh.count*p.dt).toFixed(2)+' · '+(gpu?'GPU':'CPU')+' · ℓ='+mesh.L+' · '+rate+' step/s'}
function countCores(){
 const el=$('cores')
 el.hidden=!(p.model===3||p.randomWave||p.spiral)
 if(!el.hidden){
   const [minus,plus]=waveCount(mesh)
   el.textContent=(ja?'推定渦数 ':'Estimated cores ')+(minus+plus)+'  (+'+plus+' / −'+minus+')'
 }
}
function advance(n){
 try{
   if(gpu){gpu.run(n,p);mesh.count+=n}
   else for(let i=0;i<n;i++)mesh.step()
   dirty=true;steps+=n;stats()
 }catch(e){fail(e)}
}
function fail(e){setPlaying(false);steps=rate=0;stats();$('error').dataset.message=e.message;$('error').textContent=tr(e.message);$('error').hidden=false;dirty=false}
let batch=12
function frame(t){
 let elapsed=Math.max(0,Math.min(100,t-last));last=t
 if(playing&&!document.hidden){
   if($('speed').value==='max'){
     const start=performance.now()
     advance(batch)
     try{gpu?.sync()}catch(e){fail(e)}
     const duration=Math.max(1,performance.now()-start)
     batch=Math.max(1,Math.min(128,Math.round(batch*Math.min(1.5,(gpu?22:12)/duration))))
   }else{
     credit=Math.min(credit+elapsed*.06*parseFloat($('speed').value),gpu?32:5)
     if(credit>=1){advance(Math.floor(credit));credit%=1}
   }
 }
 if(spin&&!drag)rotate(vx*elapsed,vy*elapsed)
 if(t-stamp>=1000){if(steps)try{gpu?.read(mesh);countCores()}catch(e){fail(e)}rate=Math.round(steps*1000/(t-stamp));stamp=t;steps=0;stats()}
 if(dirty&&(t-paint>=30||drag||!playing)){try{draw()}catch(e){fail(e)}paint=t}
 requestAnimationFrame(frame)
}
const presetLink=new URLSearchParams(location.search).get('preset')
const slugs=['branches','spots','maze','rods','rings','brusselator','schnakenberg','spiral','chaos','chaos2','cgl','cgl-dense','stripes','random-spirals','fine-spots','bands','waves']
const requested=slugs.indexOf(presetLink)
if(requested>=0)setSpin(false)
const first=Math.max(0,requested)
if(new URLSearchParams(location.search).get('start')==='ready')startZero[presets[first].model]=false
choose(first);resize();setPlaying(true);draw();requestAnimationFrame(frame)

function setupExamples(){
 const size=192,projectionMap=projection(size,initialView(),base.x)
 const ramp=colors(0)
 const examples=[2,6,16].map(l=>{
   const m=l/2,field=harmonicExample(base,l,m)
   const fig=document.createElement('figure'),ball=document.createElement('canvas')
   const caption=document.createElement('figcaption'),pct=document.createElement('strong')
   ball.width=ball.height=size
   ball.setAttribute('aria-hidden','true')
   caption.append('ℓ='+l+' · m='+m,pct)
   fig.append(ball,caption);$('examples').append(fig)
   const brush=ball.getContext('2d'),pic=brush.createImageData(size,size)
   return tau=>{
     const amp=Math.exp(-l*(l+1)*tau)
     render(pic.data,projectionMap,field,0,ramp,-1/amp,1/amp)
     brush.putImageData(pic,0,0)
     pct.textContent=(100*amp).toFixed(1)+'%'
   }
 })
 $('tau').oninput=()=>{
   const tau=Number($('tau').value)/1000
   $('tauValue').value='τ = '+tau.toFixed(3)
   for(const show of examples)show(tau)
 }
 $('tau').oninput()
}
if(new URLSearchParams(location.search).get('guide')==='1')$('info').click()
