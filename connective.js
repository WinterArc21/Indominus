import * as T from 'three'
import rex from './rex.bin'
import rap from './rap.bin'
import {V,C,n,rng,smooth,sat,sin,cos,abs,max,min,exp,hypot,section,atX} from './geometry.js'

// The zero surface contains the tail, chest, skull and all four legs. Hind and
// front channels record the local blend in the distance field, before posing.
export function tissue({r,hair,lite,skin,H,A,Y,N,F,legs,bodyBone,pigment,barrel,root,thorax,neck}){
 const bin=r?rap:rex,[count,cells]=new Uint32Array(bin.buffer,bin.byteOffset,2)
 const xyz=new Int16Array(bin.buffer,bin.byteOffset+8,3*count),masks=bin.subarray(8+6*count)
 const index=new Uint16Array(bin.buffer,bin.byteOffset+8+8*count,3*cells)
 const pos=new Float32Array(3*count)
 for(let i=0;i<pos.length;i++)pos[i]=xyz[i]/4000
 const raw=new T.BufferGeometry()
 raw.setAttribute('position',new T.BufferAttribute(pos,3));raw.setIndex(new T.BufferAttribute(index,1));raw.computeVertexNormals()
 const normal=raw.attributes.normal
 const w=new Float32Array(count*64),t=new Float32Array(w.length)
 const rgb=[],dir=V(),vec=V(),lap=new Float32Array(3*count),degree=new Float32Array(count)
 for(let j=0;j<index.length;j++){
  let i=index[j],k=index[j%3===2?j-2:j+1];degree[i]++
  for(let a=0;a<3;a++)lap[3*i+a]+=pos[k*3+a]-pos[i*3+a]
 }
 const tables=Array.from({length:1200},(_,i)=>atX(barrel,i*.01-7.9))
 for(let i=0;i<count;i++){
  let p=vec.fromArray(pos,3*i),{x,y,z}=p,Z=abs(z),dy=y-H,u=x-N
  dir.fromBufferAttribute(normal,i)
  let {hip,knee,heel,foot,arm,elbow,wrist,glute,pad,scap,flank}=legs[z>0?0:1]
  let lh=masks[i*2]/255,la=masks[i*2+1]/255
  let lat=smooth(.07,.56,Z/F),thickness=smooth(.9,.23,dy)
  const add=(k,val)=>{w[i*64+k]+=max(0,val)}
  // Distribute pull well past the visible border of the thigh. Distinct bones
  // carry the pelvis, superficial gluteal mass, abdominal skin and quadriceps.
  let action=smooth(1.54,.44,abs(x-.092+dy*.24))*lat*thickness
  let hind=max(lh,action*.58*smooth(-1.2,-.39,dy))
  let front=max(la,.47*lat*smooth(.94,.15,abs(x-A))*smooth(.77,-.12,dy)*smooth(-1.43,-.72,dy))
  if(front+hind>1){front/=front+hind;hind=1-front}
  const [a,b,f]=bodyBone(p)
  let mid=1-hind-front,breath=smooth(-.031,.901,x)*smooth(2.48,1.52,x)*lat*smooth(.85,.32,dy)*.76
  add(flank,mid*breath);add(a,(1-f)*mid*(1-breath));add(b,f*mid*(1-breath))
  if(hind>0){
   let lower=smooth(-.9,-1.42,dy+.29*(x-.62))
   let ankle=smooth(1.48,.981,y+.23*(x+.62))
   let end=smooth(.58,.211,y-.15*(x+.21))
   let flex=hind*(1-lower)*(1-ankle),skinSlide=smooth(-.875,.53,dy+.23*x)
   let bulge=.38*smooth(.05,.62,Z)*exp(-((dy+.32)**2*4+(x-.03)**2*3.4))
   add(glute,flex*(skinSlide*.76+bulge*(1-skinSlide)))
   add(root,flex*skinSlide*.24)
   add(hip,flex*(1-skinSlide)*(1-bulge))
   add(knee,hind*lower*(1-ankle))
   add(heel,hind*ankle*(1-end));add(foot,hind*ankle*end)
  }
  if(front>0){
   let sy=H-(r?.395:.163),ey=sy-(r?.93:.819),wy=ey-(r?.666:.481)
   let elbowMix=smooth(.244,-.19,y-ey-(x-A+.36)*.38)
   let wristMix=smooth(.181,-.157,y-wy-.52*(x-A-.221))
   let shoulder=smooth(-.446,.295,y-sy)
   add(scap,front*(1-elbowMix)*shoulder)
   add(arm,front*(1-elbowMix)*(1-shoulder))
   add(elbow,front*elbowMix*(1-wristMix));add(wrist,front*elbowMix*wristMix)
  }
  const [,c,h]=tables[max(0,min(1199,Math.round((x+7.9)*100)))]
  let height=(y-c)/max(.09,h),jaw=u>-.21,st=height-.055*sin(x*2.01)
  if(u>-.566){let b=smooth(-.566,.055,u);st=(1-b)*st+b*((y-Y-.259+.16*u)*1.31+smooth(.045,.589,u))}
  let ridge=(dir.x*lap[3*i]+dir.y*lap[3*i+1]+dir.z*lap[3*i+2])/max(1,degree[i])
  let ao=1-.49*smooth(.001,.012,ridge)
  let under=smooth(-.352,-1.04,height)*(1-max(lh,la))
  let darkening=.94-.113*smooth(.52,.99,height)
  if(jaw){
   const U=u/(r?.9:1),v=(y-Y)/(r?.922:1)
   darkening*=1-.61*exp(-(((U-.55)/.21)**2+((v-.566)/.153)**2))
   // Let the aperture go dark with depth, leaving the raised rim lit.
   const dx=U-(r?1.906:1.925),dy=v-(r?.306:.361),dz=Z/(r?.862:1)-(r?.301:.316)
   const depth=-.59*dx-.781*dz-.205*dy
   const along=.975*dy-.22*(.59*dx+.781*dz)
   const across=.798*dx-.603*dz+(r?.31:.455)*along+.51*along*along
   const radius=hypot(across/(r?.045:.055),along/(r?.149:.166))
   darkening*=1-.973*smooth(1.51,.65,radius)*smooth(-.064,.051,depth)
   darkening*=.36+.64*smooth(-.06,.14,v)
  }
  darkening*=1-.29*exp(-((dy+.52)**2*2.1+(x-1.23)**2*6))*lat
  let c0=pigment(p,darkening*ao,under,st)
  let a1=n(x*5,y*5,z*5),a2=n(x*13,y*13,z*13),a3=n(x*26,y*26,z*26)
  let folds=sin(43*(dy+.55*x+.19*x*x)+1.6*sin(6*x+2*y)+a1)
  let tension=exp(-((dy+.44)**2*4+(x-.61)**2*4))*lat+exp(-((dy+.21)**2*5+(x-A+.26)**2*10))*lat
  let grooves=sin(y*35-x*12+z*z*9+sin(x*8+y*4))
  let scuff=.008*folds*tension+.011*grooves*smooth(1.82,2.87,x)*smooth(N+.4,N-.47,x)
  let d=(.022*a1+.015*a2+.013*a3+scuff)*(jaw?.58:1)*smooth(0,.18,y)
  p.addScaledVector(dir,d)
  c0.multiplyScalar(.98+scuff*9+.15*a1+.156*a3)
  rgb.push(c0);p.toArray(pos,3*i)
 }
 // Diffuse weights over edges, preserving the anatomical separations in the mesh.
 for(let iter=0;iter<6;iter++){
  t.fill(0)
  for(let j=0;j<index.length;j++){
   let i=index[j]*64,k=index[j%3===2?j-2:j+1]*64
   for(let c=0;c<64;c++)t[i+c]+=w[k+c]
  }
  for(let i=0;i<count;i++){
   let f=.59/max(1,degree[i])
   for(let j=i*64;j<i*64+64;j++)w[j]=w[j]*.41+f*t[j]
  }
 }
 const first=skin.p.length/3
 for(let i=0;i<count;i++){
  let p=vec.fromArray(pos,i*3),rank=[]
  for(let k=0;k<64;k++)if(w[64*i+k]>.00001)rank.push(k)
  rank.sort((a,b)=>w[i*64+b]-w[i*64+a]);rank=rank.slice(0,4)
  let norm=rank.reduce((sum,k)=>sum+w[i*64+k],0)
  skin.point(p,rgb[i],p.x+.38*p.z,p.y-.58*p.z)
  for(let j=0;j<4;j++){skin.joints.push(rank[j]??0);skin.weights.push(j<rank.length?w[i*64+rank[j]]/norm:0)}
 }
 for(let i of index)skin.i.push(i+first)
 // Distribute keeled plates on the actual back, then copy the support
 // vertex's complete joint weights. The broad bases sit below the skin.
 const scatter=rng(r?7201:8455),occupied=[]
 for(let trial=0;trial<count*2;trial++){
  let i=Math.floor(scatter()*count)
  const p=V().fromArray(pos,3*i),{x,y,z}=p
  if(x>N+.27||x< -6.47)continue
  let [,c,h,w]=tables[max(0,min(1199,Math.round((x+7.9)*100)))]
  let alt=(y-c)/max(.04,h),width=abs(z)/max(.05,w)
  if(alt<.28||width>1.15)continue
  dir.fromBufferAttribute(normal,i)
  if(dir.y<.16)continue
  const high=smooth(.34,.963,alt),thick=smooth(.06,.65,h)
  if(scatter()>(.025+.21*high)*(.65+n(x*1.63,y,z*3)))continue
  let rad=(r?.071:.11)*(.58+.51*high)*(.46+.63*thick)*(.45+.81*scatter())
  if(occupied.some(([pt,radius])=>pt.distanceToSquared(p)<(.93*(rad+radius))**2))continue
  occupied.push([p,rad])
  const A=V().crossVectors(dir,V(1,.04,.16*scatter())).normalize(),B=V().crossVectors(A,dir)
  const height=rad*(.54+high*(r?.36:1.18)*(.37+scatter()))*(scatter()<.11?.58:1)
  let skid=.27+scatter()*.62,orient=scatter()*6.28
  let start=(first+i)*4
  skin.grid(lite?4:6,lite?7:10,(t,s)=>{
   const a=s*6.2831853
   let f=(.98+.14*sin(3*a+orient)+.064*cos(6*a))*(.012+1-t**1.55)
   const v=p.clone().addScaledVector(dir,height*t-rad*.38).addScaledVector(B,rad*1.28*f*cos(a)-t*height*skid).addScaledVector(A,rad*.77*f*sin(a))
   skin.point(v,rgb[i].clone().multiplyScalar(.49+.73*sin(t*2.9)+.24*cos(a*2)),v.x+.34*v.z,v.y-.56*v.z)
   for(let u=0;u<4;u++){skin.joints.push(skin.joints[start+u]);skin.weights.push(skin.weights[start+u])}
  })
  if(x>-.86&&alt>.78&&scatter()<(r?.48:.085)){
   let L=(r?.69:.34)*(.57+.78*scatter()),q=V(-L,L*.52,z*L*.55)
   hair.tube([[...p.toArray(),.014],[...p.clone().addScaledVector(q,.44).add(V(0,L*.156,0)).toArray(),.009],[...p.clone().add(q).toArray(),.0004]],C(0x17191a),bodyBone(p),5,4)
  }
 }
 // Raised nasal and cheek scales follow the skull, seated into the actual
 // implicit surface. Tangent directions put the long edge along the snout.
 let m=11857
 const rand=()=>((m=Math.imul(1664525,m)+1013904223|0)>>>0)/4294967296
 for(let i=0;i<count;i++){
  let p=vec.fromArray(pos,3*i)
  let u=(p.x-N)/(r?.9:1),v=(p.y-Y)/(r?.922:1)
  if(u<.012||v<.106)continue
  dir.fromBufferAttribute(normal,i)
  let brow=smooth(.541,.838,v)*smooth(.89,.42,u)
  let nose=smooth(.421,.691,v)*smooth(.69,1.17,u)
  let cheek=smooth(.43,.21,v)*smooth(.78,.22,u)
  let strength=max(cheek,brow,nose)
  if(!strength||rand()>.102*strength||dir.y<-.49)continue
  if(u>1.715&&v<.556)continue
  const center=p.clone().addScaledVector(dir,-.008)
  let a=V().crossVectors(dir,V(1,.14,.08)).normalize(),b=V().crossVectors(a,dir)
  let rad=(r?.72:1)*(.012+.037*rand()),h=(.24+.44*rand())*rad
  const color=rgb[i].clone().multiplyScalar(.79+rand()*.44)
  skin.grid(3,7,(s,t)=>{
   let phi=6.283185*t,dist=(1-s*s)*rad
   let loc=center.clone().addScaledVector(dir,h*s).addScaledVector(b,1.3*dist*cos(phi)-s*h*.61)
     .addScaledVector(a,.84*dist*sin(phi))
   skin.point(loc,color.clone().multiplyScalar(.53+s*.76),loc.x+.34*loc.z,loc.y-.56*loc.z,bodyBone(p)[1])
  })
 }

}
