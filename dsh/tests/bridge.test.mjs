import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,statSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
const root=resolve(import.meta.dirname,'..');
const runtime=mkdtempSync(join(tmpdir(),'fermata-test-'));
const env={...process.env,FERMATA_RUNTIME_DIR:runtime,FERMATA_PORT:'0',FERMATA_IDLE_TIMEOUT:'1600'};
let server,connection;
async function ready(){for(let i=0;i<90;i++){
 if(existsSync(join(runtime,'connection.json'))){try{const c=JSON.parse(readFileSync(join(runtime,'connection.json'),'utf8'));const r=await fetch(`http://127.0.0.1:${c.port}/api/health`);if(r.ok)return c}catch{}}
 await sleep(70)}throw Error('Local event bridge failed to start')}
async function getState(){const r=await fetch(`http://127.0.0.1:${connection.port}/api/state`);return r.json()}
async function hook(payload){
 const child=spawn(process.execPath,['src/hook.mjs'],{cwd:root,env,stdio:['pipe','pipe','pipe']});
 let out='',err='';child.stdout.on('data',x=>out+=x);child.stderr.on('data',x=>err+=x);
 child.stdin.end(JSON.stringify(payload));const code=await new Promise(done=>child.on('close',done));
 assert.equal(code,0);assert.equal(out,'');assert.equal(err,'');
 await sleep(25);
}
async function post(body,token=connection.token,headers={}){
 return fetch(`http://127.0.0.1:${connection.port}/api/event`,{method:'POST',headers:{'Content-Type':'application/json','X-Fermata-Token':token,...headers},body:JSON.stringify(body)})
}
test('Qoder Hooks: authentication, sessions, safety, Idle, timeout',async()=>{
 server=spawn(process.execPath,['src/server.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
 try{
  connection=await ready();const base=`http://127.0.0.1:${connection.port}`;
  assert.ok(statSync(join(runtime,'connection.json')).mode&0o077 ? false : true,'connection file should be owner-only');
  assert.equal((await post({state:'tool'},'bogus')).status,401);
  assert.equal((await post({state:'tool'},connection.token,{'Origin':'https://evil.test'})).status,403);
  assert.equal(await new Promise((done,fail)=>http.get({hostname:'127.0.0.1',port:connection.port,path:'/api/state',headers:{host:'evil.test'}},r=>{r.resume();done(r.statusCode)}).on('error',fail)),403);
  assert.equal((await post({state:'INVALID'})).status,400);
  const streamResponse=await fetch(`${base}/api/events`);
  assert.equal(streamResponse.status,200);
  const streamReader=streamResponse.body.getReader();
  const firstStream=await streamReader.read();
  assert.match(new TextDecoder().decode(firstStream.value),/\"state\":\"idle\"/);
  assert.equal((await post({state:'tool',session:'private-user-id'})).status,400);

  await hook({hook_event_name:'SessionStart',session_id:'A'});assert.equal((await getState()).state,'idle','start alone must not imply thinking');
  await hook({hook_event_name:'UserPromptSubmit',session_id:'A',prompt:'SECRET PROMPT'});assert.equal((await getState()).state,'thinking');
  const streamUpdate=await streamReader.read();assert.match(new TextDecoder().decode(streamUpdate.value),/\"state\":\"thinking\"/);
  await streamReader.cancel();
  await hook({hook_event_name:'PreToolUse',session_id:'A',tool_name:'Read',tool_input:{path:'/super/secret'}});assert.equal((await getState()).state,'tool');
  await hook({hook_event_name:'PreToolUse',session_id:'A',tool_name:'Edit',tool_input:{content:'PRIVATE CONTENT'}});assert.equal((await getState()).state,'creation');
  await hook({hook_event_name:'PostToolUse',session_id:'A',tool_response:'PRIVATE MODEL OUTPUT'});assert.equal((await getState()).state,'thinking');
  await hook({hook_event_name:'PreToolUse',session_id:'B',tool_name:'Bash'});assert.equal((await getState()).state,'tool');
  await hook({hook_event_name:'Stop',session_id:'B'});assert.equal((await getState()).state,'thinking','ending B must not idle A');
  await hook({hook_event_name:'Stop',session_id:'A'});assert.equal((await getState()).state,'idle');

  const response=JSON.stringify(await getState());assert.ok(!/SECRET|PRIVATE|super\/secret/.test(response));
  assert.equal((await post({state:'generation',kind:'manual'})).status,200);assert.equal((await getState()).state,'generation');
  assert.equal((await post({state:'idle',kind:'manual'})).status,200);assert.equal((await getState()).state,'idle');
  assert.equal((await fetch(`${base}/companion.html`)).status,200);
  assert.equal((await fetch(`${base}/src/hook.mjs`)).status,403);
  assert.equal((await fetch(`${base}/../.runtime/connection.json`)).status,403);
  // When a Qoder process crashes without Stop, Fermata should become quiet.
  await hook({hook_event_name:'UserPromptSubmit',session_id:'crashed-agent'});
  assert.equal((await getState()).state,'thinking');
  await sleep(2150);assert.equal((await getState()).state,'idle');
 }finally{
  server.kill('SIGTERM');await Promise.race([new Promise(r=>server.on('close',r)),sleep(3000)]);
  rmSync(runtime,{recursive:true,force:true});
 }
});
