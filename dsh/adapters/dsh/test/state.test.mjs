import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createObserver,toolVisualState,apply} from '../src/index.mjs';
import {encodeEvent} from '../src/transport.mjs';
const agent=id=>({session:{id}});
const session=id=>({header:{id}});
const tick=()=>new Promise(r=>setImmediate(r));

test('Native DSH events map to four gestures and true idle',async()=>{
 const output=[];
 const obs=createObserver({heartbeatMs:0,send:async e=>{output.push(e);return true}});
 const a=agent('session-alpha');
 obs.status({agent:a,status:'running'});await tick();
 assert.equal(output.at(-1).state,'thinking');
 obs.stream({agent:a,frame:{type:'chunk',chunk:{type:'reasoning-delta',text:'PRIVATE REASONING'}}});await tick();
 assert.equal(output.at(-1).state,'thinking');
 obs.stream({agent:a,frame:{type:'chunk',chunk:{type:'text-delta',text:'PRIVATE GENERATED ANSWER'}}});await tick();
 assert.equal(output.at(-1).state,'generation');
 obs.event(session('session-alpha'),{type:'tool/call',data:{callId:'1',name:'tool/bash',arguments:'SECRET BASH'}});await tick();
 assert.equal(output.at(-1).state,'tool');
 obs.stream({agent:a,frame:{type:'chunk',chunk:{type:'text-delta',text:'SHOULD NOT OVERRIDE TOOL'}}});await tick();
 assert.equal(output.at(-1).state,'tool');
 obs.event(session('session-alpha'),{type:'tool/result',data:{message:{toolCallId:'1',content:'SECRET OUTPUT'}}});await tick();
 assert.equal(output.at(-1).state,'thinking');
 obs.event(session('session-alpha'),{type:'tool/call',data:{callId:'2',name:'file/edit',arguments:'SECRET PATCH'}});await tick();
 assert.equal(output.at(-1).state,'creation');
 obs.event(session('session-alpha'),{type:'tool/result',data:{message:{toolCallId:'2'}}});await tick();
 assert.equal(output.at(-1).state,'thinking');
 obs.status({agent:a,status:'idle'});await tick();
 assert.equal(output.at(-1).state,'idle');
 const leak=JSON.stringify(output);
 assert.doesNotMatch(leak,/PRIVATE|SECRET|SHOULD NOT/);
 obs.close();
});

test('Multicall precedence, multi-session independence, and out-of-order protection',async()=>{
 const output=[];const obs=createObserver({heartbeatMs:0,send:async e=>output.push(e)});
 obs.status({agent:agent('A'),status:'running'});
 obs.status({agent:agent('B'),status:'running'});
 obs.event(session('A'),{type:'tool/call',data:{callId:'1',name:'Read'}});
 obs.event(session('A'),{type:'tool/call',data:{callId:'2',name:'Edit'}});
 assert.equal(obs.inspect().find(s=>s.session==='A').state,'creation');
 obs.event(session('A'),{type:'tool/result',data:{message:{toolCallId:'2'}}});
 assert.equal(obs.inspect().find(s=>s.session==='A').state,'tool');
 obs.event(session('A'),{type:'tool/result',data:{message:{toolCallId:'1'}}});
 assert.equal(obs.inspect().find(s=>s.session==='A').state,'thinking');
 obs.status({agent:agent('A'),status:'idle'});
 assert.equal(obs.inspect().length,1);
 obs.event(session('A'),{type:'tool/call',data:{callId:'stale',name:'Edit'}});
 assert.equal(obs.inspect().length,1,'stale session replay must not wake companion');
 obs.status({agent:agent('B'),status:'idle'});await tick();
 assert.equal(output.filter(e=>e.session==='A').at(-1).state,'idle');
 assert.equal(output.filter(e=>e.session==='B').at(-1).state,'idle');
 obs.close();
});

test('Cordis apply registers events and effect cleanup; no permission or tool interception',async()=>{
 const events=new Map();let disposer;
 const ctx={on(k,fn){events.set(k,fn)},effect(fn){disposer=fn()}};
 apply(ctx);
 assert.deepEqual([...events.keys()].sort(),['agent/assistant-stream','agent/status','session/event']);
 assert.equal(typeof disposer,'function');disposer();
});

test('Write tools recognized without parsing arguments; salted anonymous sessions',()=>{
 assert.equal(toolVisualState('file/edit'),'creation');
 assert.equal(toolVisualState('apply_patch'),'creation');
 assert.equal(toolVisualState('tool/bash'),'tool');
 const token='a'.repeat(64);
 const event=encodeEvent({state:'tool',session:'secret-session-id'},token);
 assert.match(event.session,/^[a-f0-9]{24}$/);
 assert.notEqual(event.session,'secret-session-id');
 assert.deepEqual(Object.keys(event).sort(),['kind','session','state']);
 assert.equal(event.kind,'dsh');
});
