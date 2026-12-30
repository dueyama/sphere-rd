// Gauss–Legendre latitudes, Fourier longitudes, orthonormal associated Legendre basis.
class Sphere {
  constructor(n=128,L=84){
    this.n=n; this.L=L
    const w=this.w=2*n,h=n/2,N=w*n
    const arr=k=>new Float64Array(k)
    this.x=arr(n); this.weights=arr(n)
    for(let i=0;i<h;i++){
      let z=Math.cos(Math.PI*(i+.75)/(n+.5)),d
      for(let j=0;j<10;j++){
        let p=1,q=0
        for(let k=1;k<=n;k++){let t=q;q=p;p=((2*k-1)*z*q-(k-1)*t)/k}
        d=n*(q-z*p)/(1-z*z)
        if(Math.abs(p/d)<1e-15)break
        z-=p/d
      }
      this.x[i]=z;this.x[n-i-1]=-z
      this.weights[i]=this.weights[n-i-1]=2/((1-z*z)*d*d)
    }
    const P=this.P=arr((L+1)*(L+2)/2*h)
    for(let i=0;i<h;i++){
      let z=this.x[i],diag=Math.SQRT1_2,k=i
      for(let m=0;m<=L;m++){
        let a=0,b=diag,prev=0
        for(let l=m;l<=L;l++){
          P[k]=b;k+=h
          let next=Math.sqrt(((l+1)**2-m*m)/((2*l+1)*(2*l+3)))
          let c=(z*b-prev*a)/next
          a=b;b=c;prev=next
        }
        diag*=-Math.sqrt((1-z*z)*(2*m+3)/(2*m+2))
      }
    }
    this.rev=Array.from({length:w},(_,i)=>parseInt(i.toString(2).padStart(Math.log2(w),'0').split('').reverse().join(''),2))
    this.cos=arr(w);this.sin=arr(w)
    for(let i=0;i<w;i++){this.cos[i]=Math.cos(2*Math.PI*i/w);this.sin[i]=Math.sin(2*Math.PI*i/w)}
    for(let key of ['u','v','r','s','re','im'])this[key]=arr(N)
    this.tmp=arr(n*4)
    this.factors=[arr(L+1),arr(L+1)]
  }
  fft(inv){
    const {w,re:r,im:s,rev,cos,sin}=this
    for(let o=0;o<r.length;o+=w){
      for(let i=0;i<w;i++){
        let a=o+i,b=o+rev[i]
        if(b>a){let t=r[a];r[a]=r[b];r[b]=t;t=s[a];s[a]=s[b];s[b]=t}
      }
      for(let d=1;d<w;d*=2){
        const step=w/(2*d)
        for(let j=0;j<d;j++){
          let c=cos[j*step],f=inv?sin[j*step]:-sin[j*step]
          for(let a=o+j;a<o+w;a+=2*d){
            let b=a+d,x=c*r[b]-f*s[b],y=f*r[b]+c*s[b]
            r[b]=r[a]-x;s[b]=s[a]-y;r[a]+=x;s[a]+=y
          }
        }
      }
    }
  }
  diffuse(src,out,factor){
    const {w,n,L,P,weights,re,im,tmp:t}=this,h=n/2
    re.set(src);im.fill(0);this.fft(false)
    let k=0
    for(let m=0;m<=L;m++){
      t.fill(0,4*h)
      for(let i=0;i<h;i++){
        let a=i*w+m,b=(n-1-i)*w+m,g=weights[i]/w
        t[i]=(re[a]+re[b])*g;t[i+h]=(im[a]+im[b])*g
        t[i+n]=(re[a]-re[b])*g;t[i+n+h]=(im[a]-im[b])*g
      }
      for(let l=m;l<=L;l++,k+=h){
        let j=((l-m)&1)*n,x=0,y=0
        for(let i=0;i<h;i++){let p=P[k+i];x+=p*t[j+i];y+=p*t[j+h+i]}
        x*=factor[l];y*=factor[l];j+=4*h
        for(let i=0;i<h;i++){let p=P[k+i];t[j+i]+=x*p;t[j+h+i]+=y*p}
      }
      for(let i=0;i<h;i++){
        let a=i*w+m,b=(n-1-i)*w+m,j=4*h+i
        re[a]=t[j]+t[j+n];im[a]=t[j+h]+t[j+n+h]
        re[b]=t[j]-t[j+n];im[b]=t[j+h]-t[j+n+h]
      }
    }
    for(let o=0;o<re.length;o+=w){
      re.fill(0,o+L+1,o+w-L);im.fill(0,o+L+1,o+w-L)
      for(let m=1;m<=L;m++){re[o+w-m]=re[o+m];im[o+w-m]=-im[o+m]}
    }
    this.fft(true);out.set(re)
  }
  configure(p){
    this.p=p
    if(p.model===3){
      this.mix??=new Float64Array(this.u.length)
      this.cross??=new Float64Array(this.L+1)
      for(let l=0;l<=this.L;l++){
        const t=p.du*p.dt*l*(l+1)/p.radius**2
        this.factors[0][l]=this.factors[1][l]=Math.exp(-t)*Math.cos(p.a*t)
        this.cross[l]=Math.exp(-t)*Math.sin(p.a*t)
      }
      return
    }
    for(let j=0;j<2;j++)for(let l=0;l<=this.L;l++)
      this.factors[j][l]=Math.exp(-(j?p.dv:p.du)*p.dt*l*(l+1)/(p.radius*p.radius))
  }
  seed(seed=123){
    const {u,v,p,w,x,cos,sin}=this
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    if(p.model===3){
      for(let i=0;i<u.length;i++){u[i]=.2*(rand()-.5);v[i]=.2*(rand()-.5)}
      this.count=0
      return
    }
    const spots=Array.from({length:p.spots||64},()=>{let z=2*rand()-1,a=rand()*Math.PI*2,r=Math.sqrt(1-z*z);return [r*Math.cos(a),r*Math.sin(a),z]})
    if(p.rods)for(const [X,Y,Z] of spots.slice()){const a=rand()*6.283,r=Math.hypot(X,Y);for(let t of [-.063,.063]){const c=Math.cos(t),d=Math.sin(t)*Math.cos(a),e=Math.sin(t)*Math.sin(a);spots.push([X*c+(-Y*d+Z*X*e)/r,Y*c+(X*d+Z*Y*e)/r,Z*c-r*e])}}
    for(let i=0;i<u.length;i++){
      let z=x[Math.floor(i/w)],r=Math.sqrt(1-z*z),X=r*cos[i%w],Y=r*sin[i%w]
      if(p.model===0){
        let d=0
        for(let s of spots)d=Math.max(d,X*s[0]+Y*s[1]+z*s[2])
        let q=Math.exp((d-1)*p.radius**2/5)
        u[i]=1-.58*q;v[i]=(.34+.05*rand())*q
      }else if(p.spiral){
        // A single phase winding around the polar axis, with no radial twist.
        u[i]=p.a+.3*X
        v[i]=p.b/p.a+.3*(Y/p.a-X)
      }else{
        let a=p.model===1?p.a:p.a+p.b
        u[i]=a+.4*(rand()-.5);v[i]=p.b/(p.model===1?a:a*a)+.4*(rand()-.5)
      }
    }
    this.count=0
  }
  step(){
    const {u,v,r,s,p:{model,a,b,dt},factors}=this
    for(let i=0;i<u.length;i++){
      let x=u[i],y=v[i],q=model===0?x*y*y:x*x*y
      if(model===0){r[i]=x+dt*(a*(1-x)-q);s[i]=y+dt*(q-(a+b)*y)}
      else if(model===1){r[i]=x+dt*(a-(b+1)*x+q);s[i]=y+dt*(b*x-q)}
      else if(model===3){
        q=x*x+y*y
        r[i]=x+dt*(x*(1-q)+b*q*y)
        s[i]=y+dt*(y*(1-q)-b*q*x)
      }
      else {r[i]=x+dt*(a-x+q);s[i]=y+dt*(b-q)}
    }
    this.diffuse(r,u,factors[0]);this.diffuse(s,v,factors[1]);this.count++
    if(model===3&&a!==0){
      this.diffuse(s,this.mix,this.cross)
      for(let i=0;i<u.length;i++)u[i]+=this.mix[i]
      this.diffuse(r,this.mix,this.cross)
      for(let i=0;i<u.length;i++)v[i]-=this.mix[i]
    }
    if(model===3&&this.p.omega){
      const angle=this.p.omega*dt,c=Math.cos(angle),d=Math.sin(angle)
      for(let i=0;i<u.length;i++){
        const x=u[i],y=v[i]
        u[i]=c*x-d*y;v[i]=d*x+c*y
      }
    }
    if(!Number.isFinite(u[0]+v[0]))throw Error('数値が発散しました。設定を戻して初期化してください。')
  }
}
if(typeof module!=='undefined')module.exports=Sphere

// Transfer the shared spherical harmonic coefficients without evolving time.
Sphere.prototype.transferTo=function(dst){
 const {w,n,L,P,weights,re,im}=this
 const limit=Math.min(L,dst.L)
 for(const field of ['u','v']){
   re.set(this[field]);im.fill(0);this.fft(false)
   dst.re.fill(0);dst.im.fill(0)
   for(let m=0;m<=limit;m++)for(let l=m;l<=limit;l++){
     const sign=(l-m)%2?-1:1
     const a=(m*L-m*(m-1)/2+l)*n/2
     const b=(m*dst.L-m*(m-1)/2+l)*dst.n/2
     let x=0,y=0
     for(let j=0;j<n/2;j++){
       const i=j*w+m,k=(n-1-j)*w+m,g=weights[j]*P[a+j]/w
       x+=g*(re[i]+sign*re[k]);y+=g*(im[i]+sign*im[k])
     }
     for(let j=0;j<dst.n/2;j++){
       const i=j*dst.w+m,k=(dst.n-1-j)*dst.w+m,g=dst.P[b+j]
       dst.re[i]+=x*g;dst.im[i]+=y*g
       dst.re[k]+=sign*x*g;dst.im[k]+=sign*y*g
     }
   }
   for(let o=0;o<dst.re.length;o+=dst.w)for(let m=1;m<=limit;m++){
     dst.re[o+dst.w-m]=dst.re[o+m];dst.im[o+dst.w-m]=-dst.im[o+m]
   }
   dst.fft(true);dst[field].set(dst.re)
 }
 dst.count=this.count
}
