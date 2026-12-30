function browserLanguage(locale){
 return /^ja(?:-|$)/i.test(locale)?'ja':'en'
}
const english={
 "球面調和関数で模様を分ける":"Breaking a pattern into spherical harmonics",
 "音をいろいろな周波数の波に分けるように、球面上の濃度分布も、基本の模様を重ね合わせて表せます。この基本の模様が球面調和関数です。次数 ℓ が大きいほど細かく、ここでの m は経度方向に一周したときの波の数です。":"Just as a sound can be separated into waves of different frequencies, a field on a sphere can be written as a sum of basic patterns called spherical harmonics. Higher degrees ℓ give finer detail. In these examples, m counts cycles around a circle of latitude.",
 "図は実球面調和関数の例です。黄は正、青は負、緑はゼロ付近です。反応を止めて拡散だけを進めると、どの模様が先に薄れるでしょうか。":"These are real spherical harmonics. Yellow is positive, blue is negative and green is near zero. With reactions switched off, which pattern fades first?",
 "拡散だけを進める":"Apply diffusion alone",
 "各図の数字は、最初の振幅に対する残りの割合です。τ は拡散の強さと時間をまとめた無次元量 D t / R² です。この実験は本体の計算に影響しません。":"The percentages show how much of the original amplitude remains. The dimensionless time τ = D t / R² combines diffusion, time and sphere size. This experiment runs independently of the main simulation.",
 "なぜ拡散を計算しやすいのか":"Why diffusion is simple in this basis",
 "球面上のラプラシアン Δₛ を基本の模様に作用させると、同じ模様の定数倍になります。そこで拡散は、模様ごとの係数に倍率を掛けるだけで計算できます。ℓ = 0 は球全体の平均に対応し、拡散だけでは変わりません。":"The surface Laplacian Δₛ maps each harmonic to a constant times itself. Diffusion therefore only needs a multiplier for each coefficient. The degree-zero mode represents the spherical mean, which diffusion alone preserves.",
 "シミュレーションの1ステップ":"One simulation step",
 "格子点ごとに反応を陽的オイラー法で計算します。":"Advance the reaction at each grid point with explicit Euler.",
 "経度方向のフーリエ変換と緯度方向のルジャンドル陪関数への射影で、各模様の係数を求めます。":"Compute harmonic coefficients by Fourier transformation in longitude and projection onto associated Legendre functions in latitude.",
 "係数に exp(−D ℓ(ℓ+1) Δt / R²) を掛けます。CGL では D を D(1+i c₁) に置き換え、さらに exp(iωΔt) で位相を回します。":"Multiply each coefficient by exp(−D ℓ(ℓ+1) Δt / R²). For CGL, replace D with D(1+i c₁) and rotate the phase by exp(iωΔt).",
 "逆変換で球面の格子に戻し、次の反応を計算します。":"Transform back to the spherical grid for the next reaction step.",
 "最大次数は、計算に残す最も細かい模様を決めます。上限を上げると細部を表現できますが、実際に育つ模様の大きさは反応や拡散、球の半径にも依存します。":"The maximum degree sets the finest pattern retained. Raising it allows finer detail, while the patterns that grow also depend on the reactions, diffusion and sphere radius.",
 "現在の計算設定":"Current simulation settings",

 'GPUとの接続が切れました。':'GPU connection lost.',
 'GPUとの接続が切れました。最後に読み取った状態からCPUで再生できます。':'GPU connection lost. Resume on the CPU from the last available state.',
 '表面の盛り上がり':'Surface relief','なし':'Off','弱（3%）':'Low (3%)','中（6%）':'Medium (6%)','強（10%）':'High (10%)',
 '球面調和関数の最大次数':'Max harmonic degree',
 '成り立ちと原論文':'Origins and papers','最大':'Max','細かな斑点':'Fine spots','曲がる縞':'Curved stripes','振動波':'Oscillating waves',
 'Sphere Lab ｜ 球面反応拡散シミュレーター':'Sphere Lab | Reaction–diffusion on a sphere',
 '球面反応拡散シミュレーター':'Reaction–diffusion on a sphere',
 '計算方法':'Methods','PNG 保存':'Save PNG','計算中':'Running','一時停止':'Pause','再生':'Play',
 '球面の濃度分布。ドラッグまたは矢印キーで回転':'Field on a sphere. Drag or use the arrow keys to rotate.',
 '自動回転':'Auto-rotate','視点を戻す':'Reset view',
 'ドラッグで向きを変更　·　自動回転 OFF で視点を固定':'Drag to rotate · Turn off auto-rotation to hold the view',
 '初期条件から再計算':'Restart from time zero','1ステップ進める':'Advance one step','計算速度':'Simulation speed',
 '反応モデル':'Model','開始時点':'Start from','時刻 0':'Time 0','計算済み':'Snapshot',
 '乱数を変えて再計算':'Restart with a new seed','プリセット':'Presets','パラメータ':'Parameters','標準値に戻す':'Defaults',
 '拡散係数と球の半径':'Diffusion and sphere radius','表示設定':'Appearance','表示成分':'Field','位相':'Phase','振幅':'Amplitude','配色':'Palette','閉じる':'Close',
 '枝分かれ':'Branches','分裂する斑点':'Splitting spots','迷路':'Labyrinth','伸びる棒':'Growing rods','広がる輪':'Expanding rings',
 '斑点':'Spots','縞':'Stripes','スパイラル（両極）':'Spirals · polar pair','スパイラル（乱数）':'Spirals · random start',
 '時空カオス候補 Ⅰ':'Possible chaos I','時空カオス候補 Ⅱ':'Possible chaos II','多重スパイラル':'Multiple spirals','密集する渦':'Dense vortices',
 '実部':'Real','虚部':'Imag','海と光':'Sea and light','夕焼け':'Sunset','青藍':'Indigo','藤色':'Wisteria',
 '分散 c₁':'Dispersion c₁','非線形分散 c₃':'Nonlinear dispersion c₃','供給率  F':'Feed rate F','除去率  k':'Kill rate k',
 '拡散係数  Dᵤ':'Diffusion Dᵤ','拡散係数  Dᵥ':'Diffusion Dᵥ','拡散係数 D':'Diffusion D','半径  R':'Radius R','角周波数 ω':'Angular frequency ω',
 '自動回転を止める':'Stop auto-rotation','自動回転を開始':'Start auto-rotation',
 '数値が発散しました。設定を戻して初期化してください。':'The solution diverged. Restore defaults and restart.',
 '数値が発散しました。初期化してください。':'The solution diverged. Restart the simulation.',
 '半径 R の球面で、2成分 U、V の反応と拡散を計算します。CGL では A = U + iV とします。':'Two fields U and V evolve on a sphere of radius R. For CGL, A = U + iV.',
 '時間分割と打ち切りに伴う誤差があり、微小な負値が出る場合があります。':'Splitting and truncation introduce errors, including small negative concentrations.',
 '全モデルで「時刻 0」または「計算済み」を選べます。「計算済み」は標準パラメータの保存時点に戻ります。再生ボタン左の矢印で、現在の設定のまま時刻 0 から再計算できます。1× は毎秒60ステップを目標とし、端末の処理速度によって変わります。':'All models can start at time zero or from a snapshot saved with the preset defaults. The arrow to the left of Play restarts at time zero with your current parameters. At 1× the target is 60 steps per second, subject to device speed.',
 '色は選択中の成分の値を表します。凡例の範囲外は端の色で表示し、球の立体感を出すため陰影を加えています。':'Color shows the selected field. Values outside the legend range use the nearest endpoint color. Shading conveys the shape of the sphere.'
}
function preferredLanguage(){
 try{
  const saved=localStorage.getItem('sphere-rd.language')
  if(saved==='ja'||saved==='en')return saved
 }catch{}
 return browserLanguage(typeof navigator==='undefined'?'en':navigator.language)
}
let ja=typeof document!=='undefined'&&preferredLanguage()==='ja'
function tr(key){return ja?key:english[key]??key}
const labels=[]
function translatePage(){
 document.documentElement.lang=ja?'ja':'en'
 for(const update of labels)update()
 const button=document.getElementById('language')
 button.textContent=ja?'EN':'日本語'
 button.lang=ja?'en':'ja'
 button.title=button.ariaLabel=ja?'Switch to English':'日本語に切り替える'
}
if(typeof document!=='undefined'){
 const nodes=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT)
 while(nodes.nextNode()){
  const node=nodes.currentNode,key=node.data
  if(english[key])labels.push(()=>{node.data=tr(key)})
 }
 for(const el of document.querySelectorAll('[title],[aria-label]')){
  for(const attr of ['title','aria-label']){
   const key=el.getAttribute(attr)
   if(english[key])labels.push(()=>el.setAttribute(attr,tr(key)))
  }
 }
 translatePage()
}
if(typeof module!=='undefined')module.exports={browserLanguage,english}
