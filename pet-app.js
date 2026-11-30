/* Dos mascotas planas: conversación efímera, objetos compartidos y estado local. */
(function () {
  'use strict';
  const $=id=>document.getElementById(id);
  const storageKey='stick-pair-v1',legacyKey='stick-pet-v1';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let savedPair=null,legacyState=null,storageAvailable=true;
  function readStored(key){
    try {return JSON.parse(localStorage.getItem(key)||'null');}
    catch {return null;}
  }
  const storedPair=readStored(storageKey);
  if(storedPair?.version===1&&Array.isArray(storedPair.pets)&&storedPair.pets.length===2)savedPair=storedPair;
  if(!savedPair)legacyState=readStored(legacyKey);
  const pets=[2005,2011].map((seed,index)=>PetEngine.createPet({seed,animationDurations:CubeSprites.durations,extraAnimations:StickExtras.entries,savedState:savedPair?.pets[index]||(index===0?legacyState:null)}));
  const legacyAutonomy=pets[0].state.autonomous;
  function initializePip(){pets[1].state.curiosity=42;pets[1].state.mood=76;pets[1].state.memory.favoriteAction='read_book';}
  if(!savedPair)initializePip();
  const duo=DuoEngine.createDuo({pets,seed:2026,savedState:savedPair?.duo});
  if(!savedPair)duo.setAutonomous(legacyAutonomy);
  if(reduced.matches)duo.setPaused(true);
  let pet=pets[duo.state.selected],view=savedPair?.view==='solo'?'solo':'together';
  const canvas=$('pet-canvas'),ctx=canvas.getContext('2d');
  const duoCanvas=$('duo-canvas'),duoCtx=duoCanvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;duoCtx.imageSmoothingEnabled=false;
  const habitat=canvas.closest('.habitat');
  const colors={paper:'#cbd7b8',ink:'#303b32',floor:'#9bad88'};
  const chat=[];
  let lastTime=null,lastSave=0,lastUI='',thought='A ver qué descubrimos hoy…',composing=false;
  const touchedAt=[-10,-10];
  const selectedId=()=>duo.state.actors[duo.state.selected].id;
  const messageTarget=()=>$('message-target').value==='selected'?selectedId():$('message-target').value;
  function saveState(){
    try {localStorage.setItem(storageKey,JSON.stringify({version:1,pets:pets.map(value=>value.serialize()),duo:duo.serialize(),view}));storageAvailable=true;}
    catch {storageAvailable=false;}
    lastSave=duo.state.time;
  }
  function addMessage(text,from='pet',name=pet.state.name){
    if(typeof text!=='string'||!text.trim())return;
    const log=$('chat-log'),atBottom=log.scrollTop+log.clientHeight>=log.scrollHeight-40;
    const item=document.createElement('div');item.className=`chat-message from-${from}`;
    const speaker=document.createElement('span');speaker.className='speaker';
    speaker.textContent=from==='user'?'Tú':from==='self'?`${name} · por su cuenta`:name;
    const body=document.createElement('p');body.textContent=text;
    item.append(speaker,body);log.append(item);chat.push(item);
    if(chat.length>40)chat.shift().remove();
    if(atBottom||from==='user')log.scrollTop=log.scrollHeight;
  }
  function consumeEvents(result){
    const events=duo.takeEvents();
    for(const event of events)if(event.text){
      thought=event.text;addMessage(event.text,event.type==='decision'?'self':'pet',event.speaker);
    }
    const replies=result?.replies||(result?.reply?[result]:[]);
    for(const reply of replies)if(reply.reply&&!events.some(event=>event.text===reply.reply&&event.speaker===reply.speaker)){
      thought=reply.reply;addMessage(reply.reply,'pet',reply.speaker);
    }
    if(events.length)saveState();
  }
  function setView(value){
    if(value!=='solo'&&value!=='together')return false;
    if(value==='solo')duo.goHome();
    view=value;saveState();render();return true;
  }
  function selectPet(value){
    if(!duo.select(value))return false;
    pet=pets[duo.state.selected];saveState();render();return true;
  }
  function sendMessage(value,target=messageTarget()){
    if(typeof value!=='string')return null;
    const message=value.trim().slice(0,500);if(!message)return null;
    addMessage(message,'user');
    const result=duo.receive(message,target);
    if(duo.state.interaction)view='together';
    // Las órdenes nombradas cambian el foco para que se vea su resultado.
    const named=message.match(/^(stick|pip)\b/i);
    const recipient=named?.[1]?.toLowerCase()||target;
    if(recipient==='stick'||recipient==='pip'){duo.select(recipient);pet=pets[duo.state.selected];}
    if(pet.state.journey)view='solo';
    consumeEvents(result);saveState();render();
    $('message-input').value='';$('send-message').disabled=true;return result;
  }
  function perform(id){
    const entry=StickExtras.byId[id];if(!entry)return null;
    addMessage(entry.command,'user');const result=duo.perform(id,selectedId());
    if(entry.travel)view='solo';
    consumeEvents(result);saveState();render();return result;
  }
  function interact(kind){
    if(!DuoEngine.interactions[kind])return null;
    view='together';addMessage(DuoEngine.interactions[kind].label,'user');
    const result=duo.interact(kind,duo.state.selected);
    consumeEvents(result);saveState();render();return result;
  }
  function paintBitmap(bitmap,x,y,color){
    ctx.fillStyle=color;
    bitmap.forEach((row,py)=>{for(let px=0;px<row.length;px++)if(row[px]==='1')ctx.fillRect(x+px,y+py,1,1);});
  }
  function drawBlind(height){
    ctx.fillStyle=colors.paper;ctx.fillRect(0,0,96,height);ctx.fillStyle=colors.ink;
    for(let y=0;y<height;y+=3)ctx.fillRect(0,y,96,1);
    if(height>0)ctx.fillRect(0,height-1,96,1);
  }
  function drawPet(){
    const state=pet.state,extra=StickExtras.byId[state.action],variant=selectedId();
    const world=state.world||{column:1,row:2},journey=state.journey;
    const source=journey?.from||world,x=source.column*32,y=source.row*32;
    const looping=state.action==='sleep'||state.action==='motion'||state.action==='idle';
    const index=CubeSprites.frameAt(state.action,state.actionTime,looping);
    const frame=CubeSprites.animations[CubeSprites.resolve(state.action)][index];
    const dark=!state.room.lightsOn||frame.background==='dark';
    ctx.fillStyle=dark?colors.ink:colors.paper;ctx.fillRect(0,0,96,96);
    habitat.dataset.dark=String(dark&&!state.room.blindsClosed);
    habitat.dataset.closed=String(state.room.blindsClosed);
    if(state.room.blindsClosed){drawBlind(96);return;}
    if(!state.room.lightsOn){paintBitmap(CubeActivityData.darkRoomBitmap,x,y,colors.paper);return;}
    if(!dark){
      ctx.fillStyle='#dce4cc';ctx.fillRect(world.column*32,world.row*32,32,32);
      ctx.fillStyle=colors.floor;
      for(let edge=31;edge<96;edge+=32){ctx.fillRect(0,edge,96,1);ctx.fillRect(edge,0,1,96);}
    }
    if(extra){StickExtras.draw(ctx,state.action,state.actionTime,x,y,dark?colors.paper:colors.ink,{variant});return;}
    if(state.action==='motion'){
      const route=StickDrawing.patrol(state.actionTime,state.actionDuration,15,8);
      const p=StickDrawing.painter(ctx,x,y,dark?colors.paper:colors.ink,{variant});
      if(route.walking)p.walk(route.x,10,route.distance,route.facing);
      else p.person(route.x,10,{facing:route.facing});
      return;
    }
    if(state.action==='close_blinds'){
      ctx.fillStyle=colors.ink;ctx.fillRect(x+12,0,1,y);
      const first=CubeSprites.draw(ctx,'close_blinds',0,x,y,1,colors.ink);
      DuoRenderer.decorateOriginal(ctx,first,x,y,colors.ink,variant);
      drawBlind(Math.round(96*Math.max(0,Math.min(1,(index-3)/17))));return;
    }
    ctx.save();ctx.beginPath();ctx.rect(x,y,32,32);ctx.clip();
    CubeSprites.draw(ctx,state.action,index,x,y,1,dark?colors.paper:colors.ink);
    DuoRenderer.decorateOriginal(ctx,frame,x,y,dark?colors.paper:colors.ink,variant);ctx.restore();
    if(!dark&&duo.state.time-touchedAt[duo.state.selected]<1.5)paintBitmap(['01010','11111','11111','01110','00100'],x+23,y+9,colors.ink);
  }
  function updateUI(){
    const state=pet.state,shared=duo.state,interaction=shared.interaction;
    const signature=JSON.stringify([view,shared.selected,shared.paused,shared.autonomous,shared.connected,shared.relationship,interaction?.kind,interaction?.phase,state.action,state.intent,state.actionOrigin,state.room,state.world,Math.round(state.energy),Math.round(state.mood),Math.round(state.social),state.memory.userName,thought,storageAvailable,$('message-target').value]);
    if(signature===lastUI)return;lastUI=signature;
    $('pet-personality').textContent=`${state.name} · ${shared.selected===0?'Curioso y juguetón':'Tranquilo e ingenioso'}`;
    $('pet-thought').textContent=thought;
    $('duo-area').hidden=view!=='together';$('solo-area').hidden=view!=='solo';
    $('view-together').setAttribute('aria-pressed',String(view==='together'));
    $('view-solo').setAttribute('aria-pressed',String(view==='solo'));
    $('select-stick').setAttribute('aria-pressed',String(shared.selected===0));
    $('select-pip').setAttribute('aria-pressed',String(shared.selected===1));
    const label=state.room.blindsClosed?'Detrás de la persiana':!state.room.lightsOn?'Descansando a oscuras':state.action==='idle'?'Mirando a su alrededor':state.action==='sleep'?'Durmiendo tranquilamente':StickExtras.byId[state.action]?.label||CubeSprites.labels[CubeSprites.resolve(state.action)];
    $('pet-action').textContent=shared.paused?'Un momento de calma':interaction&&view==='together'?DuoEngine.interactions[interaction.kind].label:label;
    $('room-label').textContent=`${state.name} · Planta ${3-state.world.row} · Cuadrado ${state.world.column+1}`;
    for(const button of document.querySelectorAll('[data-animation]'))button.setAttribute('aria-pressed',String(button.dataset.animation===state.action));
    for(const button of document.querySelectorAll('[data-interaction]')){
      button.disabled=!shared.connected;button.setAttribute('aria-pressed',String(button.dataset.interaction===interaction?.kind));
    }
    $('duo-status').textContent=!shared.connected?'Cada uno está en su cuadrado.':interaction?({approach:'Se acercan para jugar.',play:DuoEngine.interactions[interaction.kind].label+'.',return:'Cada uno vuelve a casa.'})[interaction.phase]:'La puerta está abierta. Pueden visitarse.';
    const affinity=shared.relationship.affinity;
    $('duo-affinity').textContent=affinity<25?'Se están conociendo':affinity<50?'Ya se tienen confianza':affinity<75?'Buenos amigos':'Compañeros de aventuras';
    $('duo-connection').textContent=shared.connected?'Separar cubos':'Conectar cubos';
    $('pet-origin').textContent=shared.paused?'En pausa':(interaction?.origin||state.actionOrigin)==='self'?'Por su cuenta':state.actionOrigin==='touch'?'Te ha sentido':'Te escuchó';
    $('pet-pause').textContent=shared.paused?'Reanudar':'Pausar';$('pet-pause').setAttribute('aria-pressed',String(shared.paused));
    $('pet-auto').setAttribute('aria-pressed',String(shared.autonomous));
    $('pet-auto').setAttribute('aria-label',shared.autonomous?'Desactivar decisiones propias':'Activar decisiones propias');
    $('selected-name').textContent=`Cómo está ${state.name}`;
    $('library-target').textContent=`Las animaciones se envían a ${state.name}.`;
    $('pet-touch').setAttribute('aria-label',`Saludar a ${state.name}`);$('duo-touch').setAttribute('aria-label',`Saludar a ${state.name}`);
    const recipient=messageTarget();$('message-input').placeholder=recipient==='both'?'Diles algo a los dos…':`Dile algo a ${recipient==='pip'?'Pip':'Stick'}…`;
    for(const field of ['energy','mood','social']){
      const value=Math.round(state[field]);$('need-'+field).value=value;$(field+'-label').textContent=String(value);
    }
    const remembered=state.memory.userName?`${state.name} recuerda que te llamas ${state.memory.userName}. `:'';
    $('memory-note').textContent=remembered+(storageAvailable?'Sus estados se guardan aquí. La conversación no se guarda.':'Los estados duran esta sesión: el navegador no permite guardarlos.');
    canvas.setAttribute('aria-label',`${state.name}: ${label}. ${state.intent}.`);
    duoCanvas.setAttribute('aria-label',`Stick y Pip: ${$('duo-status').textContent}${shared.paused?' En pausa.':''}`);
  }
  function render(){consumeEvents();drawPet();DuoRenderer.draw(duoCtx,duo.state,pets,{selected:duo.state.selected});updateUI();}
  $('chat-form').addEventListener('submit',event=>{
    event.preventDefault();if(composing)return;sendMessage($('message-input').value);$('message-input').focus();
  });
  $('message-input').addEventListener('input',()=>{$('send-message').disabled=!$('message-input').value.trim();});
  $('message-input').addEventListener('compositionstart',()=>{composing=true;});
  $('message-input').addEventListener('compositionend',()=>{composing=false;});
  $('message-target').addEventListener('change',render);
  document.querySelectorAll('[data-message]').forEach(button=>button.addEventListener('click',()=>sendMessage(button.dataset.message)));
  document.querySelectorAll('[data-interaction]').forEach(button=>button.addEventListener('click',()=>interact(button.dataset.interaction)));
  $('view-together').addEventListener('click',()=>setView('together'));$('view-solo').addEventListener('click',()=>setView('solo'));
  $('select-stick').addEventListener('click',()=>selectPet('stick'));$('select-pip').addEventListener('click',()=>selectPet('pip'));
  $('duo-connection').addEventListener('click',()=>{duo.setConnected(!duo.state.connected);saveState();render();});
  $('duo-home').addEventListener('click',()=>{duo.goHome();saveState();render();});
  $('suggest-travel').addEventListener('click',()=>perform('ladder_up'));
  $('suggest-ball').addEventListener('click',()=>perform('ball_bounce'));
  function touch(){const result=duo.touch(duo.state.selected);touchedAt[duo.state.selected]=duo.state.time;consumeEvents(result);saveState();render();}
  $('pet-touch').addEventListener('click',touch);$('duo-touch').addEventListener('click',touch);
  $('pet-pause').addEventListener('click',()=>{duo.setPaused(!duo.state.paused);saveState();render();});
  $('pet-auto').addEventListener('click',()=>{
    duo.setAutonomous(!duo.state.autonomous);
    $('feedback').textContent=duo.state.autonomous?'Stick y Pip vuelven a elegir por su cuenta.':'Stick y Pip esperarán tus mensajes.';saveState();render();
  });
  $('pet-reset').addEventListener('click',()=>{
    duo.reset();initializePip();pet=pets[duo.state.selected];if(reduced.matches)duo.setPaused(true);
    chat.length=0;$('chat-log').replaceChildren();touchedAt.fill(-10);
    thought='¡Empezamos de nuevo! ¿Qué hacemos hoy?';consumeEvents();addMessage(thought,'pet','Ambos');saveState();render();
  });
  reduced.addEventListener('change',event=>{if(event.matches){duo.setPaused(true);render();}});
  document.addEventListener('visibilitychange',()=>{lastTime=null;if(document.hidden)saveState();});
  window.addEventListener('pagehide',saveState);
  function tick(timestamp){
    const dt=lastTime===null?0:Math.min(.1,(timestamp-lastTime)/1000);lastTime=timestamp;
    if(!document.hidden){duo.update(dt,{allowSocial:view==='together'});render();if(duo.state.time-lastSave>5)saveState();}requestAnimationFrame(tick);
  }
  const userName=pet.state.memory.userName;
  thought=userName?`¡Hola otra vez, ${userName}! Hoy somos dos para jugar.`:'¡Hola! Soy Stick y mi vecino es Pip. Prueba a decirnos «pásense la pelota».';
  addMessage(thought,'pet','Stick');$('send-message').disabled=true;saveState();
  // Las miniaturas son estáticas: sólo se anima la escena elegida en el mundo.
  let libraryPage=0,filtered=StickExtras.entries;
  const pageSize=12;
  const normalize=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  for(const [value,label] of Object.entries(StickExtras.categories)){
    const option=document.createElement('option');option.value=value;option.textContent=label;$('animation-category').append(option);
  }
  function drawLibrary(){
    const pages=Math.max(1,Math.ceil(filtered.length/pageSize));libraryPage=Math.min(libraryPage,pages-1);
    $('animation-grid').replaceChildren();
    for(const entry of filtered.slice(libraryPage*pageSize,(libraryPage+1)*pageSize)){
      const button=document.createElement('button');button.type='button';button.className='animation-choice';button.dataset.animation=entry.id;
      button.setAttribute('aria-pressed',String(pet.state.action===entry.id));button.setAttribute('aria-label',`Ver: ${entry.label}. ${entry.description}`);
      const preview=document.createElement('canvas');preview.width=entry.travel?96:64;preview.height=entry.travel?72:48;preview.setAttribute('aria-hidden','true');
      const previewContext=preview.getContext('2d');previewContext.imageSmoothingEnabled=false;
      previewContext.fillStyle='#e4e8d9';previewContext.fillRect(0,0,preview.width,preview.height);
      // Los viajes muestran las dos salas, a la misma escala de píxeles.
      if(entry.travel){
        // Mantener coordenadas nativas evita bordes grises. La fase de salida
        // separa al personaje del marco de las dos puertas.
        const ox=entry.travel.dx<0?48:entry.travel.dx>0?16:32;
        const oy=entry.travel.dy<0?36:entry.travel.dy>0?4:18;
        StickExtras.draw(previewContext,entry.id,entry.duration*.75,ox,oy);
      }else StickExtras.draw(previewContext,entry.id,entry.duration*.35,16,8);
      const label=document.createElement('strong');label.textContent=entry.label;
      const description=document.createElement('span');description.textContent=entry.description;
      button.append(preview,label,description);button.addEventListener('click',()=>{
        perform(entry.id);$(view==='solo'?'pet-touch':'duo-touch').scrollIntoView({block:'center',behavior:'instant'});
      });$('animation-grid').append(button);
    }
    $('animation-count').textContent=`${filtered.length} de 100 animaciones`;
    $('animation-empty').hidden=filtered.length>0;
    $('animation-page').textContent=`${libraryPage+1} / ${pages}`;
    $('animation-prev').disabled=libraryPage===0;$('animation-next').disabled=libraryPage>=pages-1;
  }
  function filterLibrary(){
    const query=normalize($('animation-search').value.trim()),category=$('animation-category').value;
    filtered=StickExtras.entries.filter(entry=>(!category||entry.category===category)&&normalize([entry.label,entry.description,entry.command,...entry.keywords].join(' ')).includes(query));
    libraryPage=0;drawLibrary();
  }
  $('animation-search').addEventListener('input',filterLibrary);$('animation-category').addEventListener('change',filterLibrary);
  $('animation-prev').addEventListener('click',()=>{libraryPage--;drawLibrary();});
  $('animation-next').addEventListener('click',()=>{libraryPage++;drawLibrary();});
  $('surprise-animation').addEventListener('click',()=>{
    const candidates=StickExtras.entries.filter(entry=>!entry.travel||(pet.state.world.column+entry.travel.dx>=0&&pet.state.world.column+entry.travel.dx<3&&pet.state.world.row+entry.travel.dy>=0&&pet.state.world.row+entry.travel.dy<3));
    perform(candidates[Math.floor(Math.random()*candidates.length)].id);$(view==='solo'?'pet-touch':'duo-touch').scrollIntoView({block:'center',behavior:'instant'});
  });
  drawLibrary();
  globalThis.PetApp={get pet(){return pet},pets,duo,get view(){return view},render,sendMessage,perform,interact,selectPet,setView,saveState,storageKey};
  render();requestAnimationFrame(tick);
})();
