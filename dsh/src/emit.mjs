/** Explicit manual status: for demos and for future streaming-aware adapters. */
import {readConnection} from './runtime.mjs';
const state=process.argv[2]||'idle';
if(!['idle','thinking','tool','generation','creation'].includes(state)){console.error('State: idle|thinking|tool|generation|creation');process.exit(2)}
try{
 const {port,token}=readConnection();
 const r=await fetch(`http://127.0.0.1:${port}/api/event`,{method:'POST',headers:{'Content-Type':'application/json','X-Fermata-Token':token},body:JSON.stringify({state,kind:'manual'}),signal:AbortSignal.timeout(1000)});
 if(!r.ok)throw Error(`Bridge returned ${r.status}`);
 console.log('Displayed',state);
}catch(err){console.error('Fermata is not running. Start with npm start.');process.exitCode=1}
