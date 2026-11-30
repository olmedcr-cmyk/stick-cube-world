/* Mascota autónoma según la hora local. El LLM sólo propone acciones permitidas. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),storageKey='stick-daily-v1';
  function read(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
  const stored=read(storageKey),saved=stored?.version===1?stored:null;
  const pair=read('stick-pair-v1');
  const legacy=(pair?.version===1&&Array.isArray(pair.pets)?pair.pets[0]:null)||read('stick-pet-v1');
  const catalog=[...StickRoomScenes.entries,...StickExtras.entries.filter(entry=>!entry.travel&&!StickRoomScenes.byId[entry.id])];
  const pet=PetEngine.createPet({seed:2005,animationDurations:CubeSprites.durations,extraAnimations:catalog,savedState:saved?.pet||legacy});
  const brain=DailyBrain.createBrain({pet,catalog,now:()=>new Date(),seed:2026});
  if(saved?.enabled===false)brain.setEnabled(false);
  const settings={useMind:saved?.settings?.useMind!==false,showGrid:saved?.settings?.showGrid===true};
  const canvas=$('single-canvas'),ctx=canvas.getContext('2d');
  const world=$('single-world');
  world.style.setProperty('--grid-columns',canvas.width);
  world.style.setProperty('--grid-rows',canvas.height);
  $('grid-dimensions').textContent=`${canvas.width} × ${canvas.height} · ${new Intl.NumberFormat('es-ES',{useGrouping:'always'}).format(canvas.width*canvas.height)} píxeles`;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(reduced.matches)pet.setPaused(true);
  let thought='A ver qué me trae el día…',lastFrame=null,lastSave=0,lastUI='',touchedAt=-10,composing=false;
  // Ganchos del agente reactivo. Sin él quedan vacíos y nada cambia.
  const reactive={overlay:null,label:null,silent:false,onMessage:null,onTick:null};
  let storageAvailable=true,mindPhase='checking',model='',connectionEpoch=0,provider=null;
  function save(){
    try{localStorage.setItem(storageKey,JSON.stringify({version:1,pet:pet.serialize(),enabled:brain.snapshot().enabled,settings}));storageAvailable=true;}
    catch{storageAvailable=false;}
    lastSave=pet.state.time;
  }
  function consume(){
    for(const event of pet.takeEvents())if(event.text&&!reactive.silent){thought=event.text;}
    if(reactive.silent)thought='';
    // Los eventos del cerebro son diagnósticos breves; nunca se guarda el chat.
    brain.takeEvents();
  }
  function label(){
    const custom=reactive.label?.();if(custom)return custom;
    if(pet.state.paused||!brain.snapshot().enabled)return'En pausa';
    if(pet.state.room.blindsClosed)return'Detrás de la persiana';
    if(!pet.state.room.lightsOn)return'Descansando a oscuras';
    return ({idle:'A su aire',motion:'Dando un paseo',sleep:'Durmiendo',ready_sleep:'Preparándose para dormir',wake_up:'Despertando'})[pet.state.action]||StickRoomScenes.byId[pet.state.action]?.label||StickExtras.byId[pet.state.action]?.label||CubeSprites.labels[pet.state.action]||'Curioseando';
  }
  function updateUI(){
    const b=brain.snapshot(),state=pet.state;
    const signature=JSON.stringify([thought,label(),b.period,b.hour,b.minute,b.lastSource,b.lastError,b.pending,b.enabled,b.lastSuccess,state.paused,Math.round(state.energy),Math.round(state.mood),Math.round(state.social),mindPhase,model,settings.useMind,settings.showGrid,storageAvailable]);
    if(signature===lastUI)return;lastUI=signature;
    $('single-thought').textContent=thought;$('single-action').textContent=label();
    $('day-period').textContent=b.periodLabel;
    $('local-clock').textContent=`${String(b.hour).padStart(2,'0')}:${String(b.minute).padStart(2,'0')}`;
    const paused=state.paused||!b.enabled;
    $('pause-pet').textContent=paused?'Reanudar':'Pausar';$('pause-pet').setAttribute('aria-pressed',String(paused));
    $('use-mind').checked=settings.useMind;
    world.dataset.grid=String(settings.showGrid);
    $('grid-toggle').setAttribute('aria-pressed',String(settings.showGrid));
    $('grid-info').hidden=!settings.showGrid;
    if(!settings.useMind){$('mind-status').textContent='Rutinas según la hora';$('mind-help').textContent='Decide en este navegador, sin conexión ni llamadas a un modelo.';}
    else if(mindPhase==='checking'){$('mind-status').textContent='Comprobando la IA local…';$('mind-help').textContent='Mientras tanto, Stick sigue con sus rutinas.';}
    else if(mindPhase==='ready'){
      const success=b.lastSuccess!==null&&b.lastSuccess!==undefined;
      $('mind-status').textContent=b.lastError?'Rutina local · el modelo no respondió':success?'IA local conectada':'IA local preparada';
      $('mind-help').textContent=`${model}. Elige una actividad de vez en cuando, según la hora y cómo se encuentra Stick. Sin llamadas de pago.`;
    }else{$('mind-status').textContent='Rutina local · sin conexión con Ollama';$('mind-help').textContent='Stick sigue haciendo su vida. Si abres Ollama, puedes volver a conectar la IA local.';}
    $('retry-mind').disabled=mindPhase==='checking'||!settings.useMind;
    for(const field of ['energy','mood','social']){const value=Math.round(state[field]);$(field).value=value;$(field+'-value').textContent=String(value);}
    $('storage-note').textContent=storageAvailable?'Recuerda su estado en este dispositivo. Tus mensajes no se guardan.':'No se puede guardar en este navegador; el estado dura esta sesión.';
    canvas.setAttribute('aria-label',`Stick: ${label()}. ${thought}`);
  }
  function render(){
    consume();const report=SingleRenderer.draw(ctx,pet.state,{touched:pet.state.time-touchedAt<1.5,emote:reactive.overlay?.()?.emote});
    const tone=report.dark&&!pet.state.room.blindsClosed?'dark':'light';
    if(world.dataset.tone!==tone)world.dataset.tone=tone;
    updateUI();
  }
  function sendMessage(value){
    if(typeof value!=='string'||!value.trim())return null;
    if(reactive.onMessage?.(value.trim().slice(0,500))){$('talk-input').value='';$('talk-send').disabled=true;return null;}
    return sendLocal(value);
  }
  function sendLocal(value){
    if(typeof value!=='string'||!value.trim())return null;
    const message=value.trim().slice(0,500),plain=message.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    brain.notifyUserAction(/despierta|levantate/.test(plain)?'wake_up':undefined);
    const result=pet.receive(message);
    if(/^(no hagas nada|no te muevas|no hagas mas|deja de jugar|deja de moverte|no sigas)( por favor)?[.!]?$/.test(plain)){brain.setEnabled(false);pet.setPaused(true);}
    else if(/\b(continua|continuar|reanuda|reanudar)\b|sigue jugando|juega solo|decide tu/.test(plain))brain.setEnabled(true);
    pet.setAutonomous(false);
    $('talk-reply').textContent=result.reply;$('talk-input').value='';$('talk-send').disabled=true;
    consume();save();render();return result;
  }
  async function connectMind(){
    const epoch=++connectionEpoch;brain.setProvider(null);provider=null;model='';
    if(!settings.useMind){mindPhase='off';render();return;}
    mindPhase='checking';render();
    try{
      const result=await LocalMind.probe();
      if(epoch!==connectionEpoch)return;
      if(result.available){model=result.model;provider=LocalMind.createProvider({model});brain.setProvider(provider);mindPhase='ready';}
      else mindPhase='unavailable';
    }catch{if(epoch===connectionEpoch)mindPhase='unavailable';}
    render();
  }
  $('pause-pet').addEventListener('click',()=>{
    const paused=pet.state.paused||!brain.snapshot().enabled;
    brain.notifyUserAction();pet.setPaused(!paused);if(paused)brain.setEnabled(true);save();render();
  });
  $('single-touch').addEventListener('click',()=>{brain.notifyUserAction();pet.touch();touchedAt=pet.state.time;consume();save();render();});
  $('grid-toggle').addEventListener('click',()=>{settings.showGrid=!settings.showGrid;save();render();});
  // La barra de mensaje está siempre a la vista; Escape solo suelta el foco.
  $('talk-panel').addEventListener('keydown',event=>{if(event.key==='Escape')$('talk-input').blur();});
  // El tercer botón del juguete abre y cierra «Su día».
  const day=$('day-details'),dayToggle=$('day-toggle');
  dayToggle.addEventListener('click',()=>{day.open=!day.open;if(day.open)day.scrollIntoView({block:'nearest',behavior:reduced.matches?'auto':'smooth'});});
  day.addEventListener('toggle',()=>dayToggle.setAttribute('aria-expanded',String(day.open)));
  $('talk-input').addEventListener('input',()=>{$('talk-send').disabled=!$('talk-input').value.trim();});
  $('talk-input').addEventListener('compositionstart',()=>{composing=true;});
  $('talk-input').addEventListener('compositionend',()=>{composing=false;});
  $('talk-form').addEventListener('submit',event=>{event.preventDefault();if(!composing)sendMessage($('talk-input').value);});
  $('use-mind').addEventListener('change',()=>{settings.useMind=$('use-mind').checked;save();connectMind();});
  $('retry-mind').addEventListener('click',connectMind);
  for(const [category,label] of Object.entries(StickRoomScenes.categories)){
    const entries=StickRoomScenes.entries.filter(entry=>entry.category===category);if(!entries.length)continue;
    const group=document.createElement('optgroup');group.label=label;
    for(const entry of entries){const option=document.createElement('option');option.value=entry.id;option.textContent=entry.label;group.append(option);}
    $('room-choice').append(group);
  }
  function describeActivity(){const entry=StickRoomScenes.byId[$('room-choice').value];$('room-description').textContent=entry?.description||'';}
  $('room-choice').addEventListener('change',describeActivity);
  $('room-play').addEventListener('click',()=>{
    const entry=StickRoomScenes.byId[$('room-choice').value];if(!entry)return;
    brain.setEnabled(true);brain.notifyUserAction();const result=pet.perform(entry.id);pet.setAutonomous(false);
    $('room-description').textContent=result.reply;consume();save();render();
  });
  describeActivity();
  reduced.addEventListener('change',event=>{if(event.matches){brain.notifyUserAction();pet.setPaused(true);render();}});
  document.addEventListener('visibilitychange',()=>{lastFrame=null;if(document.hidden){brain.notifyUserAction();save();}});
  window.addEventListener('pagehide',event=>{brain.notifyUserAction();save();if(!event.persisted)brain.dispose();});
  window.addEventListener('pageshow',()=>{lastFrame=null;});
  function tick(timestamp){
    const dt=lastFrame===null?0:Math.min(.1,(timestamp-lastFrame)/1000);lastFrame=timestamp;
    if(!document.hidden){pet.update(dt);brain.update(dt);reactive.onTick?.(dt);render();if(pet.state.time-lastSave>5)save();}
    requestAnimationFrame(tick);
  }
  $('talk-send').disabled=true;
  globalThis.StickApp={pet,brain,render,sendMessage,sendLocal,reactive,save,connectMind,storageKey,catalog,get model(){return model},get provider(){return provider}};
  render();save();connectMind();requestAnimationFrame(tick);
})();
