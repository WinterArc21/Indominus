const fs=require('fs'),http=require('http');
process.chdir(__dirname)
const movie='film/Forest-Crossing.mp4'
const files=new Map([['/',['dist/Forest-Crossing.html','text/html; charset=utf-8']],['/film',['film/film-player.html','text/html; charset=utf-8']],['/film.mp4',[movie,'video/mp4']],['/poster.jpg',['film/poster.jpg','image/jpeg']],['/download',[movie,'video/mp4']]])
http.createServer((req,res)=>{
 const url=req.url.split('?')[0]
 const entry=files.get(url)
 if(!entry||!['HEAD','GET'].includes(req.method))return res.writeHead(404).end()
 const [file,type]=entry
 if(!fs.existsSync(file))return res.writeHead(503).end()
 const n=fs.statSync(file).size
 const headers={'Content-Type':type,'Cache-Control':'private, max-age=600','Accept-Ranges':'bytes'}
 if(url=='/download')headers['Content-Disposition']='attachment; filename="Forest-Crossing.mp4"'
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
