/** DSH native adapter transport. No user text, prompts or tool arguments leave DSH. */
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

export function connectionPath(){
  return join(resolve(process.env.FERMATA_RUNTIME_DIR || join(homedir(),'.fermata-agent')),'connection.json');
}
export function readConnection(){
  const connection=JSON.parse(readFileSync(connectionPath(),'utf8'));
  if(!Number.isInteger(connection.port)||connection.port<=0||connection.port>65535||!/^[a-f0-9]{64}$/.test(connection.token))throw Error('Fermata local bridge is not running');
  return connection;
}
/** A short-lived per-bridge HMAC prevents disclosure of original DSH session IDs. */
export function encodeEvent({state,session},token){
  if(!['idle','thinking','tool','generation','creation'].includes(state))throw Error('Invalid visual state');
  if(typeof session!=='string'||session.length===0)throw Error('Session ID required');
  return {state,session:createHmac('sha256',token).update(session).digest('hex').slice(0,24),kind:'dsh'};
}
export async function sendLocalEvent(event){
  try{
    const {port,token}=readConnection();
    const body=JSON.stringify(encodeEvent(event,token));
    const response=await fetch(`http://127.0.0.1:${port}/api/event`,{
      method:'POST',headers:{'Content-Type':'application/json','X-Fermata-Token':token},
      body,signal:AbortSignal.timeout(750)
    });
    return response.ok;
  }catch{return false} // An unavailable visual companion must NEVER block the Agent.
}
