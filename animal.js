import {tissue} from './connective.js'
import * as T from 'three'
import {Builder,V,C,n,rng,TAU,sin,cos,abs,sqrt,exp,pow,max,min,atan2,hypot,sat,smooth,signed,section,atX} from './geometry.js'
export function createAnimal(raptor,leather,lite=false){
 const r=raptor,rand=rng(r?911:59),group=new T.Group(),bones=[],rest=[]
 group.name=r?'Indoraptor':'Indominus_rex'
 const skin=new Builder(),horn=new Builder(),wet=new Builder(),eyes=new Builder(),hair=new Builder(),fluid=new Builder(),glass=new Builder(),lids=[],gaze=[],digits=[],toes=[]
 const H=r?2.87:3.32,F=r?.78:1,A=r?2.29:2.03,N=r?3.77:3.53,Y=H+(r?-.39:.16),size=r?.55:.92
 function bone(name,parent,x,y,z=0){
  let b=new T.Bone(),p=V(x,y,z);b.name=name
  if(parent===null){group.add(b);b.position.copy(p)}
  else{bones[parent].add(b);b.position.copy(p).sub(rest[parent])}
  rest.push(p);bones.push(b);return bones.length-1
 }
 const root=bone('Pelvis',null,0,H),thorax=bone('Ribs',root,.46,H),neck=bone('Neck',thorax,A,H),skull=bone('Skull',neck,N,Y),jaw=bone('Mandible',skull,N+.11,Y-.025)
 let tail=[],prev=root
 for(let i=0;i<8;i++){prev=bone('Tail_'+i,prev,-.39-i*.9,H);tail.push(prev)}
 const bodyBone=({x})=>{
  if(x<0){let a=min(7.999,-x/.9);let i=Math.floor(a);return [i?tail[i-1]:root,tail[i],a-i]}
  if(x<1.23)return [root,thorax,smooth(.07,1.2,x)]
  if(x<N-.83)return [thorax,neck,smooth(1.34,N-.79,x)]
  return [neck,skull,smooth(N-.79,N+.015,x)]
 }
 const base=C(r?0x283137:0x505c56),dark=C(r?0x0e1118:0x141c1e),belly=C(r?0x3d4546:0x797863),gold=C(0xb78839)
 const keratin=C(r?0x20212a:0x343534),tip=C(0x151619),gum=C(0x401f22),inside=C(0x330e19)
 function pigment(p,light=1,under=0,stripe=10){
  let {x,y,z}=p
  let wave=n(x*1.9,y*2.9,z*3.3),speck=n(x*10,y*10,z*10),fine=n(x*31,y*31,z*31)
  let blotch=smooth(-.21,.48,wave+.39*speck+.27*fine+.18*sin(x*11+1.3*y+speck))
  let c=base.clone().lerp(dark,blotch*.68).lerp(belly,under*.73)
  if(r&&stripe<2)c.lerp(gold,smooth(.114,.025,abs(stripe+wave*.041+speck*.047))*(.84+.21*fine))
  return c.multiplyScalar(light*(1+.36*speck+.38*fine))
 }
 const hide=p=>pigment(p)
 const claw=(p,t)=>keratin.clone().lerp(tip,t).multiplyScalar(.72+.28*sin(t*5))
 // Body stations: front-back position, center height, vertical radius, lateral radius.
 let barrel=[[-7.78,-.52,.003,.003],[-7.61,-.48,.046,.043],[-7,-.44,.091,.072],[-6,-.52,.151,.12],[-5,-.46,.245,.17],[-3.8,-.29,.31,.253],[-2.6,-.09,.42,.35],[-1.53,.04,.61,.46],[-.81,.08,.8,.578],[-.14,.04,.974,.71],[.54,-.022,1.04,.8],[1.17,-.08,1.065,.835],[1.78,-.11,.988,.759],[2.18,-.103,.836,.62],[2.52,-.013,.647,.505],[2.88,.118,.59,.439],[N-.29,.26,.556,.432],[N+.06,.283,.469,.39],[N+.38,.3,.08,.073],[N+.4,.3,.002,.002]]
 barrel=barrel.map(([x,y,h,w])=>{
  let slope
  if(r){
   slope=-.704*smooth(.24,3.04,x)+.249*exp(-x*x*1.06)+.16*smooth(2.75,3.59,x)
   h*=1-.147*exp(-(((x-.79)/.8)**2))-.17*smooth(2.1,2.78,x)
   w*=1-.17*exp(-(((x-.82)/.77)**2))-.145*smooth(2.1,2.91,x)
  }else{
   const bell=(c,w)=>exp(-(((x-c)/w)**2))
   slope=.178*bell(1.41,1.06)-.139*bell(2.49,.38)+.123*bell(3.26,.5)
   h*=1+.137*bell(1.26,1.27)+.095*bell(2.98,.8)
   w*=1+.097*bell(1.34,.92)+.125*bell(-1.11,1.39)
  }
  return [x,H+y+slope,h*F,w*F]
 })
 function spike(p,height,rad,dir,b,shade=1){
  let l=dir.clone().normalize().multiplyScalar(height)
  let path=[[...p.clone().addScaledVector(l,-.19).toArray(),rad*.91],[...p.toArray(),rad],[...p.clone().addScaledVector(l,.52).toArray(),rad*.57],[...p.clone().add(l).add(V(-height*.22,.02,0)).toArray(),.0008]]
  skin.tube(path,(q,t)=>pigment(q,shade).lerp(keratin,.87*t),b,lite?6:8,lite?1:2,1.5)
 }
 // Skull and mandible. The side wall is flattened at the tooth line.
 // The gums and scutes follow the different maxillary rims in sculpt.py.
 const upper=r?[
  [-.47,.06,.47,.092],[-.28,-.135,.829,.437],[0,-.157,.969,.551],[.22,-.138,1.018,.594],
  [.414,-.075,1.001,.544],[.60,-.005,.895,.469],[.79,.056,.81,.427],[1.02,-.005,.707,.391],
  [1.235,-.085,.685,.375],[1.46,-.115,.673,.377],[1.72,-.123,.625,.368],
  [1.87,-.12,.536,.343],[1.973,-.122,.44,.293],[2.046,-.105,.347,.204],[2.093,.064,.1,.016]
 ]:[[-.47,.16,.44,.008],[-.32,.017,.716,.352],[-.105,-.081,.88,.514],[.13,-.042,.937,.584],[.344,.014,.974,.591],[.552,.035,.94,.526],[.765,.073,.842,.457],[.97,.046,.775,.401],[1.24,-.014,.738,.388],[1.47,-.048,.723,.397],[1.702,-.056,.68,.394],[1.86,-.053,.626,.382],[1.959,-.045,.553,.337],[2.029,-.034,.444,.272],[2.115,.065,.23,.081]]
 const lower=r?[
  [-.249,-.215,-.072,.021],[-.085,-.43,-.034,.382],[.215,-.493,.038,.516],
  [.463,-.456,.013,.479],[.725,-.387,.011,.403],[.933,-.348,-.043,.358],
  [1.23,-.36,-.093,.337],[1.573,-.389,-.119,.322],[1.873,-.39,-.125,.266],
  [1.982,-.334,-.147,.173],[2.034,-.241,-.196,.015]
 ]:[[-.175,-.18,-.08,.01],[-.04,-.298,.007,.335],[.156,-.411,.035,.495],[.418,-.432,.022,.489],[.677,-.372,-.014,.401],[1.06,-.361,-.049,.36],[1.4,-.378,-.088,.331],[1.72,-.344,-.062,.317],[1.904,-.306,-.037,.257],[1.974,-.25,-.072,.17],[2.012,-.186,-.131,.009]]
 const k=r?.9:1,ky=r?.922:1,kz=r?.862:1
 const face=(x,y,z)=>V(N+x*k,Y+y*ky,z*kz)
 const point=(x,y,z,...rr)=>[...face(x,y,z).toArray(),...rr.map(v=>v*kz)]
 function cranial(data,b,isJaw){
  skin.grid((data.length-1)*8,56,(t,s)=>{
   let [x,lo,hi,w]=section(data,t*(data.length-1)),a=TAU*s,cs=cos(a),sn=sin(a)
   let y=lo+(hi-lo)*(.5+.5*signed(cs,.68))
   let socket=exp(-(((x-.54)/.204)**2+((y-.574)/.157)**2))
   let fossa=exp(-(((x-1.05)/.337)**2+((y-.431)/.17)**2))
   let z=w*signed(sn,.62)*(1-.19*socket-.099*fossa+.028*n(x*9,y*12,sn*5)+.02*cos(31*x+cs*2))
   let p=face(x,y,z),c=pigment(p,(1-.7*socket-.47*fossa)*(.88+.12*cos(x*13+y*9)),isJaw?smooth(-.12,-.39,y):0,isJaw?3:y-.3+x*.15+smooth(.16,.48,x))
   if(isJaw?cs>.54:cs<-.59)c.lerp(inside,smooth(.55,.89,abs(cs)))
   skin.point(p,c,x*1.55,s*3.62,b)
  })
 }
 cranial(lower,jaw,true)
 for(let q of [-1,1]){
  function line(path,b=skull,col=hide,mesh=skin){
   mesh.tube(path.map(([x,y,z,...rr])=>point(x,y,z*q,...rr)),col,b,lite?8:12,lite?3:4,1.8)
  }
  const lump=(mesh,x,y,z,rx,ry,rz,c,b=skull,tilt=0,yaw=0)=>mesh.oval(face(x,y,z*q).toArray(),[rx*k,ry*ky,rz*kz],c,b,lite&&mesh===skin?10:18,lite&&mesh===skin?6:10,[0,q*yaw,tilt])
  // Supraorbital crests, zygomatic ridges and the eye's deep orbital surround.
  // Separate convex clear coat, a radial iris with a dark limbal ring,
  // slit pupil, recessed sclera, and a glistening lower lid.
  const globe=bone(q>0?'Eye_L':'Eye_R',skull,...face(.54,.566,.475*q).toArray())
  gaze.push([globe,q])
  lump(wet,.541,.565,.473,.094,.056,.068,C(0x110b08),skull,-.18,.25)
  const pupilSpace=(a,t,depth)=>{
   let u=(r?.054:.047)*t*cos(a),v=(r?.046:.041)*t*sin(a)
   return face(.556+.963*u+depth*.28,.562+v-.15*u,(.523-.28*u+.96*depth)*q)
  }
  for(let dome of [false,true]){
   const mesh=dome?glass:eyes
   mesh.grid(18,lite?52:98,(t,s)=>{
    const a=s*TAU
    let p=pupilSpace(a,t,(dome?.025:.016)*(1-t*t)+.004)
    let pupil=smooth(.169,.217,hypot(t*cos(a),t*sin(a)*.23))
    let rays=.16*sin(a*37+3*t)+.17*sin(a*71-6*t)+.13*sin(a*14+2*t)
    let c=C(0x7c360c).lerp(C(0xe89632),.57+rays).multiplyScalar(.89-.29*sin(a))
    c.lerp(C(0x100904),1-pupil*smooth(1,.774,t))
    mesh.point(p,dome?C(0x718482):c,s,t,globe)
   },q>0)
  }
  line([[.442,.558,.508,.001],[.51,.519,.535,.004],[.594,.512,.526,.003],[.634,.522,.499,.001]],skull,C(0x664434),wet)
  // Wrinkled upper eyelid rotates across the cornea around a local hinge.
  let lid=bone(q>0?'Lid_L':'Lid_R',skull,...face(.541,.565,.476*q).toArray())
  lids.push([lid,q])
  skin.grid(10,20,(t,s)=>{
   let a=(s-.5)*2.96,th=.458+1.12*t
   let x=.541+.105*sin(a),y=.564-.037*sin(a)+.065*cos(a)*sin(th)
   let z=(.473+.082*cos(a)*cos(th))*q
   let p=face(x,y,z)
   skin.point(p,pigment(p,.16+.39*t),s*.4,t*.26,lid)
  },q<0,false)
  for(let j=0;j<3;j++){
   let f=j*.026
   line([[.324,.54-f,.498,.004],[.445,.476-f,.521,.016-j*.003],[.594,.463-f,.518,.013-j*.002],[.693,.507-f,.453,.003]],skull,p=>pigment(p,.57))
  }
  // Minute, uneven ossicles along the nasal ridge.
  for(let j=0;j<15;j++){
   let x=.809+.071*j,u=atX(upper,x)
   let w=.016+.039*rand()
   lump(skin,x,u[2]-.057+rand()*.03,u[3]*(.316+.25*rand()),w*1.94,w,w*.96,p=>pigment(p,.82))
  }
  for(let j=0;j<6;j++){
   let p=face(.25-j*.091,.71+.114*sin(j),q*(.456+.078*sin(j*.7)))
   spike(p,.074+rand()*.121,.063,V(-.82,.36,q*.68),skull)
   if(r||j%2===0)hair.tube([[...p.toArray(),.013],[p.x-.265,p.y+.204,p.z+q*.087,.008],[p.x-.58-rand()*.35,p.y+.16+rand()*.18,p.z+q*.156,.0006]],tip,skull,5,4)
  }
  for(let j=0;j<(r?14:46);j++){
   const x=-.08+rand()*.94,[,lo,hi,w]=atX(upper,x),z=w*q*(.37+.36*rand())
   const p=face(x,hi-.101,z)
   spike(p,.094+rand()*.133,.055+rand()*.035,V(-.61,.83,q*.41),skull,.87)
  }
  for(let j=0;j<24;j++){
   let x=.81+j*.045,[,lo,hi,w]=atX(upper,x)
   lump(skin,x,lo+.128+rand()*.088,w*(r?.82:.92),.022+rand()*.019,.018,.018,p=>pigment(p,.5+rand()*.25))
  }
  for(let down of [false,true]){
   let data=down?lower:upper,b=down?jaw:skull,sg=down?1:-1,count=down?15:17
   const socket=(x)=>{let [,lo,hi,w]=atX(data,x);return [x,down?hi-.054:lo+(r?.109:.092),w*(down?.68:r?.731:.748)]}
   let roots=Array.from({length:35},(_,i)=>[...socket(.27+i*(down?1.639:1.694)/34),.027+.012*rand(),.025+.016*rand()])
   line(roots,b,gum,wet)
   for(let j=0;j<count;j++){
    let [x,y,z]=socket((down?.554:.467)+(down?1.352:1.51)*j/(count-1))
    let l=(down?.158:.223)*(.57+.726*rand())*(j<3?.69:1)*(j%4===0?1.27:1)
    const worn=rand()<.094
    if(worn)l*=.56
    let w=(r?.942:1)*(.028+.021*rand()),hook=rand()*.068-.019,stain=.61+.33*rand()
    y+=sg*(down?.018:.011)
    x+=.045*(rand()-.53)
    let c=hook+.011,off=rand()*.041
    lump(wet,x,y-sg*.013,z,w*1.26,.036,w*1.08,p=>gum.clone().multiplyScalar(.52+rand()*.7),b)
    line([[x,y,z,w],[x+.008,y+sg*l*.34,z+.018,w*.82],[x-.31*c,y+sg*l*.75,z+.018+off*.54,w*.44],[x-c,y+sg*l,z+.022+off,worn?.011:.001]],b,(p,t)=>C(0x3b1c11).lerp(C(0xd6c79d),smooth(.03,.81,t)*(stain+.18*rand()+.25*n(p.x*155,p.y*48,p.z*78))),horn)
   }
   for(let j=0;j<2;j++){
    let x=down?1.958-.024*j:(r?2.037:2.061)-.028*j
    let y=down?(r?-.19:-.109):(r?-.047:.026),z=.038+.078*j
    const len=down?(r?.147:.126):.167+.022*j
    line([[x,y,z,.038],[x+.009,y+sg*len*.52,z,.029],[x-.009,y+sg*len,z,.001]],b,(p,t)=>C(0x5d341e).lerp(C(0xcaba8e),t),horn)
   }
  }
  // The thin saliva bridges use the same two bones as the cheek web.
  for(let j=0;j<3;j++){
   let x=[.767,.813,1.34][j]+.043*q
   if(j===2&&q===-1)continue
   let w=atX(upper,x)[3]*.612
   fluid.tube([point(x,.096,q*w,.011),point(x-.021,.007,q*w,.0038),point(x-.009,-.023,q*w,.002),point(x+.009,-.068,q*w,.003),point(x+.016,-.124,q*w,.008)],C(0x94afb0),(p,t)=>[skull,jaw,t],5,3)
  }
  // Compliant skin at both corners of the mouth.
  wet.grid(10,8,(t,s)=>{
   let x=.038+s*(.719-.114*sin(Math.PI*t)),z=(.377-.105*s-.064*sin(t*Math.PI)*s+.011*sin(s*28+2*t))*q
   wet.point(face(x,.106-.275*t,z),gum.clone().multiplyScalar(.56+.35*sin(s*14)),s,t,[skull,jaw,t])
  },q>0,false)
 }
 wet.tube([point(-.061,-.072,0,.16,.13),point(.182,-.036,0,.364,.165),point(.404,-.024,0,.306,.144),point(.532,-.031,0,.021,.061)],inside,(p,t)=>[skull,jaw,.42],20,6)
 const tongue=bone('Tongue',jaw,...face(.395,-.14,0).toArray())
 for(let j=0;j<13;j++){
  let x=.44+j*.109,w=.249-.028*x
  wet.tube([point(x,.084,-w,.012),point(x-.048,atX(upper,x)[1]+.016,0,.035,.029),point(x,.084,w,.012)],inside,skull,9,4,1,V(1,0,0))
 }
 wet.tube([point(.02,-.167,0,.217,.11),point(.54,-.114,0,.276,.123),point(1.14,r?-.189:-.14,0,.223,.098),point(1.523,r?-.174:-.118,0,.157,.061),point(1.76,r?-.156:-.105,0,.006,.005)],(p,t)=>inside.clone().lerp(C(0x6b343b),t*(.68+.34*rand())),(p,t)=>[jaw,tongue,smooth(.17,.81,t)],30,8)
 const legs=[]
 for(let q of [1,-1]){
  let label=q===1?'L':'R',z=(r?.475:.597)*q
  let P=[V(0,H,z*1.09),V(.67,H-1.111,z*1.09),V(-.63,1.19,z*1.09),V(-.201,.218,z*1.09)]
  let hip=bone('Thigh_'+label,root,...P[0].toArray()),knee=bone('Knee_'+label,hip,...P[1].toArray()),heel=bone('Hock_'+label,knee,...P[2].toArray()),foot=bone('Foot_'+label,heel,...P[3].toArray())
  const glute=bone('Iliotibial_'+label,root,.09,H-.14,z),flank=bone('Flank_'+label,thorax,.84,H-.27,z)
  for(let j=0;j<10;j++){
   let x=-.51+j*.04,y=.993-j*.072
   skin.oval([x+.093,y,z*1.09],[.058,.059,.11*F],p=>pigment(p,.74),heel,9,5,[0,0,.47])
  }
  for(let d=-1;d<=1;d++){
   let l=d===0?.66:.499,sick=r&&d===-1,W=z*1.09,end=W+q*d*.392*F
   const digit=bone('Toe_'+label+'_'+(d+1),foot,.032,.148,W+q*d*.188*F)
   toes.push({digit,q,d,sick})
   skin.tube([[-.212,.155,W+d*q*.117,.112,.083],[-.012,.146,W+d*q*.202*F,.154*F,.142],[.154,.165,W+d*q*.281*F,.139*F,.159],[l*.67,sick?.26:.122,end*.95,.13*F,.122],[l-.048,sick?.347:.129,end,.114*F,.114],[l+.05,sick?.35:.127,end,.037,.039]],hide,(p,t)=>[foot,digit,smooth(.16,.56,t)],14,4,1.8,V(0,0,1),.099)
   let ty=sick?.351:.132
   horn.tube([[l-.093,ty,end,.082,.087],[l+.045,ty+(sick?.125:.032),end,.103*F,.104],[l+(sick?.262:.173),ty+(sick?.15:.002),end,.069,.078],[l+(sick?.419:.278),sick?.176:.026,end,.002]],claw,digit,12,4)
  }
  horn.tube([[-.31,.469,z*1.09,.064],[-.52,.37,z*1.09,.061],[-.591,.219,z*1.09,.001]],claw,heel)
  // Forelimbs have a second set of bones so the hands lag behind the shoulder.
  const sz=(r?.489:.635)*q,sY=H-(r?.395:.163),eY=sY-(r?.93:.819),wY=eY-(r?.666:.481),wx=A+(r?.28:.209)
  const scap=bone('Scapula_'+label,thorax,A-.065,sY+.16,sz)
  let arm=bone('Shoulder_'+label,scap,A,sY,sz),elbow=bone('Elbow_'+label,arm,A-.36,eY,sz*1.33),wrist=bone('Wrist_'+label,elbow,wx,wY,sz*1.57)
  for(let j=0;j<4;j++){
   let dx=(j-1.5)*.124,l=(r?.382:.423)*(j===0?.69:j===2?1:.88),ex=wx+.27+dx*1.88,ez=sz*1.61-q*(j===0?.249:dx*.38),ey=wY-.199-l
   let finger=bone('Finger_'+label+'_'+j,wrist,wx+.195+dx,wY-.248,sz*1.61)
   digits.push({finger,q,j})
   skin.tube([[wx+.15+dx*.67,wY-.132,sz*1.601,.071],[wx+.195+dx,wY-.248,sz*1.61,.078],[ex-.04,ey+.135,ez+q*.047,.056],[ex,ey,ez,.059],[ex-.023,ey-.039,ez,.031]],hide,(p,t)=>[wrist,finger,smooth(.1,.58,t)],10,3,2)
   horn.tube([[ex-.019,ey+.07,ez,.044],[ex+.02,ey-.046,ez,.073],[ex-.015,ey-.183,ez-q*.042,.049],[ex-(r?.148:.216),ey-(r?.296:.355),ez-q*.15,.0015]],claw,finger,10,4)
  }
  if(!r)for(let k=0;k<7;k++){
   let t=k/7,x=A-.319+t*.392,y=eY-.085-t*.354,z=sz*(1.48+.23*t)
   hair.tube([[x,y,z,.01],[x-.097,y+.043,z+.063*q,.009],[x-.182-rand()*.14,y+.098,z+.105*q,.0005]],tip,elbow,5,3)
  }
  legs.push({P,hip,knee,heel,foot,arm,elbow,wrist,q,glute,scap,flank})
 }
 tissue({r,hair,lite,skin,H,A,Y,N,F,legs,bodyBone,pigment,barrel,root,thorax,neck})
 const skeleton=new T.Skeleton(bones)
 group.updateMatrixWorld(true);skeleton.calculateInverses()
 const [map,normalMap,roughnessMap]=leather
 for(let [builder,name,options] of [
  [skin,'Scales',{map,normalMap,roughnessMap,roughness:.48,normalScale:new T.Vector2(1.26,1.26)}],
  [wet,'Mouth',{roughness:.356,side:T.DoubleSide}],
  [horn,'Teeth_and_claws',{roughness:.384}],
  [glass,'Cornea',{roughness:.064,transparent:true,opacity:.22,depthWrite:false}],
  [fluid,'Saliva',{roughness:.123,transparent:true,opacity:.43,depthWrite:false}],
  [hair,'Quills',{roughness:.51}],
  [eyes,'Iris',{roughness:.16,emissive:0x060200}]]){
  let mat=new T.MeshStandardMaterial({vertexColors:true,...options})
  let mesh=new T.SkinnedMesh(builder.build(),mat)
  mesh.name=name;mesh.castShadow=builder!==glass&&builder!==fluid;mesh.receiveShadow=true;mesh.frustumCulled=false
  mesh.bind(skeleton,new T.Matrix4());group.add(mesh)
 }
 const period=r?1.63:2.44,stride=r?3.93:3.74
 const axis=V(1,0,0),turn=V(0,0,1)
 const rz=a=>new T.Quaternion().setFromAxisAngle(turn,a)
 // In the stalking gait the opposite hand lands just after a hind foot.
 // Solve the elbow in body space, then cancel wrist rotation to hold the
 // digits against the ground during support. Do this before group scaling.
 function forelimb(limb,phase,weight,contacts){
  const {q,arm,elbow,wrist,scap}=limb
  const s=((phase+(q>0?.448:.948))%1+1)%1
  const plant=.426,u=sat((s-plant)/(1-plant)),lift=sin(Math.PI*u)**2
  const goal=V(A+.178+stride*(.5*plant-s+smooth(0,1,u)),.887+.366*lift,q*(.859+.123*lift))
  const upper=bones[arm],mid=bones[elbow],hand=bones[wrist]
  const orient=new T.Quaternion(),pivot=V()
  for(let i of [root,thorax,scap]){
   pivot.add(bones[i].position.clone().applyQuaternion(orient))
   orient.multiply(bones[i].quaternion)
  }
  pivot.add(upper.position.clone().applyQuaternion(orient))
  let dir=goal.clone().sub(pivot),distance=dir.length()
  dir.normalize()
  let pole=V(-1,-.13,.215*q)
  pole.addScaledVector(dir,-pole.dot(dir)).normalize()
  const a=mid.position.length(),b=hand.position.length()
  let fraction=(a*a+distance*distance-b*b)/(2*distance)
  let v=dir.clone().multiplyScalar(fraction).addScaledVector(pole,sqrt(max(0,a*a-fraction*fraction))).normalize()
  const first=new T.Quaternion().setFromUnitVectors(mid.position.clone().normalize(),v)
  v.multiplyScalar(-a).addScaledVector(dir,distance).normalize()
  const second=new T.Quaternion().setFromUnitVectors(hand.position.clone().normalize(),v)
  upper.quaternion.slerp(orient.invert().multiply(first),weight)
  mid.quaternion.slerp(first.clone().invert().multiply(second),weight)
  hand.quaternion.slerp(second.invert().multiply(rz(lift*(u-.31)*.46)),weight)
  contacts.push({x:goal.x+.261,z:goal.z,phase:s,height:.366*lift+.61*(1-weight),hand:true,weight})
  return weight*(1-lift)
 }
 const pose=(t,walk,roar,phase=t/period)=>{
  const w=phase*TAU,breath=sin(2.17*t+.6)
  const stalk=r?(.5+.5*smooth(-.63,.33,cos(.79*t))-.5*smooth(.26,.87,-cos(.79*t)))*(1-smooth(0,.6,roar)):0
  const fixation=(time,start,len)=>smooth(start,start+.145,time)*smooth(start+len,start+len-.13,time)
  const seconds=(t+30)%10
  let blink=exp(-(((seconds-2.38)**2)/.0061))+exp(-(((seconds-6.79)**2)/.0091))
  const glance=time=>fixation(time,1.47,1.437)-.74*fixation(time,4.14,1.07)+.41*fixation(time,7.12,.671)
  const dart=glance(seconds)
  for(let [id,q] of gaze)bones[id].rotation.set(-q*(.067*sin(2.1*t)-.033*dart),q*(.237*dart+.042*sin(t*1.6)),0)
  bones[tongue].rotation.z=.037*sin(3.12*t)+roar*(.059+.054*sin(t*7.7))
  for(let {digit,q,d,sick} of toes){
   let s=(phase+(q>0?0:.5))%1,lift=sin(Math.PI*smooth(.613,.993,s))**2
   bones[digit].rotation.set(0,q*d*.13*lift,(sick?.12:.013)*sin(t*3.4)*lift-.18*lift)
  }
  let scan=sin(t*.67+.61)*smooth(.32,.93,sin(t*.86+.74))*(1-roar)
  scan+=(r?.56:.21)*glance(seconds-.181)*(1-roar)
  for(let [lid,q] of lids)bones[lid].rotation.x=q*(.014+1.41*blink+.11*roar)
  
  // Transfer weight over the supporting leg, settle at heel strike, rise at midstance.
  const sway=.094*sin(w-.233)*walk
  const bob=(-.073*cos(2*w-.68)-.012*cos(4*w-1.44)+.009*sin(w))*walk+.011*breath+.067*roar
  const yaw=.087*cos(w-.308)*walk,roll=.047*sin(w-.49)*walk
  const pelvis=bones[root]
  pelvis.position.set(-.023*sin(2*w+.13)*walk,H+bob,sway)
  pelvis.rotation.set(roll,yaw,.011*sin(2*w-.3))
  bones[thorax].rotation.set(-roll*1.35,-yaw*1.51,.018*sin(2*w-.86)*walk+.096*roar+.013*breath-.108*stalk)
  bones[neck].rotation.set(.026*sin(t*1.79),.053*sin(t*1.13)+yaw*.23+.141*scan,.019*sin(t*1.36)+.033*sin(2*w-.9)*walk+.234*roar-.067*stalk+.026*breath)
  bones[skull].rotation.set(.028*sin(t*2.6),.071*sin(t*1.31+.72)+.188*scan+.052*dart,-.136+.156*stalk-.098*abs(scan)+.038*sin(2*w-2.71)*walk+.113*roar+.022*roar*sin(t*17))
  bones[jaw].rotation.z=-(r?.053:.064)-.021*sin(t*3.34)-.687*roar-.022*roar*sin(t*19)
  tail.forEach((id,i)=>bones[id].rotation.set(0,(i===0?-.49*yaw:0)+(r?.082:.047)*sin(w-(r?.643:.46)*i)*walk+.034*glance((seconds-.124*i+10)%10)+.031*cos(t*1.26-.44*i),.018*sin(2*w-.49*i)*walk+.025*sin(t*1.25-i*.78)))
  let contacts=[]
  for(let {P,hip,knee,heel,foot,arm,elbow,wrist,q,scap,glute,flank} of legs){
   let s=((phase+(q===1?0:.5))%1+1)%1,plant=r?.576:.609,u=sat((s-plant)/(1-plant)),sw=sin(Math.PI*u)
   const push=smooth(plant-.116,plant+.064,s)*(1-smooth(.2,.74,u))
   const toeAngle=-.369*push+.134*sin(Math.PI*smooth(.49,1,u))
   const swing=walk*(r?.406:.359)*pow(sw,1.52)
   const x=P[3].x+stride*(plant/2-s+smooth(0,1,u))*walk+.31*q*(1-walk)+.918*(1-cos(toeAngle))-.165*sin(toeAngle)
   const y=P[3].y+swing-1.072*min(0,sin(toeAngle))-.165*(1-cos(toeAngle))
   const ankle=V(x,y,P[3].z+q*.103*sw)
   const shin=P[3].clone().sub(P[2]),calf=P[2].clone().sub(P[1]),thigh=P[1].clone().sub(P[0])
   const alpha=.152*cos(s*TAU-.26)*walk-.056*push-.177*sw
   const pivot=bones[hip].position.clone().applyQuaternion(pelvis.quaternion).add(pelvis.position)
   const target=ankle.clone().sub(shin.applyAxisAngle(turn,alpha)).sub(pivot)
   const twist=atan2(-target.z,-target.y)
   let dx=target.x,dy=-hypot(target.y,target.z)
   let a=hypot(thigh.x,thigh.y),b=hypot(calf.x,calf.y),d=hypot(dx,dy)
   let thighAng=atan2(dy,dx)+Math.acos(max(-1,min(1,(a*a+d*d-b*b)/(2*a*d))))
   let calfAng=atan2(dy-a*sin(thighAng),dx-a*cos(thighAng))
   let da=thighAng-atan2(thigh.y,thigh.x),db=calfAng-atan2(calf.y,calf.x);db=atan2(sin(db),cos(db))
   const plane=new T.Quaternion().setFromAxisAngle(axis,twist)
   bones[hip].quaternion.copy(pelvis.quaternion).invert().multiply(plane).multiply(rz(da))
   bones[knee].rotation.z=db-da
   bones[heel].quaternion.copy(plane).multiply(rz(db)).invert().multiply(rz(alpha))
   bones[foot].rotation.z=toeAngle-alpha
   // Superficial tissue has reduced rotation and a loading-dependent bulge.
   const load=sin(Math.PI*sat(s/plant)),v=cos(w-.41)*q
   bones[glute].rotation.z=.39*da
   bones[glute].position.copy(rest[glute]).sub(rest[root]).add(V(.093*v,.036*load,q*(.066*load+.041*sw)))
   bones[flank].position.copy(rest[flank]).sub(rest[thorax]).add(V(.061*v,.031*load,q*(.042*breath+.022*load+.059*roar)))
   bones[scap].position.copy(rest[scap]).sub(rest[thorax]).add(V(-.092*v,-.043*sin(w-.6)*q,q*(.016+.027*roar)))
   bones[scap].rotation.z=-.113*v+.096*roar
   bones[arm].rotation.z=-.134*v+.172*roar+.028*sin(t*1.6)
   bones[elbow].rotation.z=.043*sin(t*3+q)+q*.091*sin(w-.31)*walk+.248*roar+(r?.419:0)
   bones[wrist].rotation.z=.117*sin(w-.65)*q*walk+.044*sin(t*2.13)-.063+(r?.232:0)
   contacts.push({x:x+.259,z:ankle.z,phase:s,height:y-.218})
  }
  for(let limb of legs){
   const weight=r?forelimb(limb,phase,stalk,contacts):0
   for(let {finger,q,j} of digits)if(q===limb.q){
    let f=.081*sin(t*2.53+.6*j+q)+.062*sin(w*q-.44*j)+roar*(.17+.051*j)
    bones[finger].rotation.set(q*(.08*sin(w+j)+.076*(j-1))*(1-weight),.044*q*sin(t+j)*(1-weight),f*(1-weight))
   }
  }
  group.updateMatrixWorld(true)
  return contacts
 }
 function clip(){
  const count=192,duration=period*3,keys=[],samples=bones.map(()=>[]),pos=bones.map(()=>[])
  for(let j=0;j<=count;j++){
   let t=duration*j/count
   let mix=smooth(.85,1,j/count)
   if(mix>0){
    pose(t-duration,1,0,j/count*3)
    let rest=bones.map(b=>[b.position.clone(),b.quaternion.clone()])
    pose(t,1,0)
    bones.forEach((b,i)=>{b.position.lerp(rest[i][0],mix);b.quaternion.slerp(rest[i][1],mix)})
   }else pose(t,1,smooth(.28,.38,j/count)*smooth(.71,.51,j/count))
   keys.push(t);bones.forEach((b,k)=>pos[k].push(...b.position.toArray()))
   bones.forEach((b,k)=>samples[k].push(...b.quaternion.toArray()))
  }
  const tracks=[]
  pos.forEach((row,k)=>{
   if(k&& !/^(Scapula|Iliotibial|Flank)/.test(bones[k].name))return
   row.splice(-3,3,...row.slice(0,3))
   tracks.push(new T.VectorKeyframeTrack(bones[k].name+'.position',keys,row))
  })
  bones.forEach((b,k)=>{
   let a=samples[k];a.splice(-4,4,...a.slice(0,4))
   tracks.push(new T.QuaternionKeyframeTrack(b.name+'.quaternion',keys,a))
  })
  return new T.AnimationClip('Walk_and_roar',duration,tracks)
 }
 group.scale.setScalar(size)
 return {group,pose,clip,size,period,stride,head:bones[skull],H,N,Y,bones,legs}
}
