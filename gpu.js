// Each pixel packs Re(U,V), Im(U,V). A 256-point DFT is evaluated only for m=0…84.
class GPUModel {
 constructor(mesh){
  const gl=this.g=document.createElement('canvas').getContext('webgl2',{antialias:false,preserveDrawingBuffer:true})
  if(!gl?.getExtension('EXT_color_buffer_float'))throw Error('浮動小数点描画に非対応')
  const T=gl.TEXTURE_2D,F=gl.FRAMEBUFFER
  this.buf=new Float32Array(256*128*4)
  function texture(w,h,data=null,mono=false){
   const t=gl.createTexture()
   gl.bindTexture(T,t)
   for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T,k,gl.NEAREST)
   gl.texImage2D(T,0,mono?gl.R32F:gl.RGBA32F,w,h,0,mono?gl.RED:gl.RGBA,gl.FLOAT,data)
   const fb=gl.createFramebuffer()
   gl.bindFramebuffer(F,fb);gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,t,0)
   if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('float framebuffer')
   return {t,fb,w,h}
  }
  const basis=new Float32Array(85*85*128),wave=new Float32Array(256*85*4)
  for(let m=0,k=0;m<=84;m++){
   for(let l=m;l<=84;l++)for(let j=0;j<64;j++){
    let offset=(m*85+l)*128
    basis[offset+j]=mesh.P[k];basis[offset+127-j]=mesh.P[k++]*((l-m)%2?-1:1)
   }
   for(let i=0;i<256;i++){
    let a=(m*256+i)*4
    wave[a]=mesh.cos[(i*m)&255];wave[a+1]=mesh.sin[(i*m)&255]
   }
  }
  const P=texture(128,7225,basis,true),W=texture(128,1,Float32Array.from(mesh.weights),true),D=texture(256,85,wave)
  const A=this.state=texture(256,128),B=texture(256,128),C=texture(85,128),H=texture(85,85)
  function shader(type,code){
   const s=gl.createShader(type)
   gl.shaderSource(s,'#version 300 es\nprecision highp float; precision highp int;\n'+code)
   gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   return s
  }
  const vert=shader(gl.VERTEX_SHADER,'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}')
  function pass(target,textures,body){
   const prog=gl.createProgram()
   gl.attachShader(prog,vert)
   gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
    uniform highp sampler2D src, aux, wt;
    uniform mat3 orientation;
    uniform vec4 prm;
    uniform float omega;
    uniform vec2 diffusion;
    out vec4 result;
    void main(){
      int x=int(gl_FragCoord.x), y=int(gl_FragCoord.y);
      vec4 acc=vec4(0.);
      ${body}
      result=acc;
    }`))
   gl.linkProgram(prog)
   if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
   gl.useProgram(prog)
   const omega=gl.getUniformLocation(prog,'omega')
   const orientation=gl.getUniformLocation(prog,'orientation')
   const params=gl.getUniformLocation(prog,'prm'),diff=gl.getUniformLocation(prog,'diffusion')
   textures.forEach((_,i)=>gl.uniform1i(gl.getUniformLocation(prog,['src','aux','wt'][i]),i))
   return p=>{
    gl.useProgram(prog);gl.bindFramebuffer(F,target?.fb||null)
    gl.viewport(0,0,target?.w||gl.canvas.width,target?.h||gl.canvas.height)
    textures.forEach(({t},i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(T,t)})
    if(orientation)gl.uniformMatrix3fv(orientation,false,p.view)
    if(omega)gl.uniform1f(omega,p.omega||0)
    if(params)gl.uniform4f(params,p.a,p.b,p.dt,p.model)
    if(p.view)gl.uniform2f(diff,p.du,p.dv)
    else if(diff)gl.uniform2f(diff,p.du*p.dt/p.radius**2,(p.model===3?p.du:p.dv)*p.dt/p.radius**2)
    gl.drawArrays(gl.TRIANGLES,0,3)
   }
  }
  this.passes=[
   pass(B,[A],`
    vec2 v=texelFetch(src,ivec2(x,y),0).xy;
    float u=v.x,w=v.y,a=prm.x,b=prm.y;
    float q=u*w*(prm.w<.5?w:u);
    vec2 r=prm.w<.5?vec2(a*(1.-u)-q,q-(a+b)*w):
           prm.w<1.5?vec2(a-(b+1.)*u+q,b*u-q):prm.w<2.5?vec2(a-u+q,b-q):
           v-dot(v,v)*(v+b*vec2(-w,u));
    acc.xy=v+prm.z*r;`),
   pass(C,[B,D],`
    for(int i=0;i<256;i++){
     vec2 v=texelFetch(src,ivec2(i,y),0).xy;
     vec2 d=texelFetch(aux,ivec2(i,x),0).xy;
     acc+=vec4(v*d.x,-v*d.y);
    }
    acc/=256.;`),
   pass(H,[C,P,W],`
    if(x<=y){
     for(int i=0;i<128;i++){
      float q=texelFetch(aux,ivec2(i,x*85+y),0).r*texelFetch(wt,ivec2(i,0),0).r;
      acc+=texelFetch(src,ivec2(x,i),0)*q;
     }
     float ll=float(y*(y+1));
     acc*=exp(-ll*diffusion).xyxy;
     if(prm.w>2.5){
       float theta=ll*diffusion.x*prm.x-omega*prm.z;
       acc=cos(theta)*acc+sin(theta)*vec4(acc.y,-acc.x,acc.w,-acc.z);
     }
    }`),
   pass(C,[H,P],`
    for(int l=x;l<=84;l++)acc+=texelFetch(src,ivec2(x,l),0)*texelFetch(aux,ivec2(y,x*85+l),0).r;`),
   pass(A,[C,D],`
    acc.xy=texelFetch(src,ivec2(0,y),0).xy;
    for(int m=1;m<=84;m++){
     vec4 v=texelFetch(src,ivec2(m,y),0);
     vec2 d=texelFetch(aux,ivec2(x,m),0).xy;
     acc.xy+=2.*(v.xy*d.x-v.zw*d.y);
    }`)
  ]
  this.lut=texture(1024,1)
  this.display=pass(null,[A,this.lut],`
   vec2 xy=2.*gl_FragCoord.xy/prm.x-1.;
   float z2=1.-dot(xy,xy);
   vec3 n=vec3(xy,sqrt(max(z2,0.)));
   vec3 r=orientation*n;
   float u=(atan(r.x,r.z)+prm.y)*40.74366543;
   float v=clamp(acos(clamp(r.y,-1.,1.))*40.90282-.75,-.5,127.5);
   int j=int(floor(u))&255,k=int(floor(v));
   vec2 t=fract(vec2(u,v)),t2=t*t,t3=t2*t;
   mat4x2 weights=mat4x2(-.5*t+t2-.5*t3,1.-2.5*t2+1.5*t3,.5*t+2.*t2-1.5*t3,-.5*t2+.5*t3);
   vec2 vals=vec2(0.);
   for(int b=0;b<4;b++){
    int row=k+b-1;
    int shift=(row<0||row>127)?128:0;
    row=row<0?-row-1:row>127?255-row:row;
    for(int a=0;a<4;a++)
     vals+=texelFetch(src,ivec2((j+a-1+shift)&255,row),0).xy*weights[a].x*weights[b].y;
   }
   float value=prm.w<.5?vals.x:prm.w<1.5?vals.y:prm.w<2.5?atan(vals.y,vals.x):length(vals);
   float q=clamp((value-diffusion.x)/diffusion.y,0.,1.);
   float relief=prm.w==2.?0.:q;
   vec3 grad=vec3(dFdx(relief),dFdy(relief),0.)*prm.x*.012;
   vec3 N=normalize(n-grad+n*dot(n,grad));
   vec3 L=normalize(vec3(-.55,.68,.85)),H=normalize(L+vec3(0.,0.,1.));
   float rim=pow(1.-n.z,3.);
   vec3 base=texelFetch(aux,ivec2(int(q*1023.),0),0).rgb;
   vec3 rgb=base*(.31+.76*max(dot(N,L),0.)+.08*n.z)
      +vec3(.18,.27,.32)*rim+vec3(.13,.18,.21)*pow(max(0.,dot(N,H)),32.)
      +vec3(.04,.07,.10)*max(0.,dot(n,L));
   acc=z2>0.?vec4(rgb,1.):vec4(0.);`)
 }
 draw(ctx,lut,view,ch,min,max){
  const g=this.g,w=ctx.canvas.width
  if(g.canvas.width!==w||g.canvas.height!==w)g.canvas.width=g.canvas.height=w
  if(this.last!==lut){
   this.last=lut
   g.bindTexture(g.TEXTURE_2D,this.lut.t)
   g.texSubImage2D(g.TEXTURE_2D,0,0,0,1024,1,g.RGBA,g.FLOAT,new Float32Array(lut.flatMap(row=>[...row.map(x=>x/255),1])))
  }
  this.display({a:w,b:0,dt:0,model:ch,du:min,dv:max-min,radius:1,view})
  ctx.clearRect(0,0,w,w);ctx.drawImage(g.canvas,0,0)
 }
 upload(mesh){
  const g=this.g
  for(let i=0;i<mesh.u.length;i++){this.buf[4*i]=mesh.u[i];this.buf[4*i+1]=mesh.v[i]}
  g.bindTexture(g.TEXTURE_2D,this.state.t)
  g.texSubImage2D(g.TEXTURE_2D,0,0,0,256,128,g.RGBA,g.FLOAT,this.buf)
 }
 run(n,p){for(let i=0;i<n;i++)for(let pass of this.passes)pass(p)}
 read(mesh){
  const g=this.g
  g.bindFramebuffer(g.FRAMEBUFFER,this.state.fb)
  g.readPixels(0,0,256,128,g.RGBA,g.FLOAT,this.buf)
  for(let i=0;i<mesh.u.length;i++){mesh.u[i]=this.buf[4*i];mesh.v[i]=this.buf[4*i+1]}
  if(!Number.isFinite(mesh.u[0]+mesh.v[0]))throw Error('数値が発散しました。初期化してください。')
 }
}
