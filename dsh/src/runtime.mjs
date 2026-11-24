import os from 'node:os';
import path from 'node:path';
import {mkdirSync,readFileSync,chmodSync} from 'node:fs';

// Runtime state is deliberately outside the plugin directory, which may be
// reinstalled into a versioned cache or be read-only.
export function runtimeDir(){
  const custom=process.env.FERMATA_RUNTIME_DIR;
  return path.resolve(custom || path.join(os.homedir(),'.fermata-agent'));
}
export function runtimeFile(){return path.join(runtimeDir(),'connection.json')}
export function ensureRuntime(){mkdirSync(runtimeDir(),{recursive:true,mode:0o700});chmodSync(runtimeDir(),0o700)}
export function readConnection(){
  const value=JSON.parse(readFileSync(runtimeFile(),'utf8'));
  if(!Number.isInteger(value.port)||value.port<1||value.port>65535||!/^[a-f0-9]{64}$/.test(value.token))throw Error('No valid live Fermata bridge');
  return value;
}
