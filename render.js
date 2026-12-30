const palettes=[
 ['#051432','#093f66','#087f91','#23c6b3','#91f2cd','#fff2ad'],
 ['#1c103a','#552683','#c04288','#fa7650','#ffbf65','#fff4c0'],
 ['#0a1326','#213d93','#4268db','#849aff','#cedaff','#ffffff'],
 ['#130e22','#453261','#996bb3','#ed97bd','#ffcdd3','#fff7e8']
]
function decode([lo,hi,base]){
  const buf=Uint8Array.from(atob(base),c=>c.charCodeAt(0))
  return Float64Array.from(new Uint16Array(buf.buffer),v=>lo+(hi-lo)*v/65535)
}
function colors(id){
  const stops=palettes[id].map(s=>s.slice(1).match(/../g).map(a=>parseInt(a,16)))
  return Array.from({length:1024},(_,i)=>{
    let q=i*5/1023,j=Math.min(4,Math.floor(q))
    return stops[j].map((v,k)=>v+(q-j)*(stops[j+1][k]-v))
  })
}
function projection(size,m,lat){
  const map=new Float32Array(size*size*3)
  for(let i=0,k=0;i<size;i++)for(let j=0;j<size;j++,k+=3){
    let x=(2*j+1)/size-1,y=1-(2*i+1)/size,z=1-x*x-y*y
    if(z<=0)continue
    z=Math.sqrt(z)
    let u=m[1]*x+m[4]*y+m[7]*z,b=0,e=lat.length-1
    while(e-b>1){let m=(b+e)>>1;if(lat[m]>u)b=m;else e=m}
    map[k]=Math.atan2(m[0]*x+m[3]*y+m[6]*z,m[2]*x+m[5]*y+m[8]*z)*lat.length/Math.PI+2*lat.length
    map[k+1]=Math.max(0,Math.min(lat.length-1.00002,b+(lat[b]-u)/(lat[b]-lat[e])))
    map[k+2]=.48+.54*Math.max(0,.82*z-.36*x+.44*y)+.24*(1-z)**5
  }
  return map
}
function render(data,map,f,yaw,lut,lo,hi,imag=null,mode=0){
  const w=Math.sqrt(2*f.length),shift=(yaw/(Math.PI*2)%1+1)*w
  for(let i=0,k=0;i<data.length;i+=4,k+=3){
    let light=map[k+2]
    if(!light){data[i+3]=0;continue}
    let x=map[k]+shift,y=map[k+1],a=x|0,b=y|0,r=x-a,t=y-b
    let j=b*w+(a&(w-1)),h=b*w+((a+1)&(w-1))
    let v=(f[j]*(1-r)+f[h]*r)*(1-t)+(f[j+w]*(1-r)+f[h+w]*r)*t
    if(imag){
      let y=(imag[j]*(1-r)+imag[h]*r)*(1-t)+(imag[j+w]*(1-r)+imag[h+w]*r)*t
      v=mode===2?Math.atan2(y,v):Math.hypot(v,y)
    }
    const color=lut[Math.max(0,Math.min(1023,((v-lo)*1023/(hi-lo))|0))]
    data[i]=color[0]*light;data[i+1]=color[1]*light;data[i+2]=color[2]*light;data[i+3]=255
  }
}

// Real cosine harmonics, using the same latitude table as the solver.
// Normalize only for display, before applying the diffusion multiplier.
function harmonicExample(mesh,l,m){
 const {n,w,L,P,cos}=mesh,h=n/2
 const offset=(m*L-m*(m-1)/2+l)*h
 const peak=Math.max(...P.subarray(offset,offset+h).map(Math.abs))
 return Float64Array.from(mesh.u,(_,i)=>{
   const row=Math.floor(i/w)
   const sign=row>=h&&(l-m)%2?-1:1
   return sign*P[offset+Math.min(row,n-1-row)]*cos[(i*m)%w]/peak
 })
}
if(typeof module!=='undefined')module.exports={harmonicExample}
