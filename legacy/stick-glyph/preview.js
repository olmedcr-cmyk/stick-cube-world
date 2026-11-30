(function(){
  'use strict';
  const glyph=window.StickGlyph,canvas=document.getElementById('matrix'),ctx=canvas.getContext('2d');
  const labels={idle:'de pie',walk:'caminando',sleep:'durmiendo'},$=id=>document.getElementById(id);
  let action='idle',elapsed=0,last=performance.now(),paused=matchMedia('(prefers-reduced-motion: reduce)').matches,grid=false,automatic=false,frameId=null;
  function bridge(){return location.origin==='https://appassets.androidplatform.net'&&window.StickNative;}
  function send(type,extra={}){try{const target=bridge();if(!target)return false;target.postMessage(JSON.stringify({type,...extra}));return true;}catch{return false;}}
  function choose(next){action=next;elapsed=0;document.querySelectorAll('[data-action]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.action===action)));canvas.setAttribute('aria-label',`Stick ${labels[action]} en una matriz circular de 13 por 13`);draw();}
  function draw(){
    ctx.clearRect(0,0,312,312);
    ctx.fillStyle='#1c211d';ctx.beginPath();ctx.arc(156,156,156,0,Math.PI*2);ctx.fill();
    const bits=glyph.at(action,elapsed);
    for(let y=0;y<13;y++)for(let x=0;x<13;x++){
      const i=y*13+x;if(!glyph.mask[i])continue;
      if(grid){ctx.strokeStyle='#697365';ctx.lineWidth=1;ctx.strokeRect(13+x*22+.5,13+y*22+.5,21,21);}
      ctx.fillStyle=bits[i]==='1'?'#f3f1e8':grid?'#414a3f':'#242b25';
      ctx.beginPath();ctx.arc(24+x*22,24+y*22,7.5,0,Math.PI*2);ctx.fill();
    }
  }
  function tick(now){
    if(automatic){const d=new Date(),next=glyph.chooseAction(d.getHours(),d.getMinutes());if(next!==action)choose(next);}
    if(!paused)elapsed+=Math.min(100,now-last);last=now;draw();frameId=requestAnimationFrame(tick);
  }
  function setPause(value){paused=value;$('pause').textContent=paused?'Reanudar':'Pausar';$('pause').setAttribute('aria-pressed',String(paused));}
  document.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>{automatic=false;$('automatic').checked=false;choose(button.dataset.action);send('glyph-mode',{mode:action});}));
  $('automatic').addEventListener('change',()=>{automatic=$('automatic').checked;send('glyph-mode',{mode:automatic?'auto':action});});
  $('pause').addEventListener('click',()=>setPause(!paused));
  $('grid').addEventListener('click',()=>{grid=!grid;$('grid').setAttribute('aria-pressed',String(grid));$('grid').textContent=grid?'Ocultar cuadrícula':'Ver cuadrícula';draw();});
  $('activate').addEventListener('click',()=>{if(!send('glyph-settings'))$('native-status').textContent='La vista web no puede encender Glyph. Instala la app Android de Stick en tu Phone (4a) Pro y vuelve a abrir estos ajustes.';});
  const native=bridge();if(native){native.onmessage=event=>{
    let response;try{response=JSON.parse(event.data);}catch{return;}
    if(response.type==='glyph-status'){
      $('native-status').textContent=response.message;
      if(['auto','idle','walk','sleep'].includes(response.mode)){
        automatic=response.mode==='auto';$('automatic').checked=automatic;
        if(!automatic)choose(response.mode);
      }
    }
  };send('glyph-status');}
  function resume(){if(frameId!==null)return;last=performance.now();frameId=requestAnimationFrame(tick);}
  function stop(){if(frameId!==null)cancelAnimationFrame(frameId);frameId=null;}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else resume();});
  window.addEventListener('pagehide',stop);window.addEventListener('pageshow',resume);
  setPause(paused);draw();resume();
})();
