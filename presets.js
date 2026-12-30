const presets=[
 ['Gray–Scott','枝分かれ',0,.0545,.062,.16,.08,44,1,2400],
 ['Gray–Scott','分裂する斑点',0,.0367,.0649,.16,.08,44,1,3500],
 ['Gray–Scott','迷路',0,.029,.057,.16,.08,44,1,2200],
 ['Gray–Scott','伸びる棒',0,.058,.064,.16,.08,44,1,300,14,true],
 ['Gray–Scott','広がる輪',0,.06,.062,.16,.08,44,1,600,12],
 ['Brusselator','斑点',1,1,1.85,1,10,22,.06,1800],
 ['Schnakenberg','斑点',2,.1,.9,1,20,24,.06,1800],
 ['Brusselator','スパイラル（両極）',1,1,2.6,1,.2,52,.03,18000,null,false,true],
 ['Gray–Scott','時空カオス候補 Ⅰ',0,.022,.051,.16,.08,44,1,3000,null,false,false,true],
 ['Gray–Scott','時空カオス候補 Ⅱ',0,.026,.051,.16,.08,44,1,3000,null,false,false,true],
 ['CGL','多重スパイラル',3,0,1,1,1,48,.05,1200],
 ['CGL','密集する渦',3,0,1.4,1,1,60,.05,1200],
 ['Brusselator','縞',1,2.5,5.8,1,3.5,20,.03,4500],
 ['Brusselator','スパイラル（乱数）',1,1,2.6,1,.2,52,.03,18000],
 ['Schnakenberg','細かな斑点',2,.2,.8,1,22,44,.06,3600],
 ['Schnakenberg','曲がる縞',2,.01,.99,1,6.4,26,.06,10000],
 ['Schnakenberg','振動波',2,.08,.67,1,.2,24,.03,3000]
].map(([name,label,model,a,b,du,dv,radius,dt,steps,spots,rods,spiral,chaos])=>({name,label,model,a,b,du,dv,radius,dt,steps,spots,rods,spiral,chaos,omega:model===3?2*b:0}))
presets[12].range=[[1,4.2],[1.55,3.1]]
presets[13].randomWave=true
presets[14].range=[[.3,3.2],[.36,.95]]
presets[15].range=[[.3,1.9],[.68,1.33]]
presets[16].range=[[0,4],[0,3.8]]
if(typeof module!=='undefined')module.exports=presets
