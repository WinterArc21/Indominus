const fs=require('fs'),{chromium}=require('playwright')
;(async()=>{
 const out='.cache/views/'
 fs.mkdirSync(out,{recursive:true})
 const source=fs.readFileSync('main.js','utf8').replaceAll('location.search',JSON.stringify(process.env.FULL?'?full':'?lite')).replace('lighting();resize();select(0);requestAnimationFrame(loop)',`
 lighting();resize();select(0)
 window.view=(i,cam,open,phase,time)=>{
   studio=cam.startsWith('s')
   lighting(); select(i); let a=animals[i]
   world.update(time,0,phase,0);weather(phase,studio)
   let contacts=a.pose(time,1,open,phase)
   world.clear();world.contact(0,.1,0,9*a.size,2.91*a.size,.73)
   contacts.forEach((v,k)=>world.contact(k+1,v.x*a.size,v.z*a.size,1.47*a.size,.93*a.size,.94-v.height))
   let head=centerHead(a).divideScalar(a.size)
   const views={front:[[3.72,.2,.03]],oblique:[[2.71,.46,2.59]],lateral:[[.22,.31,3.45]],over:[[2.23,2.56,2.43]],side:[[0,2.6,15.5],[-1,2.22,0]],sf:[[11,3.4,0],[0,2.27,0]],sr:[[-13,3.4,3],[0,2.32,0]],sdiag:[[8,4.3,10],[.94,2.52,0]],face:[[4.13,.41,2.93]],profile:[[.97,.28,3.48]],eye:[[.38,.087,1.23]],teeth:[[4,.32,.61]],walk:[[5,3,13],[.02,2.4,0]]}
   const [cp,aim]=views[cam],target=aim?V(...aim):cam==='eye'?a.head.localToWorld(V(.54,.56,.51)).divideScalar(a.size):head
   camera.position.copy(V(...cp).add(aim?V():target).multiplyScalar(a.size))
   camera.lookAt(target.multiplyScalar(a.size));camera.updateMatrixWorld()
   photograph(scene,target,studio);$('loading').hidden=true
   return canvas.toDataURL('image/jpeg',.952)
 }
 `)
 let {outputFiles}=require(process.cwd()+'/node_modules/esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,target:'es2020',write:false,minify:true,loader:{'.webp':'dataurl','.bin':'binary','.mp3':'dataurl','.jpg':'dataurl'},define:{SOURCE:'""'}})
 let b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']})
 try{
 let p=await b.newPage({viewport:{width:1040,height:622}})
 p.on('pageerror',e=>{console.error(e.message);process.exitCode=1});p.on('console',m=>{if(m.type()==='error'){console.error(m.text());process.exitCode=1}})
 await p.setContent(fs.readFileSync('index.html','utf8').replace('/*APP*/',()=>outputFiles[0].text))
 await p.waitForTimeout(330)
 for(let arg of process.argv.slice(2)){
 let [sp,c,o=0,f=.18,t=.38]=arg.split('-')
 let jpeg=await p.evaluate(a=>window.view(...a),[+sp,c,+o,+f,+t])
 fs.writeFileSync(out+arg+'.jpg',Buffer.from(jpeg.split(',')[1],'base64')); console.log(arg)
 }
 }finally{await b.close()}
})().catch(e=>{console.log(e.message.slice(0,500));process.exitCode=1})
