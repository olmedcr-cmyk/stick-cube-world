(function () {
  'use strict';
  const sprites=CubeSprites, world=CubeSimulation.createWorld({seed:2005,animationDurations:CubeSprites.durations});
  const $=id=>document.getElementById(id);
  const contexts=[$('screen-0').getContext('2d'),$('screen-1').getContext('2d')];
  const preview=$('sprite-preview').getContext('2d');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let selected='idle', lastTime=null, previewTime=0, activitySignature='';
  if(reduced.matches)world.setPaused(true);
  function announce(message){$('announcement').textContent=message;}
  function syncActivities(){
    const lightsOut=world.rooms.some(room=>!room.lightsOn);
    const closed=world.rooms.every(room=>room.blindsClosed);
    const active=world.actors.find(actor=>CubeActivityData.animations[actor.action]);
    const signature=JSON.stringify([lightsOut,closed,active?.action]);
    if(signature===activitySignature)return;
    activitySignature=signature;
    $('room-light').textContent=lightsOut?'Encender la luz':'Apagar la luz';
    $('room-light').dataset.action=lightsOut?'lights_on':'lights_off';
    $('room-blinds').textContent=closed?'Abrir persiana':'Cerrar persiana';
    $('room-blinds').dataset.action=closed?'open_blinds':'close_blinds';
    document.querySelectorAll('.activity-controls button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.action===active?.action || button.id==='room-blinds' && closed)));
    $('activity-status').textContent=closed?'Persiana cerrada. Pulsa «Abrir persiana» para ver el interior.':lightsOut?'Luces apagadas. Pulsa «Encender la luz» para continuar.':active?sprites.labels[active.action]+'.':'Elige algo que hacer.';
  }
  function syncControls(){
    $('cube-stage').classList.toggle('separated',!world.connected);
    $('connection-status').classList.toggle('disconnected',!world.connected);
    $('status-label').textContent=world.connected?'Conectados · pueden visitarse':'Separados · cada uno en su mundo';
    $('connect').setAttribute('aria-pressed',String(world.connected));
    $('connect').querySelector('span').textContent=world.connected?'Separar cubos':'Conectar cubos';
    $('visit').disabled=!world.connected;
    $('pause').setAttribute('aria-pressed',String(world.paused));
    $('pause').setAttribute('aria-label',world.paused?'Reanudar animación':'Pausar animación');
    $('pause').title=world.paused?'Reanudar animación':'Pausar animación';
    $('pause-icon').innerHTML=world.paused?'<path d="m8 4 11 8-11 8Z"/>':'<path d="M8 5v14M16 5v14"/>';
    $('auto').checked=world.auto;
    $('speed').value=String(world.speed);
    syncActivities();
  }
  function act(action){
    world.setPaused(false);
    if(world.action(action)!==false){
      announce(action==='visit'?'Un personaje va a visitar el otro cubo.':action==='lights_on'?'Luces encendidas.':action==='open_blinds'?'Persiana abierta.':`Animación: ${sprites.labels[sprites.resolve(action)]}.`);
      if(CubeActivityData.animations[action])selectSprite(action);
    }
    syncControls();
  }
  document.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>act(button.dataset.action)));
  $('connect').addEventListener('click',()=>{world.setConnected(!world.connected);syncControls();});
  $('visit').addEventListener('click',()=>act('visit'));
  $('pause').addEventListener('click',()=>{world.setPaused(!world.paused);syncControls();});
  $('reset').addEventListener('click',()=>{world.reset();previewTime=0;syncControls();announce('Personajes reiniciados.');});
  $('auto').addEventListener('change',event=>world.setAuto(event.target.checked));
  $('speed').addEventListener('change',event=>world.setSpeed(Number(event.target.value)));
  $('play-selected').addEventListener('click',()=>{act(selected==='motion'?'walk':selected);document.querySelector('.playground').scrollIntoView({behavior:reduced.matches?'instant':'smooth'});});
  $('shake').addEventListener('click',()=>{act('cube_turn');$('cube-stage').classList.remove('shaking');requestAnimationFrame(()=>$('cube-stage').classList.add('shaking'));});
  $('cube-stage').addEventListener('animationend',()=>$('cube-stage').classList.remove('shaking'));
  function drawBitmap(ctx,bitmap,color){
    ctx.fillStyle=color;
    bitmap?.forEach((row,y)=>{for(let x=0;x<32;x++)if(row[x]==='1')ctx.fillRect(x,y,1,1);});
  }
  function drawScreen(ctx,index){
    const night=world.actors.some(actor=>Math.floor(actor.x/64)===index && sprites.getFrame(actor.action,actor.actionTime,false).background==='dark');
    const sceneActor=world.actors.find(actor=>Math.floor(actor.x/64)===index && sprites.sequences[sprites.resolve(actor.action)].scene);
    ctx.clearRect(0,0,32,32);
    // La persiana es una cubierta del LCD, delante de toda la habitación.
    if(world.rooms[index].blindsClosed){
      drawBitmap(ctx,CubeActivityData.closedBlindsBitmap,'#303b32');
      return;
    }
    if(!world.rooms[index].lightsOn){
      ctx.fillStyle='#303b32';ctx.fillRect(0,0,32,32);
      drawBitmap(ctx,CubeActivityData.darkRoomBitmap,'#cbd7b8');
      return;
    }
    if(night){ctx.fillStyle='#303b32';ctx.fillRect(0,0,32,32);}
    if(sceneActor){
      sprites.draw(ctx,sceneActor.action,sprites.frameAt(sceneActor.action,sceneActor.actionTime,false),0,0,1,night?'#cbd7b8':'#303b32');
      return;
    }
    world.actors.forEach(actor=>{
      if(!world.connected && actor.home!==index)return;
      const moving=actor.action==='walk';
      if(!moving && Math.floor(actor.x/64)!==index)return;
      const frameIndex=sprites.frameAt(actor.action,actor.actionTime,moving);
      let x=Math.round(actor.x/2-index*32-16);
      if(!moving){
        const bitmap=sprites.animations[sprites.resolve(actor.action)][frameIndex].bitmap;
        let left=31,right=0;
        bitmap.forEach(row=>{for(let px=0;px<32;px++)if(row[px]==='1'){left=Math.min(left,px);right=Math.max(right,px);}});
        // Traslación entera para que un gesto ancho conserve todas sus extremidades.
        x=Math.max(-left,Math.min(31-right,x));
      }
      sprites.draw(ctx,actor.action,frameIndex,x,0,moving?actor.facing:1,night?'#cbd7b8':'#303b32');
    });
  }
  function drawOriginal(ctx,name,index,x=0,y=0,transparent=false){
    const frame=sprites.animations[name][index],dark=frame.background==='dark';
    if(dark || !transparent){ctx.fillStyle=dark?'#000':'#fff';ctx.fillRect(x,y,32,32);}
    sprites.draw(ctx,name,index,x,y,1,dark?'#fff':'#000');
  }
  function selectSprite(name){
    selected=name;previewTime=0;
    document.querySelectorAll('.sprite-tabs button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.sprite===name)));
    $('preview-label').textContent=sprites.labels[name];
    const frames=sprites.animations[name],canvas=$('sprite-strip');
    canvas.width=frames.length*sprites.width;canvas.height=sprites.height;
    const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
    frames.forEach((_,i)=>drawOriginal(ctx,name,i,i*sprites.width,0));
    $('strip-labels').replaceChildren(...frames.map((_,i)=>{const span=document.createElement('span');span.textContent=String(i+1).padStart(2,'0');return span;}));
    const nativeGif=!!CubeGifData.animations[name],authored=sprites.sequences[name].kind==='authored';
    $('sprite-info').textContent=`${frames.length} fotogramas · 32 × 32 px · ${authored?'escena creada para el prototipo':nativeGif?'tiempos del GIF':'recortes del PNG'}`;
    $('source-kind').textContent=authored?'ANIMACIÓN NUEVA':nativeGif?'GIF ORIGINAL':'SHEET ORIGINAL';
    const sources={scratch_head:'scratch-head.gif',wake_up:'wake-up.gif',stretch:'stretch.gif',sleep:'sleep.gif'};
    $('source-link').href='assets/reference/'+(sources[name]||'sheet.png');
    $('source-link').hidden=authored;
    $('sprite-strip').setAttribute('aria-label',`${sprites.labels[name]}: ${frames.length} fotogramas`);
  }
  sprites.names.forEach(name=>{const button=document.createElement('button');button.type='button';button.textContent=sprites.labels[name];button.dataset.sprite=name;button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>selectSprite(name));$('sprite-tabs').append(button);});
  function makeAtlas(){
    const canvas=document.createElement('canvas'),count=sprites.names.reduce((n,name)=>n+sprites.animations[name].length,0);canvas.width=8*32;canvas.height=Math.ceil(count/8)*32;
    const ctx=canvas.getContext('2d');let cell=0;sprites.names.forEach(name=>sprites.animations[name].forEach((_,index)=>{drawOriginal(ctx,name,index,(cell%8)*32,Math.floor(cell/8)*32,true);cell++;}));return canvas;
  }
  function atlasMetadata(){
    let cell=0;const animations={};
    sprites.names.forEach(name=>{const seq=sprites.sequences[name];animations[name]={label:seq.label,kind:seq.kind==='authored'?'authored':'extracted',sourceFormat:seq.kind==='authored'?'code':seq.kind==='sheet'?'png':'gif',scene:!!seq.scene,loop:seq.loop!==false,source:seq.source,timing:seq.timing||'Duraciones originales del GIF.',alignment:seq.alignment||'Lienzo original de 32 × 32, sin desplazar.',frames:seq.frames.map(frame=>{const current=cell++;return {...frame,x:(current%8)*32,y:Math.floor(current/8)*32,width:32,height:32};})};});
    return {version:2,provenance:sprites.provenance,frameWidth:32,frameHeight:32,atlasWidth:256,atlasHeight:Math.ceil(cell/8)*32,frameCount:cell,animations};
  }
  function download(blob,filename){if(!blob){announce('No se pudo generar el archivo. Vuelve a intentarlo.');return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);announce(`Archivo preparado: ${filename}`);}
  $('download-png').addEventListener('click',()=>makeAtlas().toBlob(blob=>download(blob,'cube-world-stickman.png'),'image/png'));
  $('download-json').addEventListener('click',()=>download(new Blob([JSON.stringify(atlasMetadata(),null,2)],{type:'application/json'}),'cube-world-stickman.json'));
  document.addEventListener('visibilitychange',()=>{lastTime=null;});
  function tick(timestamp){
    const dt=lastTime===null?0:Math.min((timestamp-lastTime)/1000,.1);lastTime=timestamp;
    if(!document.hidden){world.update(dt);if(!world.paused)previewTime+=dt*world.speed;contexts.forEach(drawScreen);drawOriginal(preview,selected,sprites.frameAt(selected,previewTime,sprites.sequences[selected].loop!==false));syncActivities();}
    requestAnimationFrame(tick);
  }
  // API de inspección local y exportación; no realiza peticiones ni almacena datos.
  globalThis.CubeApp={world,makeAtlas,atlasMetadata,selectSprite,drawOriginal,drawScreen};
  world.action('bike');syncControls();selectSprite('bike');requestAnimationFrame(tick);
})();
