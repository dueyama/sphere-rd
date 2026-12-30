// Each pixel packs Re(U,V), Im(U,V). Evaluate the longitude DFT only for orders m=0…L.
class GPUModel {
 constructor(mesh){
  const gl=this.g=document.createElement('canvas').getContext('webgl2',{antialias:false,preserveDrawingBuffer:true})
  if(!gl?.getExtension('EXT_color_buffer_float'))throw Error('浮動小数点描画に非対応')
  const T=gl.TEXTURE_2D,F=gl.FRAMEBUFFER
  const {n,w,L}=mesh,M=L+1
  this.buf=new Float32Array(w*n*4)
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
  // Pack eight latitude vectors per row to fit WebGL texture limits.
  const rows=Math.ceil(M*M/8)
  const basis=new Float32Array(rows*8*n),wave=new Float32Array(w*M*4)
  for(let m=0,k=0;m<=L;m++){
   for(let l=m;l<=L;l++)for(let j=0;j<n/2;j++){
    let offset=(m*M+l)*n
    basis[offset+j]=mesh.P[k];basis[offset+n-1-j]=mesh.P[k++]*((l-m)%2?-1:1)
   }
   for(let i=0;i<w;i++){
    let a=(m*w+i)*4
    wave[a]=mesh.cos[(i*m)%w];wave[a+1]=mesh.sin[(i*m)%w]
   }
  }
  const P=texture(n*8,rows,basis,true),W=texture(n,1,Float32Array.from(mesh.weights),true),D=texture(w,M,wave)
  const A=this.state=texture(w,n),B=texture(w,n),C=texture(M,n),H=texture(M,M)
  // Two-stage Fourier transform: longitude = r + K*j, order = t + J*q.
  // F stores the complex U,V pair at (r,t) for each latitude.
  const K=16,J=w/K,Ftmp=texture(w,n)
  const rotate=`
    vec4 rotatePair(vec4 v,vec2 d){
      return v*d.x+vec4(-v.zw,v.xy)*d.y;
    }`
  function shader(type,code){
   const s=gl.createShader(type)
   gl.shaderSource(s,'#version 300 es\nprecision highp float; precision highp int;\n'+code)
   gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   return s
  }
  const vert=shader(gl.VERTEX_SHADER,'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}')
  function pass(target,textures,body,surface=null){
   const prog=gl.createProgram()
   gl.attachShader(prog,surface?shader(gl.VERTEX_SHADER,surface):vert)
   gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
    uniform highp sampler2D src, aux, wt;
    uniform mat3 orientation;
    uniform vec4 prm;
    uniform float omega;
    uniform vec2 diffusion;
    ${surface?'in vec2 field; in vec3 normal, radial;':''}
    out vec4 result;
    ${rotate}
    float basis(int j,int m,int l){
      int i=m*${M}+l;
      return texelFetch(aux,ivec2((i&7)*${n}+j,i>>3),0).r;
    }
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
    if(surface){
      gl.enable(gl.DEPTH_TEST)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
      gl.drawElements(gl.TRIANGLE_STRIP,indexCount,gl.UNSIGNED_INT,0)
      gl.disable(gl.DEPTH_TEST)
    }else gl.drawArrays(gl.TRIANGLES,0,3)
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
   pass(Ftmp,[B,D],`
    int r=x%${K},t=x/${K};
    for(int j=0;j<${J};j++){
     vec2 v=texelFetch(src,ivec2(r+j*${K},y),0).xy;
     vec2 d=texelFetch(aux,ivec2(j*${K},t),0).xy;
     acc+=vec4(v*d.x,-v*d.y);
    }`),
   pass(C,[Ftmp,D],`
    int offset=(x%${J})*${K};
    for(int r=0;r<${K};r++){
     vec4 v=texelFetch(src,ivec2(offset+r,y),0);
     vec2 d=texelFetch(aux,ivec2(r,x),0).xy;
     acc+=rotatePair(v,vec2(d.x,-d.y));
    }
    acc/=${w}.;`),
   pass(H,[C,P,W],`
    if(x<=y){
     for(int i=0;i<${n};i++){
      float q=basis(i,x,y)*texelFetch(wt,ivec2(i,0),0).r;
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
    for(int l=x;l<=${L};l++)acc+=texelFetch(src,ivec2(x,l),0)*basis(y,x,l);`),
   pass(Ftmp,[C,D],`
    int r=x%${K},t=x/${K};
    for(int m=t;m<=${L};m+=${J}){
     vec4 v=texelFetch(src,ivec2(m,y),0);
     vec2 d=texelFetch(aux,ivec2(r,m),0).xy;
     acc+=rotatePair(v,d)*(m==0?1.:2.);
    }`),
   pass(A,[Ftmp,D],`
    int r=x%${K};
    for(int t=0;t<${J};t++){
     vec4 v=texelFetch(src,ivec2(r+t*${K},y),0);
     vec2 d=texelFetch(aux,ivec2(x-r,t),0).xy;
     acc.xy+=v.xy*d.x-v.zw*d.y;
    }`)
  ]
  this.lut=texture(1024,1)
  const lighting=`
   vec3 L=normalize(vec3(-.55,.68,.85)),H=normalize(L+vec3(0.,0.,1.));
   float rim=pow(clamp(1.-n.z,0.,1.),3.);
   vec3 base=texelFetch(aux,ivec2(int(q*1023.),0),0).rgb;
   vec3 rgb=base*(.31+.76*max(dot(N,L),0.)+.08*n.z)
      +vec3(.18,.27,.32)*rim+vec3(.13,.18,.21)*pow(max(0.,dot(N,H)),32.)
      +vec3(.04,.07,.10)*max(0.,dot(n,L));
  `
  this.display=pass(null,[A,this.lut],`
   vec2 xy=2.*gl_FragCoord.xy/prm.x-1.;
   float z2=1.-dot(xy,xy);
   vec3 n=vec3(xy,sqrt(max(z2,0.)));
   vec3 r=orientation*n;
   float u=(atan(r.x,r.z)+prm.y)*${n/Math.PI};
   float v=clamp(acos(clamp(r.y,-1.,1.))*${(n+.5)/Math.PI}-.75,-.5,${n-1}.5);
   int j=int(floor(u))&${w-1},k=int(floor(v));
   vec2 t=fract(vec2(u,v)),t2=t*t,t3=t2*t;
   mat4x2 weights=mat4x2(-.5*t+t2-.5*t3,1.-2.5*t2+1.5*t3,.5*t+2.*t2-1.5*t3,-.5*t2+.5*t3);
   vec2 vals=vec2(0.);
   for(int b=0;b<4;b++){
    int row=k+b-1;
    int shift=(row<0||row>=${n})?${n}:0;
    row=row<0?-row-1:row>=${n}?${w-1}-row:row;
    for(int a=0;a<4;a++)
     vals+=texelFetch(src,ivec2((j+a-1+shift)&${w-1},row),0).xy*weights[a].x*weights[b].y;
   }
   float value=prm.w<.5?vals.x:prm.w<1.5?vals.y:prm.w<2.5?atan(vals.y,vals.x):length(vals);
   float q=clamp((value-diffusion.x)/diffusion.y,0.,1.);
   float relief=prm.w==2.?0.:q;
   vec3 grad=vec3(dFdx(relief),dFdy(relief),0.)*prm.x*.012;
   vec3 N=normalize(n-grad+n*dot(n,grad));
   ${lighting}
   acc=z2>0.?vec4(rgb,1.):vec4(0.);`)
  // Latitude strips share the simulation vertices. Close both poles and
  // wrap the last column to the first, with a restart between strips.
  let indices,indexCount
  this.makeSurface=()=>{
   const ids=new Uint32Array((n+1)*(2*(w+1)+1))
   let k=0
   for(let j=0;j<=n;j++){
    for(let i=0;i<=w;i++){
     ids[k++]=j*w+i%w
     ids[k++]=(j+1)*w+i%w
    }
    ids[k++]=0xffffffff
   }
   indices=gl.createBuffer();indexCount=k
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ids,gl.STATIC_DRAW)
   return pass(null,[A,this.lut],`
    vec3 n=normalize(radial),N=normalize(normal);
    float value=prm.w<.5?field.x:prm.w<1.5?field.y:prm.w<2.5?atan(field.y,field.x):length(field);
    float q=clamp((value-diffusion.x)/diffusion.y,0.,1.);
    ${lighting}
    acc=vec4(rgb,1.);`,`
    uniform highp sampler2D src;
    uniform mat3 orientation;
    uniform vec4 prm;
    uniform vec2 diffusion;
    out vec2 field;
    out vec3 normal,radial;
    vec2 fetch(int i,int j){
      if(j<0 || j>=${n}){
        j=clamp(j,0,${n-1});
        return .5*(texelFetch(src,ivec2(0,j),0).xy+texelFetch(src,ivec2(${n},j),0).xy);
      }
      return texelFetch(src,ivec2(i&${w-1},j),0).xy;
    }
    float height(vec2 v){
      float z=prm.w<.5?v.x:prm.w<1.5?v.y:length(v);
      float q=prm.w==2.?.5+.5*v.x:(z-diffusion.x)/diffusion.y;
      return prm.y*clamp(q,0.,1.);
    }
    void main(){
      int i=gl_VertexID%${w},j=gl_VertexID/${w}-1;
      float lon=float(i)*${2*Math.PI/w};
      float theta=(float(j)+.75)*${Math.PI/(n+.5)};
      float s=sin(theta),c=cos(theta);
      bool pole=j<0||j>=${n};
      if(pole){s=0.;c=sign(c);}
      vec3 d=vec3(sin(lon)*s,c,cos(lon)*s);
      field=fetch(i,j);
      float r=1.+height(field);
      vec3 east=vec3(cos(lon),0.,-sin(lon));
      vec3 south=cross(d,east)*(-1.);
      float dx=(height(fetch(i+1,j))-height(fetch(i-1,j)))*${w/(4*Math.PI)}/max(s,.01);
      float dy=(height(fetch(i,j+1))-height(fetch(i,j-1)))*${(n+.5)/(2*Math.PI)};
      radial=transpose(orientation)*d;
      normal=pole?radial:transpose(orientation)*normalize(d*r-dx*east-dy*south);
      gl_Position=vec4(radial*vec3(1.,1.,-1.)*r/(1.002+prm.y),1.);
    }`)
  }
 }
 draw(ctx,lut,view,ch,min,max,height=0){
  const g=this.g,w=ctx.canvas.width
  if(g.canvas.width!==w||g.canvas.height!==w)g.canvas.width=g.canvas.height=w
  if(this.last!==lut){
   this.last=lut
   g.bindTexture(g.TEXTURE_2D,this.lut.t)
   g.texSubImage2D(g.TEXTURE_2D,0,0,0,1024,1,g.RGBA,g.FLOAT,new Float32Array(lut.flatMap(row=>[...row.map(x=>x/255),1])))
  }
  if(height)this.surface??=this.makeSurface()
  const display=height?this.surface:this.display
  display({a:w,b:height,dt:0,model:ch,du:min,dv:max-min,radius:1,view})
  ctx.clearRect(0,0,w,w);ctx.drawImage(g.canvas,0,0)
 }
 upload(mesh){
  const g=this.g
  this.cpuCount=mesh.count
  for(let i=0;i<mesh.u.length;i++){this.buf[4*i]=mesh.u[i];this.buf[4*i+1]=mesh.v[i]}
  g.bindTexture(g.TEXTURE_2D,this.state.t)
  g.texSubImage2D(g.TEXTURE_2D,0,0,0,mesh.w,mesh.n,g.RGBA,g.FLOAT,this.buf)
 }
 run(n,p){for(let i=0;i<n;i++)for(let pass of this.passes)pass(p)}
 sync(){
  const g=this.g
  g.bindFramebuffer(g.FRAMEBUFFER,this.state.fb)
  g.readPixels(0,0,1,1,g.RGBA,g.FLOAT,this.buf)
  if(!Number.isFinite(this.buf[0]+this.buf[1]))throw Error('数値が発散しました。初期化してください。')
 }
 read(mesh){
  const g=this.g
  g.bindFramebuffer(g.FRAMEBUFFER,this.state.fb)
  g.readPixels(0,0,mesh.w,mesh.n,g.RGBA,g.FLOAT,this.buf)
  if(g.isContextLost())throw Error('GPUとの接続が切れました。')
  for(let i=0;i<mesh.u.length;i++){
   const u=this.buf[4*i],v=this.buf[4*i+1]
   if(!Number.isFinite(u+v))throw Error('数値が発散しました。初期化してください。')
   mesh.u[i]=u;mesh.v[i]=v
  }
  this.cpuCount=mesh.count
 }
}
