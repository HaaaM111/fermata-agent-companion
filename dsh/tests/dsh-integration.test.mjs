import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import {createObserver} from '../adapters/dsh/src/index.mjs';
import {sendLocalEvent} from '../adapters/dsh/src/transport.mjs';
const dir=mkdtempSync(join(tmpdir(),'fermata-dsh-live-'));
const env={...process.env,FERMATA_RUNTIME_DIR:dir,FERMATA_PORT:'0',FERMATA_IDLE_TIMEOUT:'5000'};
function createAgent(id){return {session:{id}}}
function createSession(id){return {header:{id}}}
async function waitReady(){for(let i=0;i<100;i++){
 if(existsSync(join(dir,'connection.json'))){try{const c=JSON.parse(readFileSync(join(dir,'connection.json'),'utf8'));if((await fetch(`http://127.0.0.1:${c.port}/api/health`)).ok)return c}catch{}}
 await delay(40);
}throw Error('bridge unavailable')}
async function waitState(port,state){for(let i=0;i<60;i++){const s=await (await fetch(`http://127.0.0.1:${port}/api/state`)).json();if(s.state===state)return s;await delay(25)}throw Error('missing state '+state)}
test('DSH event stream -> real loopback HTTP bridge -> companion state',async()=>{
 const prev=process.env.FERMATA_RUNTIME_DIR;
 process.env.FERMATA_RUNTIME_DIR=dir;
 const child=spawn(process.execPath,['src/server.mjs'],{cwd:new URL('..',import.meta.url).pathname,env,stdio:'ignore'});
 try{
  const {port}=await waitReady();
  const obs=createObserver({send:sendLocalEvent,heartbeatMs:0});
  const a=createAgent('S');const s=createSession('S');
  obs.status({agent:a,status:'running'});await waitState(port,'thinking');
  obs.event(s,{type:'tool/call',data:{callId:'44',name:'file/write_file',arguments:'TOP SECRET SOURCE'}});await waitState(port,'creation');
  obs.event(s,{type:'tool/result',data:{message:{toolCallId:'44',content:'CONFIDENTIAL'}}});await waitState(port,'thinking');
  obs.stream({agent:a,frame:{type:'chunk',chunk:{type:'text-delta',text:'PRIVATE ANSWER'}}});await waitState(port,'generation');
  obs.status({agent:a,status:'idle'});await waitState(port,'idle');
  const state=JSON.stringify(await (await fetch(`http://127.0.0.1:${port}/api/state`)).json());
  assert.doesNotMatch(state,/PRIVATE|SECRET|CONFIDENTIAL/);
  const response=await fetch(`http://127.0.0.1:${port}/companion.html`);assert.equal(response.status,200);
  obs.close();
 }finally{child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),delay(2000)]);rmSync(dir,{recursive:true,force:true});if(prev===undefined)delete process.env.FERMATA_RUNTIME_DIR;else process.env.FERMATA_RUNTIME_DIR=prev}
});
