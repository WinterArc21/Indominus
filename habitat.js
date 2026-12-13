import plants from './plants.webp'
import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {Builder,V,C,n,rng,TAU,sin,cos,abs,sqrt,exp,min,max,smooth} from './geometry.js'
import backdrop from './forest.jpg'
function basin(){
 const spec=Reflector.ReflectorShader
 const water=new Reflector(new T.PlaneGeometry(135,135),{textureWidth:512,textureHeight:384,multisample:0,clipBias:.0001,shader:{
  uniforms:{...spec.uniforms,clock:{value:0},path:{value:0},hits:{value:Array.from({length:6},()=>new T.Vector4(-50,0,5,1))},gravel:{value:null},soil:{value:null}},
  vertexShader:'varying vec3 wp;\n'+spec.vertexShader.replace('vUv =','wp=(modelMatrix * vec4(position,1.)).xyz; vUv ='),
  fragmentShader:`
  uniform sampler2D tDiffuse,gravel,soil;
  uniform float clock,path;
  uniform vec4 hits[6];
  varying vec4 vUv;
  varying vec3 wp;
  void main(){
   vec2 p=wp.xz+vec2(path,0.);
   vec3 h=texture2D(gravel,p/6.7).rgb;
   vec3 f=texture2D(gravel,p*.78).rgb;
   float mud=smoothstep(.49,.605,h.g+.104*f.r-.15*(1.-smoothstep(.15,2.5,abs(p.y)))+.36*smoothstep(1.1,4.,abs(wp.z)));
   vec2 d=(f.gb-.5)*.009+(h.rg-.5)*.015;
   float wave=0.;
   for(int i=0;i<6;i++){
    vec4 e=hits[i];
    vec2 delta=wp.xz-e.xy;
    float r=length(delta)/e.w;
    float a=e.z;
    float w=sin(27.*(r-a*1.91))*exp(-5.3*abs(r-.29-a*1.64)-1.73*a);
    wave+=w;d+=.045*w*delta/(.02+length(delta));
   }
   // Rain dimples and capillary ripples
   vec2 cell=p*4.65;
   float flash=0.;
   for(int j=0;j<2;j++){
    cell=cell.yx+vec2(3.49,8.53);
    vec2 rnd=texture2D(gravel,(floor(cell)+.5)/512.).rb;
    vec2 at=fract(cell)-.5-.5*(rnd-.5);
    float life=fract(rnd.x*47.2+clock*1.28);
    float ring=length(at)-.39*life;
    float a=sin(ring*65.)*exp(-22.*abs(ring))*(1.-life);
    d+=a*.09*at;
    flash+=.13*max(0.,a);
   }
   d+=.006*(texture2D(gravel,.17*p+.018*clock).rg-.5);
   vec2 coord=vUv.xy/vUv.w+d*(1.+mud*3.);
   vec3 mirror=texture2D(tDiffuse,coord).rgb;
   float fres=pow(1.-abs(normalize(cameraPosition-wp).y),3.);
   vec3 liquid=vec3(.006,.017,.016)+mirror*vec3(.55,.69,.73)*(.46+.54*fres)+flash*.47;
   vec2 uv=vec2(p.x*.151+.39,.267+.025*sin(2.9*p.y+f.z*.14)+.017*sin(p.y*1.3+.6*h.y));
   uv.x+=.006*(f.r-.5)+.039*h.b+.039*p.y;
   vec3 earth=texture2D(soil,uv).rgb;
   vec3 bank=(earth*1.03+vec3(.012,.009,.005))*(.27+1.27*f.g)*(.35+h.r)+mirror*.071;
   bank*=.57+1.58*smoothstep(.32,.81,h.b)*smoothstep(.45,.87,f.b);
   bank*=1.-.78*smoothstep(2.48,5.88,abs(p.y));
   vec3 col=mix(liquid,bank,mud)+max(0.,wave)*vec3(.12,.19,.2);
   col=mix(col,vec3(.026,.047,.044),smoothstep(10.,29.,length(wp.xz)));
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }})
 water.rotation.x=-Math.PI/2;water.position.y=.041
 let g=new Uint8Array(512*512*4),rand=rng(334)
 for(let i=0;i<512;i++)for(let j=0;j<512;j++){
  let x=i/512*TAU,y=j/512*TAU,u=cos(x),v=sin(x),w=cos(y),s=sin(y)
  let f=(k)=>n(k*(u+.72*w),k*(v+.92*w),k*(s+.21*u))
  g.set([78+rand()*134,111+119*f(1.9)+42*f(6)+29*f(18),118+86*f(13)+72*f(38),255],4*(i+j*512))
 }
 let tex=new T.DataTexture(g,512,512);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 water.material.uniforms.gravel.value=tex
 return water
}
// Curved sections of undergrowth, set at different distances and orientations.
// Lighting on these shaded epiphytes is baked into the colour image.
function woods(random,lite,soil){
 const texture=new T.TextureLoader().load(plants)
 texture.colorSpace=T.SRGBColorSpace
 let thicket=new Builder(),stones=new Builder(),shrubs=new Builder()
 for(let q of [-1,1]){
  // Set the trunk width and the height of the vegetation independently.
  // Keep the recognizable leaves by the stream small, with taller trees behind.
  for(let i=0;i<24;i++){
   let far=i<9,spaces=far?9:15
   let dist=far?11+random()*9:5.2+random()*5.5
   let x=(i%spaces+random()*.78)*36/spaces-18
   let width=far?4.7+random()*2.75:2.15+random()*1.74
   let height=far?13+random()*7:7.4+random()*4.7
   let angle=(random()-.5)*1.25,side=random()>.5?1:-1
   let tint=C(0xe3faff).multiplyScalar((far?.47:.55)+random()*.42)
   let wave=random()*4
   thicket.grid(8,8,(s,t)=>{
    let l=(t-.5)*width*side
    let depth=.273*width*((t-.53)**2*3+sin(t*5+wave)*.14)
    let p=V(x+l*cos(angle)+depth*sin(angle),-.49+s*height*(.58+2.91*s*s*s*s*s),q*(dist+l*sin(angle)-depth))
    thicket.point(p,tint.clone().multiplyScalar(.38+.62*smooth(0,.29,s)),t,s)
   },false,false)
  }
  for(let i=0;i<(lite?114:185);i++){
   let x=random()*36-18,z=q*(1.72+random()*4.65),w=.023+random()**2*.24*smooth(1.58,4.1,abs(z))
   let col=C(0x181c14).multiplyScalar(.4+random()*.89)
   stones.oval([x,.008,z],[w*1.2,w*.252,w*.89],p=>col.clone().multiplyScalar(.42+random()*.8),undefined,9,5,[.12,x,.052])
  }
 }
  // Arched fern rachises with independent pointed pinnae and a sun-facing ridge.
 const fern=(x,z,len)=>{
  for(let i=0;i<(lite?6:8);i++){
   let th=TAU*(i+.31*random())/(lite?6:8),dir=V(cos(th),0,sin(th)),side=V(-dir.z,0,dir.x)
   let amp=.35+random()*.89,L=len*(.54+.6*random())
   let green=C(0x334b24).multiplyScalar((.67+.7*random())*(.4+amp*.46))
   let center=t=>V(x,-.048,z).addScaledVector(dir,L*(.48*t+.39*t*t)).add(V(0,L*amp*(1.94*t-1.64*t*t),0))
   let vertex=(p,c)=>shrubs.point(p,green.clone().multiplyScalar(c),p.x,p.z)
   let segments=lite?11:16
   shrubs.grid(segments,1,(t,s)=>vertex(center(t).addScaledVector(side,(s-.5)*.019*L*(1.08-t)),.33+t))
   for(let j=1;j<=segments;j++){
    let f=(j-.06*random())/segments,shade=.38+.9*f
    let a=center(f)
    for(let q of [-1,1]){
     let w=(.94-.8*f)*L*(.16+.075*random())
     let b=a.clone().addScaledVector(side,w*q).addScaledVector(dir,L*(.061+.093*f))
     b.y+=L*(.027-.09*f)*amp
     let mid=a.clone().lerp(b,.41)
     mid.y+=L*.024
     let k=shrubs.p.length/3
     vertex(a,shade*.53);vertex(mid.clone().addScaledVector(dir,-.36*L/segments),shade*.82)
     vertex(mid.clone().addScaledVector(dir,.42*L/segments),shade*.99)
     vertex(mid.add(V(0,.013*L,0)),shade*1.47);vertex(b,shade*.92)
     shrubs.i.push(k,k+1,k+3,k+1,k+4,k+3,k,k+3,k+2,k+2,k+3,k+4)
    }
   }
  }
 }
 for(let q of [-1,1])for(let i=0;i<(lite?36:64);i++){
  let z=2.98+random()**1.5*2.75,l=(.39+.76*random())*min(1.18,z*.213)
  fern(random()*36-18,q*z,l)
 }

 // Small sedges at the waterline give the feet a consistent size reference.
 const grass=rng(6812)
 for(let q of [-1,1])for(let i=0;i<(lite?115:188);i++){
  const x=grass()*36-18,z=2.9+grass()*1.36,span=.12+grass()*.31
  const green=C(0x52672e).multiplyScalar(.39+grass()*.68)
  for(let j=0;j<13;j++){
   const a=grass()*TAU,d=V(cos(a),0,sin(a)),w=V(-d.z,0,d.x).multiplyScalar(.004+grass()*.012)
   const base=V(x+.13*grass(),.008,q*z).addScaledVector(d,.08*grass())
   const h=span*(.4+grass()*.65),bend=grass()*.97*h
   shrubs.grid(3,1,(t,s)=>{
    const pos=base.clone().addScaledVector(w,(2*s-1)*(1-t*t)).addScaledVector(d,bend*t*t)
    pos.y+=h*t-.35*t*t*bend
    shrubs.point(pos,green.clone().multiplyScalar(.14+t*t*.96),pos.x,pos.z)
   })
  }
 }
 let g=new T.Group()
 const shrubMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 shrubMat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 fern;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  fern=(modelMatrix*vec4(position,1.)).xyz;`)
  s.fragmentShader='varying vec3 fern;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
  float front=dot(fern.xz,normalize(cameraPosition.xz+vec2(.0001)))-length(fern.xz)*.21;
  if(front>0. && length(cameraPosition.xz)>2.)discard;`)
 }
 g.add(new T.Mesh(shrubs.build(),shrubMat))
 
 const leaf=new T.MeshBasicMaterial({map:texture,vertexColors:true,side:T.DoubleSide,alphaTest:.46,toneMapped:false})
 leaf.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 branch;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  branch=(modelMatrix*vec4(position,1.)).xyz;`)
  // Feather the vegetation at the near side of the tracking camera.
  s.fragmentShader='varying vec3 branch;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  float front=dot(branch.xz,normalize(cameraPosition.xz+vec2(.0001)))-length(branch.xz)*.28;
  float fade=smoothstep(-2.,.75,front)*smoothstep(2.,8.,length(cameraPosition.xz));
  if(fade>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
  vec4 moss=texture2D(map,vMapUv,${lite?1.32:.42});
  moss.a*=smoothstep(.007,.062,vMapUv.x)*smoothstep(0.,.066,1.-vMapUv.x);
  float mist=smoothstep(.72,1.,vMapUv.y);
  if(mist>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.005837,.06711)))))discard;
  diffuseColor*=moss;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.166,.17),.32*smoothstep(5.,25.,abs(branch.z)));
  diffuseColor.rgb*=.174+.826*smoothstep(.19,2.5,branch.y);
  `)
 }
 g.add(new T.Mesh(thicket.build(),leaf),new T.Mesh(stones.build(),new T.MeshStandardMaterial({vertexColors:true,roughness:.89})))
 // Flood plain with low mossy banks. Match height at the repetition boundary.
 const banks=new Builder()
 for(let q of [-1,1]){
  banks.grid(154,32,(s,t)=>{
   const x=s*36-18,z=2.51+15*t,phase=TAU*s,
    fuzz=n(sin(phase)*12,cos(phase)*12,z*1.75),broad=n(sin(phase)*3,cos(phase)*3,z*.41)
   const a=smooth(2.98,7.64,z+.93*broad)
   const y=-.25+a*(.764+.77*broad+.411*fuzz)+fuzz*.092+.205*sin(phase*6+t*11)*a
   const green=C(0xa6ceb3).multiplyScalar((.73+.41*fuzz+.38*broad)*smooth(-.45,.821,y)+.11)
   banks.point(V(x,y,z*q),green,2.4*s+q*.15,.286+.08*a+y*.037+.022*fuzz+.11*t)
  },q>0,false)
 }
 const m=new T.MeshBasicMaterial({vertexColors:true,map:soil,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=uv;').replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 bank=(modelMatrix*vec4(position,1.)).xyz;
   float front=dot(bank.xz,normalize(cameraPosition.xz+vec2(.0001)))-length(bank.xz)*.16;
   transformed.y-=smoothstep(-.3,1.5,front)*3.;`)
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec3 plant=texture2D(map,vMapUv).rgb;
   diffuseColor.rgb*=mix(plant,vec3(dot(plant,vec3(.25,.5,.25))),.49)*.59+vec3(.006,.013,.011);`)
 }
 g.add(new T.Mesh(banks.build(),m))
 return g
}
export function habitat(scene,lite){
 const rand=rng(2280),group=new T.Group(),water=basin(),u=water.material.uniforms
 scene.add(group);group.add(water)
 const skyTex=new T.TextureLoader().load(backdrop)
 skyTex.colorSpace=T.SRGBColorSpace;skyTex.wrapS=T.MirroredRepeatWrapping;skyTex.repeat.set(6,1);u.soil.value=skyTex
 let sky=new T.Mesh(new T.CylinderGeometry(45,45,84,96,1,true),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,color:0xdef5f6,toneMapped:false,fog:false}))
 sky.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    float y=vMapUv.y*(84./31.);
    float canopy=min(y,.55)+.448*(1.-exp(-max(0.,y-.55)*2.23));
    vec4 bg=texture2D(map,vec2(vMapUv.x,canopy),${lite?2.24:1.23});
    diffuseColor.rgb=mix(bg.rgb*diffuseColor.rgb,vec3(.146,.253,.253),.192);
    diffuseColor.rgb=mix(vec3(.018,.036,.034),diffuseColor.rgb,smoothstep(.34,.481,y));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.191,.299,.301),smoothstep(1.56,2.58,y));`)}
 sky.position.y=31.19;group.add(sky)
 if(lite){
  water.onBeforeRender=()=>{}
  water.material.uniforms.tDiffuse.value=skyTex
  water.material.fragmentShader=water.material.fragmentShader.replace('vUv.xy/vUv.w','vec2(p.x*.029+.43,abs(p.y)*.061+.569)')
 }
 let row=woods(rand,lite,skyTex),forest=[row,row.clone(),row.clone()];group.add(...forest)
 const haze=new T.FogExp2(0x648585,.012)
 const rainG=new T.BufferGeometry(),a=[]
 for(let i=0;i<1540;i++){
  let x=rand()*27-13.5,y=rand()*12,z=rand()*24-12
  a.push(x,y,z,x+.017,y+.065+rand()*.112,z)
 }
 rainG.setAttribute('position',new T.Float32BufferAttribute(a,3))
 let rain=new T.LineSegments(rainG,new T.LineBasicMaterial({transparent:true,opacity:.097,color:0xd1f3fc,depthWrite:false}))
 group.add(rain)
 let splash=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({size:.021,color:0xcee8ed,transparent:true,opacity:.74,depthWrite:false}))
 let droplets=new T.Float32BufferAttribute(new Float32Array(6*124*3),3)
 splash.geometry.setAttribute('position',droplets);splash.frustumCulled=false;group.add(splash)
 const jets=Array.from({length:124},()=>[TAU*rand(),.5+rand()*2.9,rand()**1.62*3.63+.65,rand()*.13])
 const hits=u.hits.value
 function impact(x,z,scale){
  let v=hits.pop();v.set(x,z,0,scale);hits.unshift(v)
 }
 let canvas=document.createElement('canvas');canvas.width=canvas.height=96
 let ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(48,48,1,48,48,48)
 grad.addColorStop(0,'#000e');grad.addColorStop(1,'#0000');ctx.fillStyle=grad;ctx.fillRect(0,0,96,96)
 let map=new T.CanvasTexture(canvas),shadow=[]
 for(let i=0;i<8;i++){
  let sh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  sh.rotation.x=-Math.PI/2;group.add(sh);shadow.push(sh)
 }
 function contact(i,x,z,w,d,opacity){
  let sh=shadow[i];sh.visible=true;sh.position.set(x,.052,z);sh.scale.set(w,d,1);sh.material.opacity=opacity
 }
 function update(t,dt,dist,dx){
  u.path.value=dist;u.clock.value=t
  forest.forEach((f,i)=>f.position.x=((i*36-dist%108+162)%108)-54)
  sky.rotation.y=.192
  let p=rainG.attributes.position
  for(let i=0;i<p.count;i+=2){
   let x=p.getX(i)-dx-dt*1.32,y=p.getY(i)-dt*11,h=p.getY(i+1)-p.getY(i)
   if(y<0)y+=12;if(x< -13.5)x+=27
   p.setXY(i,x,y);p.setXY(i+1,x+.017,y+h)
  }
  p.needsUpdate=true
  let count=0
  for(let e of hits){
   e.x-=dx;e.z+=dt
   if(e.z>1.17)continue
   for(let [a,s,v,delay] of jets){
    let f=e.z-delay,y=v*f-4.9*f*f
    if(y<=0)continue
    let radius=(.259+f*s)*e.w
    droplets.setXYZ(count++,e.x+cos(a)*radius,.06+y*e.w,e.y+sin(a)*radius*.69)
   }
  }
  droplets.needsUpdate=true;splash.geometry.setDrawRange(0,count)
 }
 return {soil:u.soil,gravel:u.gravel,group,haze,impact,update,contact,clear:()=>shadow.forEach(s=>s.visible=false),reset:()=>hits.forEach(e=>e.z=10)}
}
