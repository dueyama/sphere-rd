// Column-major inverse view transform. Keep the axis fixed in screen space.
function turn(matrix,dx,dy){
 const angle=Math.hypot(dx,dy)
 if(!angle)return matrix
 const a=dx/angle,b=dy/angle,s=Math.sin(angle),c=Math.cos(angle),t=1-c
 const next=[]
 for(let i=0;i<3;i++){
  const x=matrix[i],y=matrix[i+3],z=matrix[i+6]
  const tangent=a*x-b*y
  next[i]=x+a*(s*z-t*tangent)
  next[i+3]=y-b*(s*z-t*tangent)
  next[i+6]=c*z-s*tangent
 }
 return next
}
function initialView(){
 return turn(turn([1,0,0,0,1,0,0,0,1],-2.65,0),0,-.24)
}
// Only the displacement sets the axis. No release speed or timing threshold.
function spinDirection(dx,dy,vx,vy){
 const length=Math.hypot(dx,dy)
 if(length<4)return [vx,vy]
 return [.00018*dx/length,.00018*dy/length]
}
if(typeof module!=='undefined')module.exports={turn,initialView,spinDirection}
