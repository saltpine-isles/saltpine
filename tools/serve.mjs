// The game on http://localhost:8000, for trying changes: files are read anew each time.
//   node tools/serve.mjs [port] [<saltpine-art>]      without the art: the engine alone, with its two plain boards
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'../site'),[port,art]=[+process.argv[2]||8000,process.argv[3]&&path.resolve(process.argv[3],'art')]
if(art&&!fs.existsSync(art+'/js/page.mjs'))throw Error('No art part in '+process.argv[3])
const kinds={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.json':'application/json','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'}
http.createServer((req,res)=>{
 let p;try{p=path.posix.normalize(decodeURIComponent(new URL(req.url,'http://x').pathname))}catch{p='/..'}
 if(p.endsWith('/'))p+='index.html'
 const inArt=art&&p.startsWith('/art/'),home=inArt?art:root,f=path.join(home,inArt?p.slice(5):p)
 if(art&&!path.extname(p)&&fs.existsSync(path.join(art,path.basename(p)+'.html'))){res.writeHead(302,{Location:'/art/'+path.basename(p)+'.html'});return res.end()}
 if(!f.startsWith(home+path.sep)||!kinds[path.extname(f)]||!fs.existsSync(f)){res.writeHead(404);return res.end('Missing')}
 res.writeHead(200,{'Content-Type':kinds[path.extname(f)],'Cache-Control':'no-store'})
 if(art&&p=='/js/config.mjs')return res.end(fs.readFileSync(f,'utf8').replace(/^export const art=.*$/m,"export const art='art/js/'"))
 fs.createReadStream(f).pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('http://localhost:'+port))
