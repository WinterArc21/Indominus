const fs=require('fs'),esbuild=require('esbuild'),zip=require('fflate')
const read=f=>fs.readFileSync(f)
let files=Object.fromEntries(['rex.bin','rap.bin','sculpt.py','connective.js','surface.js','lens.js','animal.js','geometry.js','habitat.js','main.js','build.cjs','index.html','forest.jpg','plants.webp','package.json','package-lock.json','vercel.json','.vercelignore','README.txt','audio.py','step0.mp3','step1.mp3','call0.mp3','call1.mp3','rain.mp3'].map(f=>[f,read(f)]))
for(let lib of ['three','fflate'])files[lib+'-license.txt']=read('node_modules/'+lib+'/LICENSE')
const source=Buffer.from(zip.zipSync(files,{level:6,mtime:new Date(2026,0,1)}))
let js=esbuild.buildSync({entryPoints:['main.js'],bundle:true,target:'es2020',write:false,minify:true,loader:{'.webp':'dataurl','.bin':'binary','.mp3':'dataurl','.jpg':'dataurl'},define:{SOURCE:JSON.stringify(source.toString('base64'))}}).outputFiles[0].text
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/Forest-Crossing.html',read('index.html').toString().replace('/*APP*/',()=>js))
fs.writeFileSync('dist/Forest-Crossing-source.zip',source)
