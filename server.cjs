const fs=require('fs'),http=require('http');
process.chdir(__dirname)
http.createServer((req,res)=>{
 const url=req.url.split('?')[0]
 if(url!=='/'||!['HEAD','GET'].includes(req.method))return res.writeHead(404).end()
 const file='dist/Forest-Crossing.html',type='text/html; charset=utf-8'
 if(!fs.existsSync(file))return res.writeHead(503).end()
 const n=fs.statSync(file).size
 const headers={'Content-Type':type,'Cache-Control':'private, max-age=600','Accept-Ranges':'bytes'}
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 let start=0,end=n-1
 if(range){
  start=Number(range[1]);end=range[2]?Math.min(n-1,Number(range[2])):n-1
  if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+n}).end()
  headers['Content-Range']='bytes '+start+'-'+end+'/'+n
 }
 headers['Content-Length']=end-start+1
 res.writeHead(range?206:200,headers)
 if(req.method=='HEAD')return res.end()
 const stream=fs.createReadStream(file,{start,end})
 stream.on('error',()=>res.destroy())
 res.on('close',()=>stream.destroy())
 stream.pipe(res)
}).listen(Number(process.env.PORT || 3000),'127.0.0.1')
