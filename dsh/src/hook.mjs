/** Passive Qoder Hook. NEVER emits prompt text, tool args or transcript content. */
import {createHmac} from 'node:crypto';
import {readConnection} from './runtime.mjs';

// Idle on Stop, but not SessionStart: merely opening Qoder is not active work.
const mapping={UserPromptSubmit:'thinking',SessionEnd:'idle',Stop:'idle',StopFailure:'idle',PostToolUse:'thinking',PostToolUseFailure:'thinking',SubagentStart:'thinking',SubagentStop:'thinking'};
const writing=/^(?:Write|Edit|MultiEdit|NotebookEdit|ApplyPatch|write_file|edit_file|apply_patch)$/i;
let input='';let bytes=0;
try{for await(const chunk of process.stdin){bytes+=chunk.length;if(bytes>512*1024)break;input+=chunk.toString('utf8')}}catch{}
try{
 const event=JSON.parse(input);
 const kind=String(event.hook_event_name||event.event_name||'');
 let state=mapping[kind];
 if(kind==='PreToolUse')state=writing.test(String(event.tool_name||'').split(/[.:/]/).pop())?'creation':'tool';
 if(!state)process.exit(0);
 const {port,token}=readConnection();
 // Session identifiers never leave this process in raw form. The HMAC is
 // unlinkable across bridge restarts because the bridge token is rotated.
 const sessionId=String(event.session_id||'default');
 const session=createHmac('sha256',token).update(sessionId).digest('hex').slice(0,24);
 await fetch(`http://127.0.0.1:${port}/api/event`,{method:'POST',headers:{'Content-Type':'application/json','X-Fermata-Token':token},body:JSON.stringify({state,session}),signal:AbortSignal.timeout(650)});
}catch{} // Do not block the Agent or log sensitive fields, even on failure.
