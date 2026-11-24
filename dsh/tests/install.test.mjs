import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync,rmSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
const root=resolve(import.meta.dirname,'..');
test('native plugin manifest, project Hook preview/merge/idempotency/uninstall',()=>{
 const manifest=JSON.parse(readFileSync(join(root,'.qoder-plugin','plugin.json'),'utf8'));
 const hooks=JSON.parse(readFileSync(join(root,'hooks','hooks.json'),'utf8'));
 assert.equal(manifest.name,'fermata-agent-companion');assert.equal(manifest.hooks,'./hooks/hooks.json');
 assert.equal(hooks.hooks.PreToolUse[0].hooks[0].type,'command');
 assert.match(hooks.hooks.PreToolUse[0].hooks[0].command,/QODER_PLUGIN_ROOT/);
 const dir=mkdtempSync(join(tmpdir(),'fermata-project-'));
 const config=join(dir,'.qoder','settings.local.json');
 mkdirSync(join(dir,'.qoder'));writeFileSync(config,JSON.stringify({permissions:{defaultMode:'ask'},hooks:{PreToolUse:[{hooks:[{type:'command',command:'echo existing'}]}]}}));
 const cmd=args=>spawnSync(process.execPath,['src/install-hooks.mjs','--project',dir,...args],{cwd:root,encoding:'utf8'});
 try{
  assert.equal(cmd([]).status,0);assert.equal(JSON.parse(readFileSync(config,'utf8')).hooks.PreToolUse.length,1);
  assert.equal(cmd(['--write']).status,0);
  let data=JSON.parse(readFileSync(config,'utf8'));
  assert.equal(data.permissions.defaultMode,'ask');assert.equal(data.hooks.PreToolUse.length,2);
  assert.equal(cmd(['--write']).status,0);
  data=JSON.parse(readFileSync(config,'utf8'));assert.equal(data.hooks.PreToolUse.length,2,'repeat installs must not duplicate hooks');
  assert.equal(cmd(['--uninstall']).status,0);
  data=JSON.parse(readFileSync(config,'utf8'));
  assert.equal(data.hooks.PreToolUse.length,1);assert.equal(data.hooks.PreToolUse[0].hooks[0].command,'echo existing');
  assert.ok(!data.hooks.UserPromptSubmit);assert.ok(readdirSync(join(dir,'.qoder')).some(f=>f.includes('.bak.')));
 }finally{rmSync(dir,{recursive:true,force:true})}
});
