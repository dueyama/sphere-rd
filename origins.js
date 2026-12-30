const origins=[
 {
  ja:'1983年、P. Gray と S. K. Scott は、温度を一定に保った撹拌槽で、同じ供給条件でも複数の安定な濃度が生じる仕組みを自己触媒反応で調べました。1993年には J. E. Pearson が拡散を含む平面上の計算で、斑点の分裂などを示しました。',
  en:'In 1983, P. Gray and S. K. Scott studied how autocatalysis in a stirred reactor at constant temperature could produce several stable concentrations under the same feed conditions. In 1993, J. E. Pearson simulated the reaction with diffusion on a plane and observed patterns including splitting spots.',
  papers:[
   ['Gray & Scott (1983)','Autocatalytic reactions in the isothermal, continuous stirred tank reactor: Isolas and other forms of multistability','10.1016/0009-2509(83)80132-8'],
   ['Pearson (1993)','Complex Patterns in a Simple System','10.1126/science.261.5118.189']
  ]
 },
 {
  ja:'1968年、I. Prigogine と R. Lefever は、外部と物質を交換する化学系で、一様な状態が不安定になり、規則的な変化や空間的な秩序が生まれる仕組みを調べました。そこで用いた反応系が後に Brusselator と呼ばれるようになりました。',
  en:'In 1968, I. Prigogine and R. Lefever studied how a uniform chemical system exchanging matter with its surroundings could lose stability and develop order in space or time. One of their reaction schemes later became known as the Brusselator.',
  papers:[['Prigogine & Lefever (1968)','Symmetry Breaking Instabilities in Dissipative Systems. II','10.1063/1.1668896']]
 },
 {
  ja:'1979年、J. Schnakenberg は、2成分の化学反応が自発的な振動を繰り返すには、最低限どんな反応が必要かを調べました。ここでは、その反応系に拡散を加えて、球面上に生じる模様を観察します。',
  en:'In 1979, J. Schnakenberg asked how few reactions a two-component chemical system needs to sustain oscillations. This simulation adds diffusion to one such reaction scheme to explore patterns on a sphere.',
  papers:[['Schnakenberg (1979)','Simple chemical reaction systems with limit cycle behaviour','10.1016/0022-5193(79)90042-0']]
 },
 {
  ja:'複素ギンツブルグ・ランダウ方程式には複数の起源があります。1971年、K. Stewartson と J. T. Stuart は、平行な板の間の流れが不安定になる付近で、波の振幅がどう変わるかを調べました。1970年代には Y. Kuramoto と T. Tsuzuki が、化学反応で起きる振動や、濃度の波が伝わり続ける仕組みを複素振幅で記述しました。',
  en:'The complex Ginzburg–Landau equation has several roots. In 1971, K. Stewartson and J. T. Stuart studied how wave amplitudes evolve near an instability in flow between parallel plates. In the 1970s, Y. Kuramoto and T. Tsuzuki used complex amplitudes to investigate chemical oscillations and persistent concentration waves.',
  papers:[
   ['Stewartson & Stuart (1971)','A non-linear instability theory for a wave system in plane Poiseuille flow','10.1017/S0022112071001733'],
   ['Kuramoto & Tsuzuki (1975)','On the Formation of Dissipative Structures in Reaction-Diffusion Systems','10.1143/PTP.54.687'],
   ['Kuramoto & Tsuzuki (1976)','Persistent Propagation of Concentration Waves in Dissipative Media Far from Thermal Equilibrium','10.1143/PTP.55.356']
  ]
 }
]
function showOrigin(id){
 const entry=origins[id]
 document.getElementById('historyText').textContent=ja?entry.ja:entry.en
 document.getElementById('papers').replaceChildren(...entry.papers.map(([author,title,doi])=>{
  const a=document.createElement('a')
  a.href='https://doi.org/'+doi
  a.textContent=author+' ↗'
  a.target='_blank'
  a.rel='noopener noreferrer'
  a.title=title
  a.setAttribute('aria-label',author+' · '+title)
  return a
 }))
}
if(typeof module!=='undefined')module.exports=origins
