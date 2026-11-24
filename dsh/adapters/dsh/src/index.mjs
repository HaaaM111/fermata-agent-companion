/**
 * Fermata for DeepSeek Harness (DSH), passive Cordis observer.
 * No permissions, prompts, tool arguments, result text or transcript access is requested.
 * Conforms to the DSH event contracts for agent/status, session/event and
 * agent/assistant-stream. Callbacks are synchronous, fire-and-forget.
 */
import {sendLocalEvent} from './transport.mjs';
export const name='fermata-dsh-plugin';
const TYPES=new Set(['idle','thinking','tool','generation','creation']);
const WRITE_TOOL=/^(?:write|edit|multiedit|notebookedit|applypatch|write_file|edit_file|apply_patch|str_replace_editor|file_edit|patch)$/i;
const MAX_SESSIONS=128;
const HEARTBEAT_MS=20000;

function agentSession(agent){
  const id=agent?.session?.id??agent?.session?.header?.id??agent?.id;
  return id===undefined||id===null?'':String(id);
}
function sessionId(session){
  const id=session?.header?.id??session?.id;
  return id===undefined||id===null?'':String(id);
}
export function toolVisualState(name){
  const tail=String(name||'').split(/[.:/]/).pop();
  return WRITE_TOOL.test(tail)?'creation':'tool';
}

/** Pure native state machine. The transport is injectable for deterministic tests. */
export function createObserver({send=sendLocalEvent,heartbeatMs=HEARTBEAT_MS}={}){
  const sessions=new Map();
  const lastSent=new Map();
  const pending=new Map();
  let disposed=false;
  function relay(session,state,force=false){
    if(disposed||!session||!TYPES.has(state))return;
    if(!force && lastSent.get(session)===state)return;
    lastSent.set(session,state);
    // Per-session promise order ensures a delayed HTTP call cannot resurrect an old state.
    const prev=pending.get(session)||Promise.resolve();
    const task=prev.catch(()=>{}).then(()=>Promise.resolve(send({session,state}))).catch(()=>{});
    pending.set(session,task);
    void task.finally(()=>{if(pending.get(session)===task)pending.delete(session)});
  }
  function ensure(session){
    if(!sessions.has(session)){
      if(sessions.size>=MAX_SESSIONS){const first=sessions.keys().next().value;sessions.delete(first);relay(first,'idle')}
      sessions.set(session,{running:true,stream:'thinking',tools:new Map()});
    }
    return sessions.get(session);
  }
  function stateOf(data){
    if(data.tools.size){
      return [...data.tools.values()].includes('creation')?'creation':'tool';
    }
    return data.stream;
  }
  function status(payload){
    const session=agentSession(payload?.agent);if(!session)return;
    if(payload.status==='idle'){
      sessions.delete(session);relay(session,'idle');return;
    }
    if(payload.status==='running'){
      const data=ensure(session);data.running=true;data.stream='thinking';data.tools.clear();relay(session,'thinking');
    }
  }
  function event(sessionObject,record){
    const session=sessionId(sessionObject);if(!session||!record||typeof record.type!=='string')return;
    if(!['tool/call','tool/result','turn/end'].includes(record.type))return;
    const data=sessions.get(session);if(!data)return; // Never resurrect completed Agent sessions from replay.
    if(record.type==='tool/call'){
      // Tool arguments intentionally never inspected.
      const callId=String(record.data?.callId??'');
      if(!callId)return;
      data.tools.set(callId,toolVisualState(record.data?.name));
      relay(session,stateOf(data));return;
    }
    if(record.type==='tool/result'){
      const callId=record.data?.message?.toolCallId??record.data?.message?.tool_call_id??record.data?.callId;
      if(callId!==undefined && callId!==null)data.tools.delete(String(callId));
      // Older/other tool result shape: don't leave the visual in Tool Calling forever.
      else if(data.tools.size===1)data.tools.clear();
      if(data.tools.size===0)data.stream='thinking';
      relay(session,stateOf(data));return;
    }
    // turn/end is durable, but it is not necessarily a whole-agent idle event.
    // The authoritative terminal state is agent/status: idle.
  }
  function stream(payload){
    const session=agentSession(payload?.agent);if(!session)return;
    const data=sessions.get(session);if(!data)return;
    const frame=payload?.frame;
    if(frame?.type!=='chunk')return;
    const type=frame.chunk?.type;
    if(type==='reasoning-delta')data.stream='thinking';
    else if(type==='text-delta')data.stream='generation';
    else return;
    // Never read the sensitive frame.chunk.text string.
    relay(session,stateOf(data));
  }
  const timer=heartbeatMs>0?setInterval(()=>{
    for(const [session,data] of sessions)relay(session,stateOf(data),true);
  },heartbeatMs):null;
  timer?.unref?.();
  function close(){
    if(disposed)return;
    if(timer)clearInterval(timer);
    const entries=[...sessions.keys()];
    sessions.clear();
    for(const session of entries){
      const prev=pending.get(session)||Promise.resolve();
      void prev.catch(()=>{}).then(()=>send({session,state:'idle'})).catch(()=>{});
    }
    lastSent.clear();disposed=true;
  }
  return {status,event,stream,close,inspect:()=>[...sessions].map(([s,x])=>({session:s,state:stateOf(x),toolCount:x.tools.size}))};
}
export function apply(ctx){
  const observer=createObserver();
  ctx.on('agent/status',payload=>observer.status(payload));
  ctx.on('session/event',(session,event)=>observer.event(session,event));
  ctx.on('agent/assistant-stream',payload=>observer.stream(payload));
  ctx.effect(()=>()=>observer.close(),'fermata-dsh: local transport cleanup');
}
