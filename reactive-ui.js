/* Interfaz del agente reactivo. La inyecta el servidor local de Stick; sin
   él este archivo no se carga y la portada queda como siempre. */
(function(){
  'use strict';
  const app=globalThis.StickApp,Agent=globalThis.ReactiveAgent;
  if(!app?.reactive||!Agent)return;
  const $=id=>document.getElementById(id),storageKey='stick-reactive-v1';
  const el=(tag,props={},children=[])=>{const node=Object.assign(document.createElement(tag),props);node.append(...children);return node;};
  const ERRORS={
    limit:'Tope diario alcanzado. Stick sigue con su repertorio local.',
    offline:'Sin conexión con la nube. Stick sigue con su repertorio local.',
    timeout:'La nube tardó demasiado. Stick contestó con su repertorio local.',
    upstream:'El servicio en la nube falló. Stick contestó con su repertorio local.',
    invalid:'La respuesta no fue válida. Stick contestó con su repertorio local.'
  };
  const PHASES={listening:'Escuchando',thinking:'Pensando'};
  function fail(code){const error=new Error(code);error.code=code;return error;}

  async function boot(){
    let status;
    try{
      const response=await fetch('/api/status',{cache:'no-store'});
      if(!response.ok)return;
      status=await response.json();
    }catch{return;}
    if(!status||typeof status!=='object')return;

    let enabled=false,micNote='',open=null,opening=false,notice='';
    try{enabled=JSON.parse(localStorage.getItem(storageKey)||'null')?.enabled===true;}catch{/* preferencia ilegible: apagado */}
    if(!status.text)enabled=false;

    async function call(route,init){
      let response;
      try{response=await fetch(route,{...init,cache:'no-store'});}
      catch(error){throw fail(error?.name==='AbortError'?'cancelled':'offline');}
      let body=null;
      try{body=await response.json();}catch{/* cuerpo ilegible */}
      if(!response.ok)throw fail(response.status===429?'limit':response.status===503?'offline':typeof body?.error==='string'?body.error:'upstream');
      return body;
    }
    const transport={
      async react(context,{signal}){
        const reaction=await call('/api/react',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({context}),signal});
        status.used=Math.min(status.limit,status.used+1);
        return reaction;
      },
      listen(audio,{signal}){return call('/api/listen',{method:'POST',headers:{'Content-Type':(audio.type||'audio/webm').split(';')[0]},body:audio,signal});}
    };
    const agent=Agent.createAgent({pet:app.pet,brain:app.brain,catalog:app.catalog,transport,local:text=>app.sendLocal(text)});
    agent.setEnabled(enabled);

    // --- «Su día»: interruptor y estado ---
    const toggle=el('input',{type:'checkbox',id:'use-reactive',checked:enabled,disabled:!status.text});
    const statusLine=el('p',{id:'reactive-status'});statusLine.setAttribute('role','status');
    const help=el('p',{id:'reactive-help'});
    const settings=el('div',{className:'reactive-settings'},[
      el('label',{className:'mind-toggle'},[toggle,el('span',{textContent:'Reacciones con IA en la nube'})]),statusLine,help
    ]);
    document.querySelector('.mind-settings')?.after(settings);

    // --- «Háblale»: micrófono y lo que entendió ---
    const heard=el('p',{id:'talk-heard'});heard.setAttribute('role','status');
    $('talk-reply')?.after(heard);
    const canRecord=!!navigator.mediaDevices?.getUserMedia&&typeof MediaRecorder!=='undefined';
    let mic=null;
    if(status.voice){
      mic=el('button',{type:'button',id:'talk-mic',innerHTML:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'});
      mic.setAttribute('aria-pressed','false');
      $('talk-send')?.before(mic);
      if(!canRecord)micNote='Este navegador no permite grabar. Puedes escribirle.';
    }

    function paint(){
      const snap=agent.snapshot();
      toggle.checked=enabled;
      if(!status.text){statusLine.textContent='Sin clave de Anthropic en el servidor';help.textContent='Falta ANTHROPIC_API_KEY en el servidor. Mientras tanto, Stick usa su repertorio local.';}
      else if(!enabled){statusLine.textContent='Apagadas';help.textContent='Stick contesta con su repertorio local. Si las enciendes, tu mensaje sale de este ordenador hacia Anthropic'+(status.voice?' y tu voz hacia ElevenLabs':'')+'.';}
      else{
        statusLine.textContent=notice||(status.used>=status.limit?ERRORS.limit:`${status.model} · ${status.used} de ${status.limit} mensajes hoy`);
        help.textContent='Tu mensaje sale de este ordenador hacia Anthropic'+(status.voice?'. Con el micrófono encendido, cada frase que detecta va a ElevenLabs para transcribirla; se apaga solo tras cinco minutos de silencio':'')+'. No se guarda la conversación. Parar, reanudar y tu nombre se resuelven aquí.';
      }
      if(mic){
        const usable=enabled&&canRecord&&!micNote;
        mic.hidden=!enabled;mic.disabled=!usable;
        mic.setAttribute('aria-pressed',String(!!open));
        mic.setAttribute('aria-label',micNote||(open?'Apagar el micrófono':'Encender el micrófono'));
        mic.title=micNote||(open?'Escuchando. Toca para apagar.':'Toca para que te escuche');
      }
      if(snap.phase==='listening')heard.textContent='Te escucho…';
      else if(heard.textContent==='Te escucho…')heard.textContent='';
      else if(micNote&&enabled)heard.textContent=micNote;
    }
    function settle(outcome){
      if(!outcome||outcome.source==='cancelled')return;
      if(outcome.source==='cloud'){notice='';$('talk-reply').textContent='';if(agent.snapshot().heard)heard.textContent=`Entendí: «${agent.snapshot().heard}»`;}
      else if(outcome.source==='empty'){heard.textContent=outcome.error?(outcome.error==='limit'?'Tope diario de voz alcanzado. Puedes escribirle.':ERRORS[outcome.error]||ERRORS.upstream).replace(' Stick contestó con su repertorio local.',''):'No te he entendido.';}
      else if(outcome.error){notice=ERRORS[outcome.error]||ERRORS.upstream;heard.textContent=notice;if(outcome.error==='limit')status.used=status.limit;}
      app.save();paint();
    }
    function begin(){
      app.pet.setPaused(false);notice='';heard.textContent='';$('talk-reply').textContent='';
    }

    // --- Ganchos de la portada ---
    app.reactive.overlay=()=>agent.overlay();
    app.reactive.label=()=>PHASES[agent.snapshot().phase]||null;
    app.reactive.onTick=dt=>{
      // «Pausar» cancela lo que estuviera en marcha.
      if(app.pet.state.paused&&agent.snapshot().phase!=='idle'){agent.cancel();if(open){open.gate.reset();dropRecorder(open);}}
      agent.update(dt);
      const busy=agent.snapshot().phase!=='idle';
      if(app.reactive.silent!==busy){app.reactive.silent=busy;paint();}
    };
    app.reactive.onMessage=text=>{
      if(!enabled)return false;
      if(open){open.gate.reset();dropRecorder(open);}
      begin();
      agent.send(text).then(settle,()=>{});
      paint();return true;
    };

    // --- Micrófono abierto: un toque lo enciende y se queda escuchando ---
    // El audio solo sale del navegador cuando el detector reconoce voz; cada
    // frase se envía al callar. Se apaga solo tras cinco minutos de silencio.
    const IDLE_OFF=5*60*1000;
    function dropRecorder(s){
      const recorder=s.recorder;s.recorder=null;s.chunks=[];
      if(recorder&&recorder.state!=='inactive'){recorder.onstop=null;try{recorder.stop();}catch{/* ya parado */}}
    }
    function startRecorder(s){
      dropRecorder(s);
      const chunks=[];let recorder;
      try{recorder=new MediaRecorder(s.stream);}catch{micNote='Este navegador no permite grabar. Puedes escribirle.';closeMic();return;}
      recorder.addEventListener('dataavailable',event=>{if(event.data?.size)chunks.push(event.data);});
      s.recorder=recorder;s.chunks=chunks;recorder.start();
    }
    function finishRecorder(s){
      const recorder=s.recorder,chunks=s.chunks;s.recorder=null;s.chunks=[];
      if(!recorder||recorder.state==='inactive'){agent.cancel();return;}
      recorder.onstop=()=>{
        const audio=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});
        agent.stopListening(audio.size?audio:null).then(outcome=>{
          // Con el micrófono abierto, un ruido sin palabras no merece gesto ni aviso.
          if(outcome?.source==='empty'&&!outcome.error){agent.cancel();heard.textContent='';paint();}
          else settle(outcome);
        },()=>{});
        paint();
      };
      recorder.stop();
    }
    function poll(){
      const s=open;if(!s)return;
      const now=performance.now(),dt=now-s.last;s.last=now;
      const phase=agent.snapshot().phase;
      // Mientras piensa o reacciona no se abre otro mensaje: lo cancelaría.
      if(phase==='thinking'||phase==='reacting'){if(s.gate.state!=='idle'&&s.gate.state!=='calibrating'){s.gate.reset();dropRecorder(s);}s.lastVoice=now;return;}
      s.analyser.getFloatTimeDomainData(s.data);
      let sum=0;for(let i=0;i<s.data.length;i++)sum+=s.data[i]*s.data[i];
      const event=s.gate.feed(Math.sqrt(sum/s.data.length),dt);
      if(event)s.lastVoice=now;
      if(event==='candidate')startRecorder(s);
      else if(event==='cancel')dropRecorder(s);
      else if(event==='start'){begin();if(!agent.startListening()){s.gate.reset();dropRecorder(s);}paint();}
      else if(event==='discard'){dropRecorder(s);agent.cancel();paint();}
      else if(event==='end'){finishRecorder(s);paint();}
      else if(now-s.lastVoice>IDLE_OFF){closeMic();heard.textContent='Micrófono apagado tras cinco minutos en silencio.';}
    }
    async function openMic(){
      if(open||opening||!enabled||!mic||mic.disabled)return;
      opening=true;micNote='';paint();
      let stream;
      try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});}
      catch(error){
        opening=false;
        micNote=error?.name==='NotAllowedError'||error?.name==='SecurityError'?'Micrófono sin permiso. Puedes escribirle.':'No se pudo abrir el micrófono. Puedes escribirle.';
        paint();return;
      }
      opening=false;
      if(!enabled||document.hidden){stream.getTracks().forEach(track=>track.stop());paint();return;}
      const context=new (globalThis.AudioContext||globalThis.webkitAudioContext)();
      const analyser=context.createAnalyser();analyser.fftSize=1024;
      context.createMediaStreamSource(stream).connect(analyser);
      const now=performance.now();
      open={stream,context,analyser,data:new Float32Array(analyser.fftSize),gate:Agent.createVoiceGate(),recorder:null,chunks:[],last:now,lastVoice:now,timer:0};
      open.timer=setInterval(poll,50);
      app.pet.setPaused(false);heard.textContent='';paint();
    }
    function closeMic(){
      const s=open;if(!s)return;
      open=null;clearInterval(s.timer);dropRecorder(s);
      s.stream.getTracks().forEach(track=>track.stop());
      s.context.close().catch(()=>{});
      if(agent.snapshot().phase==='listening')agent.cancel();
      paint();
    }
    if(mic)mic.addEventListener('click',()=>{if(open)closeMic();else openMic();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)closeMic();});
    window.addEventListener('pagehide',()=>{closeMic();agent.cancel();});

    toggle.addEventListener('change',()=>{
      enabled=toggle.checked&&!!status.text;notice='';
      if(!enabled){closeMic();heard.textContent='';}
      agent.setEnabled(enabled);
      try{localStorage.setItem(storageKey,JSON.stringify({enabled}));}catch{/* dura esta sesión */}
      paint();
    });
    app.reactive.agent=agent;
    paint();
  }
  boot();
})();
