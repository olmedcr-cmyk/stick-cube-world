/* Adaptación Android sin red. El bitmap y el motor web permanecen intactos. */
(function(root){
  'use strict';
  const storageKey='stick-daily-v1',nativeOrigin='https://appassets.androidplatform.net';
  const intervalMs=30000,minChangeMs=1000;
  let lastSent=0,lastAction='',pinPending=false,stopped=false,pollId=null;
  const $=id=>document.getElementById(id);
  function bridge(){return root.location.origin===nativeOrigin&&root.StickNative&&typeof root.StickNative.postMessage==='function'?root.StickNative:null;}
  function send(value){const target=bridge();if(!target)return false;try{target.postMessage(JSON.stringify(value));return true;}catch{return false;}}
  // Se conserva el guardado y sus preferencias; la app funciona con rutinas locales.
  try{
    const raw=localStorage.getItem(storageKey),saved=raw?JSON.parse(raw):null;
    const value=saved&&saved.version===1?saved:{version:1};
    value.settings={...value.settings,useMind:false};localStorage.setItem(storageKey,JSON.stringify(value));
  }catch{/* Si el almacenamiento falla, el adaptador de abajo sigue sin usar red. */}
  root.LocalMind=Object.freeze({probe:async()=>({available:false,model:null,reason:'offline_android'}),createProvider(){throw new Error('El proveedor de red no forma parte de esta versión.');}});
  function bounded(value){return Number.isFinite(value)?Math.max(0,Math.min(100,Math.round(value))):0;}
  function capture(){
    const app=root.StickApp,canvas=$('single-canvas');if(!app||!canvas||canvas.width!==48||canvas.height!==48)return null;
    const state=app.pet.state,dark=$('single-world')?.dataset.tone==='dark';
    const image=canvas.getContext('2d').getImageData(0,0,48,48).data;
    const ink=dark?[203,215,184]:[48,59,50];let pixels='';
    for(let i=0;i<image.length;i+=4)pixels+=image[i]===ink[0]&&image[i+1]===ink[1]&&image[i+2]===ink[2]&&image[i+3]===255?'1':'0';
    const entry=root.StickRoomScenes?.byId[state.action]||root.StickExtras?.byId[state.action];
    // El widget no guarda mensajes ni saludos con el nombre de la persona.
    const thought=entry?.description||({sleep:'Descansa hasta tu próxima visita.',motion:'Da un pequeño paseo por su cuadrado.',idle:'Curiosea por su pequeño mundo.'})[state.action]||'Abre Stick para acompañarlo.';
    return {type:'snapshot',version:1,width:48,height:48,pixels,dark,label:($('single-action')?.textContent||'A su aire').slice(0,96),thought:thought.slice(0,160),energy:bounded(state.energy),mood:bounded(state.mood),social:bounded(state.social),savedAt:Date.now()};
  }
  function flush(){
    const snapshot=capture();if(!snapshot)return false;
    try{root.StickApp.save();}catch{/* El aviso de guardado pertenece a la app. */}
    if(!send(snapshot))return false;
    lastSent=Date.now();lastAction=root.StickApp.pet.state.action+':'+root.StickApp.pet.state.paused;return true;
  }
  function pinWidget(){
    if(pinPending)return;
    const status=$('android-widget-status');flush();
    if(!bridge()){if(status)status.textContent='Abre la app Android para añadir el widget.';return;}
    pinPending=true;if(status)status.textContent='Abriendo el selector de widgets…';
    if(!send({type:'pin-widget'})){pinPending=false;if(status)status.textContent='No se pudo abrir el selector. Prueba desde los widgets de tu pantalla de inicio.';}
  }
  function setup(){
    const content=document.querySelector('.day-content');
    if(content&&!$('android-widget-settings')){
      const section=document.createElement('section');section.id='android-widget-settings';section.setAttribute('aria-label','Stick en tu pantalla de inicio');
      const routine=document.createElement('p');routine.textContent='Stick hace su vida según la hora, sin conexión.';
      const button=document.createElement('button');button.id='android-pin-widget';button.type='button';button.className='text-button';button.textContent='Añadir widget';button.addEventListener('click',pinWidget);
      const help=document.createElement('p');help.textContent='El widget muestra su última visita. Tócalo para abrir Stick y verlo moverse.';
      const status=document.createElement('p');status.id='android-widget-status';status.setAttribute('role','status');
      section.append(routine,button,help,status);content.append(section);
    }
    const target=bridge();if(target)target.onmessage=event=>{
      let message;try{message=JSON.parse(event.data);}catch{return;}
      if(message.type!=='pin-result')return;pinPending=false;
      const status=$('android-widget-status');if(!status)return;
      status.textContent=message.supported&&message.requested?'Confirma la colocación en tu pantalla de inicio.':'Mantén pulsada tu pantalla de inicio, abre Widgets y busca Stick.';
    };
    poll();pollId=setInterval(poll,500);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else poll();});
    root.addEventListener('pagehide',()=>{flush();stop();});
    root.addEventListener('pageshow',()=>{if(stopped){stopped=false;poll();pollId=setInterval(poll,500);}});
    $('pause-pet')?.addEventListener('click',()=>Promise.resolve().then(flush));
  }
  function poll(){
    if(stopped||document.hidden||!root.StickApp)return;
    const action=root.StickApp.pet.state.action+':'+root.StickApp.pet.state.paused,elapsed=Date.now()-lastSent;
    if(!lastSent||elapsed>=intervalMs||(action!==lastAction&&elapsed>=minChangeMs))flush();
  }
  function stop(){stopped=true;if(pollId!==null){clearInterval(pollId);pollId=null;}}
  root.StickAndroid=Object.freeze({flush,pinWidget,stop});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})(globalThis);
