import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat, realpath } from 'node:fs/promises';
import { resolve, extname, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApi } from './api.mjs';

const root = await realpath(fileURLToPath(new URL('../dist/',import.meta.url))).catch(()=>{throw new Error('Сначала выполните npm run build.');});
const databasePath=process.env.ELDHOLM_DATABASE_PATH ? resolve(process.env.ELDHOLM_DATABASE_PATH) : fileURLToPath(new URL('../.data/eldholm.sqlite',import.meta.url));
const dbRelative=relative(root,databasePath);
if(!isAbsolute(dbRelative) && dbRelative!=='..' && !dbRelative.startsWith('..'+sep)) throw new Error('Database must be outside the public dist directory.');
const api=createApi({databasePath,origin:process.env.ELDHOLM_ORIGIN});
const port=Number(process.env.PORT||5173);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Invalid PORT');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ico':'image/x-icon','.woff2':'font/woff2'};
const inside=path=>{const rel=relative(root,path);return rel && !isAbsolute(rel) && rel!=='..' && !rel.startsWith('..'+sep)};
const server=createServer(async(req,res)=>{
  let path;
  try {path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400).end();return}
  if(path==='/api'||path.startsWith('/api/')){await api.handle(req,res);return}
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
  if(path==='/')path='/index.html';
  if(path.includes('\\')||path.split('/').some(s=>s.startsWith('.'))){res.writeHead(404).end();return}
  try {
    const candidate=resolve(root,'.'+path);
    if(!inside(candidate)){res.writeHead(404).end();return}
    const actual=await realpath(candidate);
    if(!inside(actual)){res.writeHead(404).end();return}
    const info=await stat(actual);
    if(!info.isFile()){res.writeHead(404).end();return}
    res.writeHead(200,{'Content-Type':types[extname(actual)]||'application/octet-stream',
      'Content-Length':info.size,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'X-Frame-Options':'DENY','Cache-Control':path.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache'});
    if(req.method==='HEAD'){res.end();return}
    const stream=createReadStream(actual);
    stream.on('error',()=>res.destroy());stream.pipe(res);
  }catch{if(!res.headersSent)res.writeHead(404).end();else res.destroy()}
});
server.listen(port,'127.0.0.1',()=>console.log('Eldholm: http://127.0.0.1:'+port+'/'));
server.once('close',()=>api.close());
