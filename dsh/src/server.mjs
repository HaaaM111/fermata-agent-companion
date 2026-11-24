/** Loopback-only, privacy-minimized Fermata event bridge. */
import http from 'node:http';
import {createReadStream,existsSync,statSync,writeFileSync,unlinkSync} from 'node:fs';
import {dirname,extname,resolve,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {runtimeFile,ensureRuntime} from './runtime.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const publicDir=resolve(root,'public');
const requestedPort=Number(process.env.FERMATA_PORT??4173);
if(!Number.isInteger(requestedPort)||requestedPort<0||requestedPort>65535)throw Error('Invalid FERMATA_PORT');
const idleAfter=Math.max(500,Number(process.env.FERMATA_IDLE_TIMEOUT||120000));
const token=randomBytes(32).toString('hex');
const states=new Set(['idle','thinking','tool','generation','creation']);
const subscribers=new Set();
const sessions=new Map();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};
let current={state:'idle',source:'initial',since:Date.now(),seq:0};
let boundPort=requestedPort;
function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body))}
function allowedHost(req){return [`127.0.0.1:${boundPort}`,`localhost:${boundPort}`].includes(req.headers.host)}
function authorized(header){
 if(typeof header!=='string'||header.length!==token.length)return false;
 return timingSafeEqual(Buffer.from(header),Buffer.from(token));
}
function publish(next,source){
 if(current.state===next && current.source===source)return;
 current={state:next,source,since:Date.now(),seq:current.seq+1};
 for(const sub of [...subscribers]){
  if(sub.destroyed){subscribers.delete(sub);continue;}
  try{sub.write(`data: ${JSON.stringify(current)}\n\n`)}catch{subscribers.delete(sub)}
 }
}
function recalculate(source){
 let latest=null;
 for(const data of sessions.values())if(!latest||data.time>latest.time)latest=data;
 publish(latest?.state||'idle',latest?.source||source);
}
function update(input){
 const state=input.state;
 const source=input.kind==='manual'?'manual':input.kind==='dsh'?'dsh-event':'qoder-hook';
 const session=/^[a-f0-9]{24}$/.test(input.session||'')?input.session:source==='manual'?'manual':'default';
 if(state==='idle')sessions.delete(session);
 else sessions.set(session,{state,source,time:Date.now()});
 // Bound memory if an Agent is killed without a Stop event.
 if(sessions.size>64){const first=sessions.keys().next().value;sessions.delete(first)}
 recalculate(source);
}
const timer=setInterval(()=>{
 const now=Date.now();
 let changed=false;
 for(const [key,item] of sessions)if(now-item.time>idleAfter){sessions.delete(key);changed=true}
 if(changed)recalculate('timeout');
},Math.min(1000,Math.max(150,idleAfter/3)));
timer.unref();
const server=http.createServer(async(req,res)=>{
 try{
  if(!allowedHost(req))return json(res,403,{error:'host forbidden'});
  const origin=req.headers.origin;
  if(origin && ![`http://127.0.0.1:${boundPort}`,`http://localhost:${boundPort}`].includes(origin))return json(res,403,{error:'origin forbidden'});
  if(req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'cross-site forbidden'});
  const url=new URL(req.url||'/',`http://127.0.0.1:${boundPort}`);const pathname=url.pathname;
  if(pathname==='/api/health'&&req.method==='GET')return json(res,200,{ok:true,live:true,local:true,state:current.state});
  if(pathname==='/api/state'&&req.method==='GET')return json(res,200,current);
  if(pathname==='/api/events'&&req.method==='GET'){
   res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no','X-Content-Type-Options':'nosniff'});
   subscribers.add(res);res.write(`data: ${JSON.stringify(current)}\n\n`);
   const heartbeat=setInterval(()=>{if(!res.destroyed)res.write(': keepalive\n\n')},12000);
   req.on('close',()=>{clearInterval(heartbeat);subscribers.delete(res)});return;
  }
  if(pathname==='/api/event'&&req.method==='POST'){
   if(!authorized(req.headers['x-fermata-token']))return json(res,401,{error:'unauthorized'});
   if(!String(req.headers['content-type']||'').startsWith('application/json'))return json(res,415,{error:'JSON required'});
   let data='',size=0;
   for await(const piece of req){size+=piece.length;if(size>2048)return json(res,413,{error:'payload too large'});data+=piece.toString('utf8')}
   let body;try{body=JSON.parse(data)}catch{return json(res,400,{error:'invalid JSON'})}
   if(!body||typeof body!=='object'||!states.has(body.state))return json(res,400,{error:'unknown state'});
   if(body.session!==undefined&&!/^[a-f0-9]{24}$/.test(body.session))return json(res,400,{error:'invalid session key'});
   update(body);return json(res,200,{ok:true,seq:current.seq});
  }
  if(!['GET','HEAD'].includes(req.method))return json(res,405,{error:'not allowed'});
  let rel;
  try{rel=decodeURIComponent(pathname==='/'?'/companion.html':pathname).replace(/^\/+/, '')}catch{return json(res,400,{error:'invalid path'})}
  if(rel.includes('..')||rel.startsWith('.')||rel.startsWith('src/')||rel.includes('\\'))return json(res,403,{error:'forbidden'});
  const full=resolve(publicDir,rel);
  if(!full.startsWith(publicDir+sep))return json(res,403,{error:'forbidden'});
  if(!existsSync(full)||!statSync(full).isFile())return json(res,404,{error:'not found'});
  res.writeHead(200,{'Content-Type':mime[extname(full)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'"});
  if(req.method==='HEAD')return res.end();createReadStream(full).pipe(res);
 }catch(err){if(!res.headersSent)json(res,500,{error:'internal server error'});else res.destroy()}
});
server.on('error',error=>{console.error('Could not start Fermata bridge:',error.message);process.exitCode=1});
server.listen(requestedPort,'127.0.0.1',()=>{
 boundPort=server.address().port;ensureRuntime();
 writeFileSync(runtimeFile(),JSON.stringify({port:boundPort,token},null,2),{mode:0o600});
 console.log(`Fermata companion: http://127.0.0.1:${boundPort}/companion.html`);
 console.log('Local-only bridge; close with Ctrl+C.');
});
function shutdown(){try{unlinkSync(runtimeFile())}catch{}for(const res of subscribers)res.end();server.close(()=>process.exit(0))}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
