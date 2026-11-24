import {createHud,paintHud} from './companion_view.js';
const root=document.getElementById('hud-mount'),hud=createHud();root.appendChild(hud);
const buttons=[...document.querySelectorAll('[data-state]')];let state='idle',pipHud=null,pip=null,liveReady=false;
function show(next,source='demo'){
 state=next;paintHud(hud,state);if(pipHud)paintHud(pipHud,state);
 const sourceLabel=document.getElementById('stage-source');if(sourceLabel)sourceLabel.textContent=state==='idle'?'WAITING / ABSOLUTELY QUIET':(source==='live'?'AGENT EVENT / ':'MANUAL PREVIEW / ')+next.toUpperCase();
 buttons.forEach(b=>b.classList.toggle('active',b.dataset.state===next));
}
buttons.forEach(b=>b.onclick=()=>show(b.dataset.state,'demo'));
document.getElementById('replay').onclick=()=>show(state==='idle'?'thinking':state,'demo');
async function openFloat(){
 try{
  if('documentPictureInPicture' in window){
   pip=await window.documentPictureInPicture.requestWindow({width:370,height:320});
   const link=pip.document.createElement('link');link.rel='stylesheet';link.href=new URL('companion.css',location.href).href;pip.document.head.append(link);
   pip.document.body.className='floating';pipHud=createHud();pip.document.body.appendChild(pipHud);paintHud(pipHud,state);
   pip.addEventListener('pagehide',()=>{pipHud=null;pip=null});
   return;
  }
 }catch(err){console.warn('PiP unavailable; opening a companion window.',err)}
 window.open('overlay.html','FermataCompanion','width=390,height=330,resizable=yes,menubar=no,toolbar=no');
}
document.getElementById('float').onclick=openFloat;
const status=document.getElementById('connection-label'),dot=document.getElementById('live-dot');
async function connect(){
 try{
  const r=await fetch('/api/health',{cache:'no-store'});if(!r.ok)throw new Error('Unavailable');
  const health=await r.json();if(health.live!==true)throw new Error('Static');
  status.textContent='Local agent bridge available · Live events enabled';dot.classList.add('connected');liveReady=true;
  const es=new EventSource('/api/events');es.onmessage=e=>{try{const event=JSON.parse(e.data);if(['idle','thinking','tool','generation','creation'].includes(event.state))show(event.state,['qoder-hook','dsh-event'].includes(event.source)?'live':'demo')}catch{}};
  es.onerror=()=>{dot.classList.remove('connected');status.textContent='Local event stream disconnected';liveReady=false};
 }catch{status.textContent='Static preview · Start the local bridge to receive Agent events';}
}
connect();
