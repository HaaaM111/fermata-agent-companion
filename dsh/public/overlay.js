import {createHud,paintHud} from './companion_view.js';
const root=createHud();document.body.appendChild(root);paintHud(root,'idle');
try{const es=new EventSource('/api/events');es.onmessage=e=>{const {state}=JSON.parse(e.data);if(['idle','thinking','tool','generation','creation'].includes(state))paintHud(root,state)}}catch{}
