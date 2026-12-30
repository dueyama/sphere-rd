// Offset a single phase winding so that its zeros are 120° apart.
// Locate U=a,V=b/a by linear interpolation on each triangulated grid cell.
const Sphere=require('./solver'),p=require('./presets').find(q=>q.spiral)
const s=new Sphere()
s.configure(p);s.seed()
for(let i=0;i<s.u.length;i++){s.u[i]-=.15;s.v[i]+=.15}
function distance(){
 const pts=[]
 for(let j=0;j<127;j++)for(let k=0;k<256;k++){
  const i=j*256+k,h=j*256+((k+1)%256)
  const x=s.u[i]-1,y=s.u[h]-1,z=s.u[i+256]-1,w=s.u[h+256]-1
  if(Math.min(x,y,z,w)>0||Math.max(x,y,z,w)<0)continue
  for(const [a,b,c] of [[i,h,i+256],[h+256,i+256,h]]){
   const u=s.u[a]-1,v=s.v[a]-2.6,dx=s.u[b]-s.u[a],dy=s.u[c]-s.u[a],ex=s.v[b]-s.v[a],ey=s.v[c]-s.v[a],d=dx*ey-ex*dy
   if(Math.abs(d)<1e-15)continue
   let r=(v*dy-u*ey)/d,t=(u*ex-v*dx)/d
   if(!(r>=0&&t>=0&&r+t<=1))continue
   if(a!==i){r=1-r;t=1-t}
   const Z=s.x[j]*(1-t)+s.x[j+1]*t,R=Math.sqrt(1-Z*Z),q=(k+r)*Math.PI/128
   pts.push([R*Math.cos(q),R*Math.sin(q),Z])
  }
 }
 if(pts.length!==2)throw Error('cores '+pts.length)
 console.log(s.count,Math.acos(pts[0].reduce((sum,x,i)=>sum+x*pts[1][i],0))*180/Math.PI)
}
distance()
for(let j=1;j<=18000;j++){s.step();if([500,1000,2000,4000,6000,12000,18000].includes(j))distance()}
