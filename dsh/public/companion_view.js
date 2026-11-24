import {mountArt,drawArt} from './art.js';
const labels={thinking:'Thinking',tool:'Tool Calling',generation:'Generation',creation:'Creation'};
const frames=new WeakMap();
export function createHud(){const root=document.createElement('div');root.className='fermata-hud';root.setAttribute('aria-live','polite');root.innerHTML='<div class="hud-art"></div><div class="hud-caption"></div>';return root}
export function paintHud(hud,state){
 const n=(frames.get(hud)||0)+1;frames.set(hud,n);
 hud.dataset.mode=state;
 if(state==='idle'){
  hud.classList.remove('active');hud.setAttribute('aria-label','Idle: nothing displayed');
  // Keep the illustration during the brief fade, then become completely blank.
  const clear=()=>{if(frames.get(hud)===n){hud.querySelector('.hud-caption').textContent='';hud.querySelector('.hud-art').replaceChildren();}};
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)clear();
  else setTimeout(clear,260);
  return;
 }
 const artHost=hud.querySelector('.hud-art');const t=mountArt(artHost,state);
 hud.querySelector('.hud-caption').textContent=labels[state]||state;
 hud.classList.add('active');hud.setAttribute('aria-label',`${labels[state]} hand-drawn movement`);
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(reduced){drawArt(t,.82);return}
 const start=performance.now();const duration=2400;
 function frame(now){if(hud.dataset.mode!==state||n!==frames.get(hud))return;const p=Math.min(.82,(now-start)/duration*.82);drawArt(t,p);if(p<.82)requestAnimationFrame(frame)}
 requestAnimationFrame(frame);
}
