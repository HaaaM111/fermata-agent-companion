/** Opt-in project-local Hook installer; preserves preexisting Qoder hooks. */
import {existsSync,readFileSync,writeFileSync,mkdirSync,chmodSync,copyFileSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const args=process.argv.slice(2);
const pos=args.indexOf('--project');
if(pos>=0&&!args[pos+1]){console.error('Expected path after --project');process.exit(2)}
const project=resolve(pos>=0?args[pos+1]:process.cwd());
const target=join(project,'.qoder','settings.local.json');
const script=resolve(dirname(fileURLToPath(import.meta.url)),'hook.mjs');
const quote=s=>'"'+s.replace(/\\/g,'/').replace(/"/g,'\\"')+'"';
const command=`${quote(process.execPath)} ${quote(script)}`;
const events=['UserPromptSubmit','SessionEnd','PreToolUse','PostToolUse','PostToolUseFailure','Stop','StopFailure','SubagentStart','SubagentStop'];
const hookItem={type:'command',name:'Fermata ambient status',command,timeout:3,async:true};
const snippet={hooks:Object.fromEntries(events.map(e=>[e,[{hooks:[hookItem]}]]))};
if(!args.includes('--write')&&!args.includes('--uninstall')){
 console.log(JSON.stringify(snippet,null,2));
 console.error(`\nPreview only. To write: node src/install-hooks.mjs --project ${quote(project)} --write`);
 console.error('NOTE: Do not install manual Hooks when using the native Qoder plugin package; choose one mode.');
 process.exit(0);
}
if(!existsSync(project)){console.error('Project directory does not exist:',project);process.exit(2)}
const isFermataHook=h=>typeof h?.command==='string'&&/fermata[^\s"]*\/src\/hook\.mjs|Fermata ambient status/i.test(h.command+' '+(h.name||''));
let existing={};
if(existsSync(target)){
 try{existing=JSON.parse(readFileSync(target,'utf8'))}catch{console.error('Invalid settings.local.json: refusing to overwrite');process.exit(2)}
}
if(!existing||typeof existing!=='object'||Array.isArray(existing)){console.error('Settings must be a JSON object');process.exit(2)}
if(!existing.hooks||typeof existing.hooks!=='object'||Array.isArray(existing.hooks))existing.hooks={};
let changes=0;
for(const event of events){
 const old=Array.isArray(existing.hooks[event])?existing.hooks[event]:[];
 const cleaned=[];
 for(const entry of old){
  if(!Array.isArray(entry?.hooks)){cleaned.push(entry);continue}
  const filtered=entry.hooks.filter(h=>!isFermataHook(h));
  changes+=entry.hooks.length-filtered.length;
  if(filtered.length)cleaned.push({...entry,hooks:filtered});
 }
 if(args.includes('--uninstall')){
  if(cleaned.length)existing.hooks[event]=cleaned;
  else delete existing.hooks[event];
 }else{
  existing.hooks[event]=[...cleaned,...snippet.hooks[event]];
  changes++;
 }
}
if(existsSync(target)){
 const backup=target+'.bak.'+new Date().toISOString().replace(/[:.]/g,'-');
 copyFileSync(target,backup);chmodSync(backup,0o600);
 console.log('Existing settings backed up:',backup);
}
mkdirSync(dirname(target),{recursive:true,mode:0o700});
writeFileSync(target,JSON.stringify(existing,null,2)+'\n',{mode:0o600});chmodSync(target,0o600);
console.log(args.includes('--uninstall')?`Removed Fermata hook definitions (${changes}); preserved other hooks.`:`Installed Fermata hooks in ${target}. Restart or reload Qoder if required.`);
