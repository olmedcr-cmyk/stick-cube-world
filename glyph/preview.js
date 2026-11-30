(function(){
  'use strict';
  const guide=window.GlyphGuide,$=id=>document.getElementById(id),canvas=$('matrix'),ctx=canvas.getContext('2d');
  const provider=guide.createProvider(),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const labels={idle:'Aquí estoy',listening:'Tu voz mueve la luz',thinking:'Pensando contigo',speaking:'Respondiendo'};
  let state='idle',simulated=false,elapsed=0,last=performance.now(),paused=motion.matches,grid=false,raf=null;
  let history=[],generation=0,pending=null,microphonePending=false,stream=null,audioContext=null,analyser=null,samples=null,spectrum=null,bands=null,recognition=null,micTimer=null,level=0,boundaryAt=0,currentUtterance=null;
  const speech=window.speechSynthesis;
  function localVoice(){return speech?.getVoices().find(v=>v.localService&&/^es(?:-|_)/i.test(v.lang));}
  function updateVoices(){const available=!!localVoice();$('voice').disabled=!available;if(!available)$('voice').checked=false;}
  speech?.addEventListener('voiceschanged',updateVoices);updateVoices();
  function setState(next,demo=false){
    state=next;simulated=demo;elapsed=0;
    $('state-label').textContent=(demo?'Prueba · ':'')+labels[next];
    canvas.setAttribute('aria-label',`Onda musical: ${labels[next]}${demo?', estado simulado':''}`);
    $('demo').textContent=demo?'Detener prueba':'Probar la onda';$('demo').setAttribute('aria-pressed',String(demo));
    document.querySelectorAll('[data-state]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.state===next)));
    draw();
  }
  function controls(){
    $('send').disabled=!!pending;$('microphone').textContent=microphonePending?'Abriendo micrófono…':stream?'Terminar escucha':'Usar micrófono';
    $('microphone').disabled=microphonePending;
    $('stop').disabled=!pending&&!microphonePending&&!stream&&!currentUtterance&&!simulated;
  }
  function stopMicrophone(){
    const wasActive=!!(microphonePending||stream||recognition||audioContext);
    microphonePending=false;
    clearTimeout(micTimer);micTimer=null;
    if(recognition){const old=recognition;recognition=null;old.onresult=old.onerror=old.onend=null;try{old.abort();}catch{}}
    stream?.getTracks().forEach(track=>track.stop());stream=null;analyser=null;samples=null;spectrum=null;bands=null;level=0;
    audioContext?.close().catch(()=>{});audioContext=null;
    if(wasActive)$('audio-status').textContent='Micrófono apagado.';
  }
  function stopAll(){
    generation++;pending?.abort();pending=null;stopMicrophone();
    if(currentUtterance){currentUtterance.onend=currentUtterance.onerror=currentUtterance.onstart=null;currentUtterance=null;$('audio-status').textContent='Voz detenida. Micrófono apagado.';}
    speech?.cancel();setState('idle');controls();
  }
  function draw(){
    let power=level;
    if(simulated&&(state==='listening'||state==='speaking'))power=.2+.7*Math.abs(Math.sin(elapsed/290));
    else if(state==='speaking')power=.2+.4*Math.abs(Math.sin(elapsed/150))+.35*Math.exp(-(performance.now()-boundaryAt)/180);
    const values=guide.render(state,elapsed,power,simulated?null:bands);
    ctx.clearRect(0,0,312,312);ctx.fillStyle='#1c211d';ctx.beginPath();ctx.arc(156,156,156,0,Math.PI*2);ctx.fill();
    for(let y=0;y<13;y++)for(let x=0;x<13;x++){
      const i=y*13+x;if(!guide.mask[i])continue;
      if(grid){ctx.strokeStyle='#697365';ctx.lineWidth=1;ctx.strokeRect(13+x*22+.5,13+y*22+.5,21,21);}
      const weight=values[i]/255,off=grid?[65,74,63]:[36,43,37],on=[243,241,232];
      ctx.fillStyle=`rgb(${off.map((n,j)=>Math.round(n+(on[j]-n)*weight)).join(',')})`;
      ctx.beginPath();ctx.arc(24+x*22,24+y*22,7.5,0,Math.PI*2);ctx.fill();
    }
  }
  function tick(now){
    if(analyser&&samples){
      analyser.getFloatTimeDomainData(samples);let energy=0;for(const value of samples)energy+=value*value;level=level*.65+Math.min(1,Math.sqrt(energy/samples.length)*7)*.35;
      analyser.getByteFrequencyData(spectrum);
      const edges=[80,180,360,700,1400,2800,5600,10000],hzPerBin=audioContext.sampleRate/analyser.fftSize;
      const dt=Math.min(100,Math.max(0,now-last));
      for(let i=0;i<7;i++){
        const start=Math.max(1,Math.floor(edges[i]/hzPerBin)),end=Math.min(spectrum.length,Math.ceil(edges[i+1]/hzPerBin));
        let sum=0;for(let bin=start;bin<end;bin++)sum+=spectrum[bin]/255;
        const target=level<.035?0:Math.min(1,sum/Math.max(1,end-start)*1.8);
        const blend=1-Math.exp(-dt/(target>bands[i]?45:160));bands[i]+=(target-bands[i])*blend;
      }
    }
    if(!paused){elapsed+=Math.min(100,now-last);draw();}last=now;raf=requestAnimationFrame(tick);
  }
  function resume(){if(raf!==null)return;last=performance.now();raf=requestAnimationFrame(tick);}
  function addMessage(role,text){
    const log=$('conversation');log.querySelector('.empty')?.remove();
    const p=document.createElement('p');p.className=role;
    const name=document.createElement('strong');name.textContent=role==='user'?'Tú':'Sonda';
    const content=document.createElement('span');content.textContent=text;p.append(name,content);log.append(p);
    while(log.children.length>10)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;
  }
  function speak(text,token){
    if(!$('voice').checked){setState('idle');return;}
    const voice=localVoice();if(!voice){$('audio-status').textContent='No hay una voz local en español disponible. La respuesta queda escrita.';setState('idle');return;}
    const utterance=new SpeechSynthesisUtterance(text);currentUtterance=utterance;utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=1;
    utterance.onstart=()=>{if(token===generation){boundaryAt=performance.now();$('audio-status').textContent='Reproduciendo la respuesta con voz local.';setState('speaking');controls();}};
    utterance.onboundary=()=>{boundaryAt=performance.now();};
    const finish=()=>{if(token!==generation)return;currentUtterance=null;setState('idle');controls();};
    utterance.onend=()=>{if(token===generation)$('audio-status').textContent='Respuesta leída con voz local. Micrófono apagado.';finish();};
    utterance.onerror=()=>{if(token!==generation)return;$('audio-status').textContent='La voz no pudo reproducirse. Puedes leer la respuesta.';finish();};
    speech.speak(utterance);controls();
  }
  async function ask(text){
    text=text.trim();if(!text||text.length>800)return;
    stopAll();const token=generation,controller=new AbortController();pending=controller;
    const context=history.slice();addMessage('user',text);$('message').value='';setState('thinking');controls();
    try{
      const answer=await provider.reply(context,text,{signal:controller.signal});if(token!==generation)return;
      history=[...context,{role:'user',content:text},{role:'assistant',content:answer}].slice(-8);
      addMessage('assistant',answer);$('provider-status').textContent='Conversación local activa · sin nube';pending=null;speak(answer,token);
    }catch(error){
      if(token!==generation)return;
      $('provider-status').textContent=error.message==='timeout'?'El modelo está tardando demasiado. Puedes volver a enviar el mensaje.':'No puedo conectar con el modelo local. Abre Ollama en este ordenador y vuelve a enviar.';
      $('message').value=text;setState('idle');
    }finally{if(token===generation){pending=null;controls();}}
  }
  async function tryLocalDictation(token){
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Recognition||!('processLocally' in Recognition.prototype)||typeof Recognition.available!=='function')return;
    try{
      const available=await Recognition.available({langs:['es-ES'],processLocally:true});if(available!=='available'||token!==generation||!stream)return;
      const recognizer=new Recognition();recognition=recognizer;recognizer.processLocally=true;recognizer.lang='es-ES';recognizer.continuous=false;recognizer.interimResults=false;
      recognizer.onresult=event=>{if(token!==generation)return;const text=event.results[0]?.[0]?.transcript;if(text)ask(text);};
      recognizer.onerror=()=>{if(token===generation)$('audio-status').textContent='El dictado no ha funcionado. La luz sigue tu voz; puedes escribir el mensaje.';};
      recognizer.onend=()=>{if(token!==generation)return;stopMicrophone();setState('idle');controls();};
      recognizer.start();$('audio-status').textContent='Dictado local activo. Al terminar la frase, la envío al modelo de este ordenador.';
    }catch{/* El medidor local sigue disponible sin enviar audio a servicios. */}
  }
  $('microphone').addEventListener('click',async()=>{
    if(stream){stopAll();$('audio-status').textContent='Micrófono apagado.';return;}
    stopAll();const token=generation;microphonePending=true;controls();$('audio-status').textContent='Esperando permiso para el micrófono. Puedes cancelar con Detener.';
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('unsupported');
      const acquired=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
      if(token!==generation){acquired.getTracks().forEach(track=>track.stop());return;}
      stream=acquired;microphonePending=false;audioContext=new AudioContext();await audioContext.resume();
      if(token!==generation)return;
      analyser=audioContext.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.55;
      samples=new Float32Array(analyser.fftSize);spectrum=new Uint8Array(analyser.frequencyBinCount);bands=Array(7).fill(0);audioContext.createMediaStreamSource(stream).connect(analyser);
      setState('listening');controls();$('audio-status').textContent='La luz sigue el volumen de tu voz. Si no hay dictado local, escribe para conversar. Se apaga en 20 segundos.';
      micTimer=setTimeout(()=>{if(token===generation){stopAll();$('audio-status').textContent='Micrófono apagado tras 20 segundos.';}},20000);
      tryLocalDictation(token);
    }catch(error){if(token===generation){stopAll();$('audio-status').textContent=error.name==='NotAllowedError'?'No se ha autorizado el micrófono. Puedes seguir escribiendo.':'No puedo abrir el micrófono aquí. Puedes seguir escribiendo.';}}
    finally{if(token===generation){microphonePending=false;controls();}}
  });
  $('chat-form').addEventListener('submit',event=>{event.preventDefault();if(!pending)ask($('message').value);});
  $('stop').addEventListener('click',()=>{stopAll();$('audio-status').textContent='Detenido. El micrófono está apagado.';});
  $('demo').addEventListener('click',()=>{const wasSimulated=simulated;stopAll();if(!wasSimulated)setState('speaking',true);controls();});
  $('voice').addEventListener('change',()=>{if(!$('voice').checked&&currentUtterance){stopAll();$('audio-status').textContent='Respuesta en voz desactivada. Micrófono apagado.';}});
  $('clear').addEventListener('click',()=>{stopAll();history=[];$('conversation').replaceChildren();$('message').value='';$('audio-status').textContent='Conversación borrada. Micrófono apagado.';});
  document.querySelectorAll('[data-state]').forEach(button=>button.addEventListener('click',()=>{stopAll();setState(button.dataset.state,true);controls();}));
  function pause(value){paused=value;$('pause').textContent=paused?'Reanudar luz':'Pausar luz';$('pause').setAttribute('aria-pressed',String(paused));}
  $('pause').addEventListener('click',()=>pause(!paused));motion.addEventListener('change',()=>pause(motion.matches));
  $('grid').addEventListener('click',()=>{grid=!grid;$('grid').textContent=grid?'Ocultar cuadrícula':'Ver cuadrícula';$('grid').setAttribute('aria-pressed',String(grid));draw();});
  function suspend(){stopAll();if(raf!==null)cancelAnimationFrame(raf);raf=null;}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resume();});window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',resume);
  pause(paused);draw();resume();
  provider.probe().then(available=>{$('provider-status').textContent=available?'Modelo local listo · sin nube':'Ollama no está disponible aquí. Puedes explorar los estados de la luz.';});
})();
