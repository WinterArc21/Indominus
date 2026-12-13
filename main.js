import {forestLens} from './lens.js'
import {illuminate} from "./surface.js"
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {createAnimal} from './animal.js'
import {leather,V,C,smooth,TAU,max,min,cos,sin} from './geometry.js'
import {habitat} from './habitat.js'
import rain from './rain.mp3'
import step0 from './step0.mp3'
import step1 from './step1.mp3'
import call0 from './call0.mp3'
import call1 from './call1.mp3'
const $=id=>document.getElementById(id), offline='<!doctype html>'+document.documentElement.outerHTML
const paths={
 pause:'M8 5v14M16 5v14',play:'M6 4l14 8-14 8Z',
 audio:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m-6 0 6-6',
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 4q8 8 0 16',
 roar:'M2 10v4m4-7v10m4-14v18m4-15v12m4-10v8m4-6v4',
 spin:'M8 8C-2 10 0 17 12 17c12 0 14-7 5-9M9 14l4 3-4 4M12 3v7',
 closeup:'M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4 M6 12q6-8 12 0-6 8-12 0 M11 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
 reset:'M3 4v6h6 M4 9a9 9 0 1 1 1 8',
 mode:'M12 2 5 11h3l-5 7h18l-5-7h3zM12 18v4',
 downloads:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 model:'M2 7l10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5m-10 5v10',
 code:'M8 6l-6 6 6 6m8-12 6 6-6 6m-3-15-3 18'
}
function icon(id,key=id,text){
 let el=$(id),v=el.querySelector('svg');if(v)v.remove()
 el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[key]+'"/></svg>')
 if(text){el.dataset.tip=text;el.setAttribute('aria-label',text)}
}
icon('pause','pause','Pause');icon('spin','spin','Auto orbit');icon('closeup','closeup','Head view')
icon('mode','mode','Studio view');icon('reset','reset','Reset camera')
for(let i of ['audio','downloads','roar'])icon(i)
icon('source','code');icon('offline','downloads');icon('rexGLB','model');icon('rapGLB','model')
let toastTimer
function note(s){$('notice').textContent=s;$('notice').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('notice').hidden=true,2400)}
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
const lite=new URLSearchParams(location.search).has('lite')||(!new URLSearchParams(location.search).has('full')&&debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)))
const canvas=renderer.domElement
document.querySelector('main').append(canvas)
renderer.shadowMap.enabled=!lite;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04
const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.035,137)
const photograph=forestLens(renderer,camera,lite)
const controls=new OrbitControls(camera,canvas)
controls.enableDamping=true;controls.dampingFactor=.115;controls.autoRotateSpeed=1.08;controls.zoomSpeed=1.14
const hemi=new T.HemisphereLight(0xe2f5ff,0xb2a18a,1.16)
const key=new T.DirectionalLight(0xffefd3,2.36),rim=new T.DirectionalLight(0xabeaff,3.62),fill=new T.DirectionalLight(0xcbebff,.65)
key.position.set(6,10,5);rim.position.set(-3,6,-5);fill.position.set(1,2,5)
key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.018;key.shadow.bias=-.0002
Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.5,far:32});key.shadow.camera.updateProjectionMatrix()
scene.add(hemi,key,rim,fill)
let mat=leather(),animals=[createAnimal(false,mat,lite),createAnimal(true,mat,lite)]
animals.forEach(a=>scene.add(a.group))
let world=habitat(scene,lite)
let weather=illuminate(animals,world)
let paused=false,studio=false,focus=false,choice=0,t=0,distance=0,phase=.013,clock=-1,call=-6,active=[0],nextCall=5.6,prevS=Array(6).fill(-1)
let mp3=[new Audio(call0),new Audio(call1)],foley=[new Audio(step0),new Audio(step1)],ambience=new Audio(rain),audio=false
let muted=false
ambience.loop=true;ambience.volume=.49
function play(el,level=1){
 el.currentTime=0;el.volume=level
 if(audio)el.play().catch(()=>{})
}
function toggleAudio(){
 audio=!audio;muted=!audio;icon('audio',audio?'sound':'audio',audio?'Mute sound':'Enable sound')
 $('audio').classList.toggle('on',audio)
 if(!audio)[...mp3,...foley,ambience].forEach(a=>a.pause())
 else if(!paused)ambience.play().catch(()=>{})
}
function pause(){
 paused=!paused;icon('pause',paused?'play':'pause',paused?'Play':'Pause')
 for(let a of [...foley,...mp3,ambience]){
  if(paused){a.wasPlaying=!a.paused;a.pause()}
  else if(audio&&(a.wasPlaying||a===ambience))a.play().catch(()=>{})
 }
}
function roar(manual=false){
 if(manual&&paused)pause()
 if(manual&&!audio&&!muted)toggleAudio()
 call=t;nextCall=t+10.5
 active.forEach(i=>play(mp3[i],choice===2?.57:.85))
}
function lighting(){
 world.group.visible=!studio;world.reset()
 scene.background=C(studio?0x203136:0x799a98);scene.fog=studio?null:world.haze
 hemi.intensity=studio?1.62:1.12
 controls.maxPolarAngle=studio?Math.PI-.004:Math.PI*.73;controls.minPolarAngle=.004
 $('mode').classList.toggle('on',studio)
 icon('mode','mode',studio?'Forest view':'Studio view')
}
function setFocus(value){
 focus=value;$('closeup').classList.toggle('on',focus);icon('closeup','closeup',focus?'Full body':'Head view')
}
let tracking=V(),restZoom=1
function centerHead(a){
 const tip=a.bones[4].localToWorld(V(1.22,-.17,0))
 return a.head.localToWorld(V(.887,.346,0)).lerp(tip,.369)
}
function frame(){
 let a=animals[active[0]],size=a.size,wide=choice===2
 const ratio=Math.max(.99,1.53/camera.aspect)
 camera.fov=33;camera.zoom=Math.min(1,1.75/ratio);controls.minDistance=.35;controls.maxDistance=34
 if(focus){
  tracking=centerHead(a)
  controls.target.copy(tracking)
  camera.position.copy(tracking).add(V(3.85,.569,4.05).multiplyScalar(size*Math.min(1.75,ratio)))
 }else if(!studio){
  // Approach from the front on narrow screens so the body recedes
  // into the frame without moving the camera above the animals.
  let portrait=1-smooth(.49,1.56,camera.aspect)
  camera.fov=42+portrait*6
  camera.zoom=min(1,camera.aspect/.50)
  let azimuth=wide?.58+.82*portrait:.61+.78*portrait
  let range=wide?12.4+5.8*portrait:10.22+.67*portrait+.69*Math.exp(-(((camera.aspect-1.285)/.24)**2))
  let target=V(wide?.55+1.15*portrait:.79+1.56*portrait,wide?2.53:choice?2.15:2.72,0).multiplyScalar(size)
  controls.target.copy(target)
  camera.position.set(target.x+range*size*sin(azimuth),wide?1.51:choice?.66:1.04,range*size*cos(azimuth))
 }else{
  let target=V(.38,wide?2.07:a.H*.72,0).multiplyScalar(size)
  controls.target.copy(target)
  camera.position.copy(target).add((wide?V(8.5,3.46,14.62):V(6.51,1.55,13.68)).multiplyScalar(size*Math.min(1.75,ratio)))
 }
 restZoom=camera.zoom
 camera.updateProjectionMatrix();controls.update()
}
function select(i){
 choice=i;active=i===2?[0,1]:[i];setFocus(false);world.reset()
 phase=.076;call=-6;nextCall=t+5.7;prevS.fill(-1)
 for(let j=0;j<2;j++){
  let a=animals[j];a.group.visible=active.includes(j)
  a.group.position.set(i===2?(j?1.29:-.65):0,0,i===2?(j?1.61:-1.61):0)
  a.pose(t,1,0,phase);mp3[j].pause()
 }
 document.querySelectorAll('nav button').forEach((b,j)=>{b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',j===i)})
 frame()
}
function resize(){
 let w=innerWidth,h=innerHeight
 renderer.setPixelRatio(min(devicePixelRatio,Math.sqrt((lite?458000:1850000)/(w*h)),2));renderer.setSize(w,h)
 camera.aspect=w/h;frame()
}
function advance(dt){
 let a=animals[active[0]],speed=a.size*a.stride/a.period,cadence=1+.054*sin(.97*t)-.073*sin(t*.78+.33)-.245*smooth(.05,.85,t-call)*smooth(3.2,1.73,t-call),dx=speed*dt*cadence
 distance+=dx;t+=dt;phase+=dt*cadence/a.period
 if(t>=nextCall)roar()
 // As the head rises, leave room for the crest without changing the
 // orbit point or pulling against a drag. Ignore individual jaw tremors.
 const age=(t-call)/(choice===1?2.86:3.6)
 const lift=smooth(.008,.24,age)*smooth(.995,.64,age)
 const widening=studio||focus?0:choice===0?.237:choice===1?.074:.058
 const zoom=restZoom/(1+lift*widening)
 if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
 weather(distance,studio);world.clear()
 for(let i of active){
  let m=animals[i],s=m.size,o=m.group.position,gait=choice===2&&i===1?phase*animals[0].size*animals[0].stride/(s*m.stride)+.34:phase
  let age=t-call,j=age/(i?2.86:3.6)
  let open=smooth(.086,.24,j)*smooth(.914,.621,j)*(.938+.042*sin(age*18))
  let feet=m.pose(t,1,open,gait)
  world.contact(i*3,o.x+.2,o.z,9.24*s,2.95*s,.78)
  feet.forEach(({x,z,phase:step,height,hand,weight},k)=>{
   let x1=x*s+o.x,z1=z*s+o.z,h=i*2+k
   if(step<prevS[h]&&(!hand||weight>.89)){
    world.impact(x1,z1,hand?s*.52:s)
    if(!hand)play(foley[i],i?.35:.58)
   }
   prevS[h]=step;world.contact(i*3+k+1,x1,z1,(hand?.95:1.79)*s,(hand?.65:1.13)*s,hand?weight*max(0,.78-height*2):.94-height)
  })
 }
 if(focus){
  let target=centerHead(a),delta=target.clone().sub(tracking)
  camera.position.add(delta);controls.target.add(delta);tracking=target
 }
 if(!studio)world.update(t,dt,distance,dx)
}
let dirty=true
controls.addEventListener('change',()=>dirty=true)
document.addEventListener('click',()=>dirty=true)
window.addEventListener('resize',()=>dirty=true)
function loop(ms){
 let dt=clock<0?0:min(lite?.26:.12,(ms-clock)/1000);clock=ms
 if(paused&&!dirty&&!controls.autoRotate){requestAnimationFrame(loop);return}
 dirty=false
 advance(paused?0:dt)
 controls.update(dt)
 if(!studio&&camera.position.y<.117)camera.position.y=.117
 photograph(scene,controls.target,studio);$('loading').hidden=true
 requestAnimationFrame(loop)
}
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>select(i))
$('audio').onclick=toggleAudio;$('pause').onclick=pause;$('roar').onclick=()=>roar(true)
$('spin').onclick=()=>{$('spin').classList.toggle('on',controls.autoRotate=!controls.autoRotate)}
$('closeup').onclick=()=>{setFocus(!focus);frame()}
$('reset').onclick=()=>{setFocus(false);controls.autoRotate=false;$('spin').classList.remove('on');frame()}
$('mode').onclick=()=>{studio=!studio;lighting();if(!studio&&camera.position.y<.3)frame()}
function menu(show){$('files').hidden=!show;$('downloads').setAttribute('aria-expanded',show)}
$('downloads').onclick=()=>menu($('files').hidden)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#files,#downloads'))menu(false)})
function save(blob,name){
 const url=URL.createObjectURL(blob),link=document.createElement('a')
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);menu(false)
}
$('source').onclick=()=>save(new Blob([Uint8Array.from(atob(SOURCE),x=>x.charCodeAt(0))],{type:'application/zip'}),'Forest-Crossing-source.zip')
$('offline').onclick=()=>save(new Blob([offline],{type:'text/html'}),'Forest-Crossing.html')
// For interchange, replace the procedural projection with fixed UV charts.
// Keep interpolated normals and skin weights coincident on either side.
function projectBody(g){
 const attrs=g.attributes,source=g.index.array
 const rest=attrs.position,idx=new Uint32Array(source.length)
 let seen=new Int32Array(3*rest.count),vertices=[],uv=[]
 let a=V(),b=V(),c=V(),n=V()
 for(let j=0;j<source.length;j+=3){
  a.fromBufferAttribute(rest,source[j]);b.fromBufferAttribute(rest,source[j+1]);c.fromBufferAttribute(rest,source[j+2])
  n.crossVectors(b.sub(a),c.sub(a))
  let k=Math.abs(n.x)>Math.abs(n.y)?0:1
  if(Math.abs(n.z)>Math.abs(n.getComponent(k)))k=2
  for(let f=j;f<j+3;f++){
   let i=source[f],key=i*3+k
   if(!seen[key]){
    let x=rest.getX(i),y=rest.getY(i),z=rest.getZ(i)
    uv.push(k===0?z*1.23:x*1.11,k===1?z*1.23:y*1.44)
    seen[key]=vertices.push(i)
   }
   idx[f]=seen[key]-1
  }
 }
 for(let name of Object.keys(attrs)){
  if(name==='uv')continue
  const {array,itemSize:N}=attrs[name]
  let data=new array.constructor(N*vertices.length)
  vertices.forEach((id,i)=>{for(let j=0;j<N;j++)data[i*N+j]=array[id*N+j]})
  g.setAttribute(name,new T.BufferAttribute(data,N))
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(new T.BufferAttribute(idx,1))
}
async function exportGLB(i){
 note('Preparing animated model…')
 try{
  let copy=createAnimal(i===1,mat),anim=copy.clip()
  copy.pose(0,1,0)
  const fileScene=new T.Scene()
  fileScene.add(copy.group)
  for(let m of [...copy.group.children])if(m.isSkinnedMesh){
   fileScene.add(m)
   if(m.material.roughnessMap){
    m.material.metalnessMap=m.material.roughnessMap
    projectBody(m.geometry)
    m.geometry.computeTangents()
    const attr=m.geometry.attributes.tangent,v=V(),normal=V()
    for(let i=0;i<attr.count;i++){
     v.fromBufferAttribute(attr,i)
     if(!(v.lengthSq()>.01)){
      normal.fromBufferAttribute(m.geometry.attributes.normal,i)
      v.crossVectors(normal,Math.abs(normal.y)<.9?V(0,1,0):V(1,0,0)).normalize()
      if(!v.lengthSq())v.set(1,0,0)
     }
     v.normalize();attr.setXYZ(i,v.x,v.y,v.z)
    }
   }else m.geometry.deleteAttribute('uv')
  }
  const bytes=await new GLTFExporter().parseAsync(fileScene,{binary:true,animations:[anim],trs:true})
  save(new Blob([bytes],{type:'model/gltf-binary'}),copy.group.name+'.glb')
  fileScene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
  note('Model ready')
 }catch(e){console.error(e);note('Could not export the model. '+e.message)}
}
$('rexGLB').onclick=()=>exportGLB(0);$('rapGLB').onclick=()=>exportGLB(1)
window.onkeydown=e=>{
 if(e.repeat||e.target.tagName==='BUTTON'&&e.code==='Space')return
 if(e.code==='Space'){e.preventDefault();pause()}
 if(e.key==='Escape')menu(false)
 if(e.key==='Home')$('reset').click()
 if(e.key==='r')roar(true)
 if(e.key==='f')$('closeup').click()
 if('123'.includes(e.key))select(+e.key-1)
}
if(matchMedia('(pointer:coarse)').matches)document.querySelector('.hint').textContent='Drag to orbit  ·  Pinch to zoom  ·  Two fingers to pan'
controls.addEventListener('start',()=>document.querySelector('.hint').style.opacity=0)
setTimeout(()=>document.querySelector('.hint').style.opacity=0,7600)
window.addEventListener('resize',resize)
lighting();resize();select(0);requestAnimationFrame(loop)
