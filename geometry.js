import * as T from 'three'
import {ImprovedNoise} from 'three/addons/math/ImprovedNoise.js'
export const V=(...args)=>new T.Vector3(...args), C=h=>new T.Color(h), TAU=Math.PI*2
export const {sin,cos,abs,sqrt,exp,pow,max,min,atan2,hypot}=Math
const noise=new ImprovedNoise()
export const n=(x,y,z)=>noise.noise(x+12.127,y+7.19,z+3.619)
export function rng(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
export const sat=x=>max(0,min(1,x)),smooth=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)}
export const signed=(x,p)=>Math.sign(x)*pow(abs(x),p)
export function section(data,t){
 let i=min(data.length-2,max(0,Math.floor(t))),f=sat(t-i),u=f*f,v=u*f
 let a=data[max(0,i-1)],b=data[i],c=data[i+1],d=data[min(data.length-1,i+2)]
 return b.map((x,j)=>x+.5*((c[j]-a[j])*f+(2*a[j]-5*x+4*c[j]-d[j])*u+(3*x-3*c[j]+d[j]-a[j])*v))
}
export function atX(data,x){
 let k=0;while(k<data.length-2&&data[k+1][0]<x) k++
 let low=k,high=k+1
 for(let j=0;j<10;j++){let mid=(low+high)*.5;if(section(data,mid)[0]<x)low=mid;else high=mid}
 return section(data,(low+high)*.5)
}
// Each builder merges a whole material, including the small details, into one draw.
export class Builder{
 constructor(){this.p=[];this.c=[];this.uv=[];this.i=[];this.joints=[];this.weights=[];this.seams=[]}
 point(p,color,u,v,b){
  this.p.push(p.x,p.y,p.z);this.c.push(color.r,color.g,color.b);this.uv.push(u,v)
  if(b!==undefined){
   if(typeof b==='number')b=[b,b,0]
   this.joints.push(b[2]===1?0:b[0],b[2]===0?0:b[1],0,0);this.weights.push(1-b[2],b[2],0,0)
  }
 }
 grid(rows,cols,fn,flip=false,wrap=true){
  let start=this.p.length/3
  for(let i=0;i<=rows;i++){
   let a=start+i*(cols+1)
   if(wrap)this.seams.push([a,a+cols])
   for(let j=0;j<=cols;j++){
    fn(i/rows,j/cols,i,j)
    if(i<rows&&j<cols){
     let k=a+j,l=k+cols+1
     if(flip)this.i.push(k,l,k+1,k+1,l,l+1)
     else this.i.push(k,k+1,l,k+1,l+1,l)
    }
   }
  }
 }
 build(){
  let g=new T.BufferGeometry()
  for(let [name,array,size] of [['position',this.p,3],['color',this.c,3],['uv',this.uv,2],['skinWeight',this.weights,4]])if(array.length)g.setAttribute(name,new T.Float32BufferAttribute(array,size))
  if(this.joints.length)g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.joints,4))
  g.setIndex(this.i);g.computeVertexNormals()
  let normal=g.attributes.normal,a=V(),b=V()
  for(let [i,j] of this.seams){
   a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,j)).normalize()
   normal.setXYZ(i,a.x,a.y,a.z);normal.setXYZ(j,a.x,a.y,a.z)
  }
  return g
 }
 // Tube with elliptical sections, a parallel-transport frame and interpolated radii.
 tube(path,paint,bone,cols=10,sub=3,scale=1,axis=V(0,0,1),relief=0){
  path=path.map(([x,y,z,a,b])=>[x,y,z,a,b??a])
  let rows=sub*(path.length-1),d=0,tot=0,prev,side=axis.clone(),dir,up,cen,rx,ry
  for(let i=1;i<path.length;i++)tot+=V(...path[i]).distanceTo(V(...path[i-1]))
  this.grid(rows,cols,(t,s,i,j)=>{
   if(!j){
    let f=t*(path.length-1),r=section(path,f)
    cen=V(...r);rx=max(.0003,r[3]);ry=max(.0003,r[4]??rx)
    dir=V(...section(path,min(path.length-1,f+.01))).sub(V(...section(path,max(0,f-.01)))).normalize()
    if(abs(dir.dot(side))>.995)side=abs(dir.x)<.9?V(1,0,0):V(0,1,0)
    up=V().crossVectors(dir,side).normalize();side=V().crossVectors(up,dir).normalize()
    if(prev)d+=cen.distanceTo(prev);prev=cen
   }
   let a=TAU*s,dr=1+relief*(.36*sin(d*46)+.64*n(cen.x*4+cos(a),cen.y*5,cen.z*5+sin(a)))
   let p=cen.clone().addScaledVector(side,cos(a)*rx*dr).addScaledVector(up,sin(a)*ry*dr)
   let color=typeof paint==='function'?paint(p,t,a):paint
   this.point(p,color,d*scale,s*scale*TAU*path[Math.floor(path.length/2)][3],typeof bone==='function'?bone(p,t):bone)
  })
 }
 oval(center,radius,color,b,cols=12,rows=8,rot=[0,0,0]){
  let q=new T.Quaternion().setFromEuler(new T.Euler(...rot)),c=V(...center)
  this.grid(rows,cols,(t,s)=>{
   let a=TAU*s,e=(t-.5)*Math.PI
   let p=V(sin(e)*radius[0],cos(e)*cos(a)*radius[1],cos(e)*sin(a)*radius[2]).applyQuaternion(q).add(c)
   this.point(p,typeof color==='function'?color(p,t,a):color,t*radius[0]*3,s*radius[1]*6,b)
  })
 }
}
// Cellular ridges at two scales. The normal, pigmentation and roughness maps
// all share the same seed, so highlights follow the individual scales.
export function leather(){
 let N=768,R=rng(39),cells=28,sites=Array.from({length:cells*cells},()=>[.1+.8*R(),.1+.8*R(),R()])
 let h=new Float32Array(N*N),albedo=new Uint8Array(N*N*4),norm=new Uint8Array(N*N*4),rough=new Uint8Array(N*N*4)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let k=y*N+x,u=x/N*cells+.075*sin(y*TAU*7/N)+.045*sin(y*TAU*31/N),v=y/N*cells+.09*sin(x*TAU*6/N)+.036*sin(x*TAU*33/N)
  let a=10,b=10,w
  for(let i=Math.floor(u)-1;i<=Math.floor(u)+1;i++)for(let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++){
   let site=sites[(i+cells)%cells+cells*((j+cells)%cells)]
   let dx=u-i-site[0],dy=v-j-site[1],d=dx*dx+dy*dy
   if(d<a){b=a;a=d;w=site[2]}else if(d<b)b=d
  }
  let rim=smooth(0,.21,sqrt(b)-sqrt(a)),grain=R()
  h[k]=rim*(.31+.178*w)-.32*a+.172*w+.091*grain+.055*sin(x*.71+sin(y*.57))*sin(y*.37)
  let lum=min(255,145+49*rim+47*w+18*grain)
  albedo.set([lum,lum,lum,255],4*k)
  rough.set([130,238-63*rim-29*w,130,255],4*k)
 }
 let sample=(x,y)=>h[(x+N)%N+N*((y+N)%N)]
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let v=V(sample(x-1,y)-sample(x+1,y),sample(x,y-1)-sample(x,y+1),.58).normalize()
  norm.set([127+127*v.x,127+127*v.y,127+127*v.z,255],4*(x+N*y))
 }
 return [albedo,norm,rough].map(data=>{
  const tex=new T.DataTexture(data,N,N);tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;tex.anisotropy=4;tex.needsUpdate=true;return tex
 })
}
