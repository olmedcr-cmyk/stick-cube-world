'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const PetEngine=require('../pet-engine.js');
const DailyBrain=require('../daily-brain.js');
const root=path.resolve(__dirname,'..'),context=vm.createContext({});
for(const file of ['sheet-data.js','assets/imported/gif-data.js','activities.js','sprites.js','stick-drawing.js','extra-scenes-a.js','extra-scenes-b.js','extra-animations.js','room-scenes-play.js','room-scenes-space.js','room-scene-xylophone.js','room-animations.js','single-renderer.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
const entries=context.StickRoomScenes.entries;
const catalog=[...entries,...context.StickExtras.entries.filter(entry=>!entry.travel&&!context.StickRoomScenes.byId[entry.id])];
const original=JSON.stringify([context.CubeSheetData,context.CubeGifData,context.CubeActivityData]);
const plain=value=>JSON.parse(JSON.stringify(value));
class Pixels{
  constructor(){this.fillStyle='';this.imageSmoothingEnabled=true;this.stack=[];this.pixels=new Map();this.calls=[];}
  save(){this.stack.push(this.fillStyle);}
  restore(){this.fillStyle=this.stack.pop();}
  beginPath(){}
  rect(){}
  clip(){} // Intencional: el recorte no oculta coordenadas incorrectas.
  fillRect(x,y,w,h){
    assert.ok([x,y,w,h].every(Number.isFinite),'coordenadas finitas');
    assert.ok([x,y,w,h].every(Number.isInteger),'píxeles enteros');
    assert.ok(w>=0&&h>=0,'tamaños no negativos');
    assert.ok(x>=0&&y>=0&&x+w<=48&&y+h<=48,`fuera del cuadrado: ${[x,y,w,h]}`);
    this.calls.push([x,y,w,h,this.fillStyle]);
    for(let py=y;py<y+h;py++)for(let px=x;px<x+w;px++)this.pixels.set(`${px},${py}`,this.fillStyle);
  }
  at(x,y){return this.pixels.get(`${x},${y}`);}
  hash(){return crypto.createHash('sha256').update(JSON.stringify([...this.pixels].sort())).digest('hex');}
}
const fresh=()=>PetEngine.createPet({extraAnimations:catalog,animationDurations:context.CubeSprites.durations,seed:2005});
function advance(pet,seconds){for(let left=seconds;left>1e-8;){const dt=Math.min(.1,left);pet.update(dt);left-=dt;}}
function drawEntry(entry,time){const pixels=new Pixels();const painter=context.StickDrawing.painter(pixels,-8,-16);entry.draw(painter,time,Math.max(0,Math.min(1,time/entry.duration)));return pixels;}
function render(action='idle',time=0,options={}){const state={action,actionTime:time,actionDuration:options.duration||2.4,room:{lightsOn:true,blindsClosed:false,...options.room}};const pixels=new Pixels(),before=JSON.stringify(state);const report=context.SingleRenderer.draw(pixels,state);assert.equal(JSON.stringify(state),before,'el dibujo no altera el motor');assert.equal(pixels.stack.length,0);return {pixels,report};}

test('las 19 escenas se piden por su frase y completan sin viajes ni cambios persistentes del cuarto',()=>{
  assert.equal(entries.length,19);assert.equal(new Set(entries.map(entry=>entry.id)).size,19);
  for(const entry of entries){
    assert.ok(entry.duration>0&&entry.duration<=15,entry.id);assert.equal(entry.travel,undefined);
    const pet=fresh();pet.setAutonomous(false);const world=plain(pet.state.world);
    const reply=pet.receive(entry.command);assert.equal(reply.recognized,true,entry.command);assert.equal(pet.state.action,entry.id,entry.command);
    assert.equal(pet.state.actionDuration,entry.duration,entry.id);advance(pet,entry.duration+.1);
    assert.equal(pet.state.action,'idle',entry.id);assert.deepEqual(plain(pet.state.world),world);assert.deepEqual(plain(pet.state.room),{lightsOn:true,blindsClosed:false});assert.equal(pet.state.journey,null);
  }
  // Las frases breves eligen la escena del cuarto antes que una antigua con
  // la misma palabra, y «stretching» no queda oculto por «haz ejercicio».
  for(const [command,id] of [['batería','drum_kit'],['haz ejercicio de stretching','wall_stretch'],['juega con una pelota','ball_bounce'],['tócate la cabeza','scratch_head']]){
    const pet=fresh();pet.receive(command);assert.equal(pet.state.action,id,command);
  }
});

test('todos los fotogramas nativos caben sin recorte, cambian de pose y cada secuencia es distinta',()=>{
  const sequenceHashes=[];let samples=0;
  for(const entry of entries){
    const hashes=[];
    for(let frame=0;frame<=Math.ceil(entry.duration*8);frame++){
      const time=Math.min(entry.duration,frame/8);
      try{const pixels=drawEntry(entry,time);hashes.push(pixels.hash());assert.ok(pixels.pixels.size>20,'escena visible');}
      catch(error){error.message=`${entry.id} @ ${time}: ${error.message}`;throw error;}
      samples++;
    }
    assert.ok(new Set(hashes).size>=6,`${entry.id}: movimiento real en la secuencia`);
    sequenceHashes.push(crypto.createHash('sha256').update(hashes.join(',')).digest('hex'));
  }
  assert.equal(new Set(sequenceHashes).size,19);assert.ok(samples>1000);
  assert.equal(JSON.stringify([context.CubeSheetData,context.CubeGifData,context.CubeActivityData]),original,'las fuentes no cambian');
});

test('el reposo y el caminar apoyan en el borde inferior sin plataforma dibujada',()=>{
  const idle=render();assert.ok([...idle.pixels.pixels].some(([key,value])=>key.endsWith(',47')&&value==='#303b32'),'el sprite llega hasta la última fila');
  assert.ok(!idle.pixels.calls.some(call=>call[4]==='#9bad88'),'no existe la línea de suelo antigua');
  assert.equal(idle.pixels.at(0,47),'#cbd7b8');assert.equal(idle.pixels.at(47,47),'#cbd7b8');
  const source=context.CubeSprites.animations.idle[0].bitmap;assert.equal([...idle.pixels.pixels.values()].filter(color=>color==='#303b32').length,source.join('').split('1').length-1,'el sprite conserva todos sus píxeles sin escalar ni recortar');
  const contacts=new Map();let active=0,lifted=0;
  for(let frame=0;frame<=96;frame++){
    const {pixels,report}=render('motion',frame/40);
    assert.ok(!pixels.calls.some(call=>call[4]==='#9bad88'));
    if(!report.gait)continue;active++;
    assert.ok(report.gait.feet.some(foot=>foot.planted));
    for(const [index,foot]of report.gait.feet.entries()){
      assert.ok(foot.y<=47&&foot.y>=44,'los pies no cruzan el borde');
      if(!foot.planted){if(foot.y<46)lifted++;continue;}
      assert.equal(foot.y,47,'el apoyo toca la última fila');
      const key=report.gait.pose.facing+':'+index+':'+foot.cycle;
      if(contacts.has(key))assert.ok(Math.abs(contacts.get(key)-foot.x)<1e-6,'el apoyo no patina');else contacts.set(key,foot.x);
    }
  }
  assert.ok(active>40&&lifted>10);
});

test('el renderer integra las 19 escenas sin cambiar sus fuentes ni su estado',()=>{
  for(const entry of entries)for(const q of [0,.25,.5,.75,1]){
    const {pixels,report}=render(entry.id,entry.duration*q,{duration:entry.duration});
    assert.equal(report.width,48);assert.equal(report.height,48);assert.ok(pixels.calls.length>20,entry.id);
    assert.equal(pixels.imageSmoothingEnabled,false);
  }
  assert.equal(JSON.stringify([context.CubeSheetData,context.CubeGifData,context.CubeActivityData]),original);
});

test('la persiana tapa el cuadro completo y dormir conserva su polaridad oscura',()=>{
  const {pixels}=render('idle',0,{room:{blindsClosed:true}});
  for(let y=0;y<48;y++)for(let x=0;x<48;x++)assert.equal(pixels.at(x,y),y%3===0||y===47?'#303b32':'#cbd7b8');
  const sleep=render('sleep',1);assert.equal(sleep.report.dark,true);assert.equal(sleep.pixels.at(0,0),'#303b32');
  assert.ok([...sleep.pixels.pixels.values()].some(color=>color==='#cbd7b8'));
});

test('pausa e interrupción detienen las visitas y no dejan al segundo personaje ni objetos',()=>{
  for(const id of ['ceiling_neighbor','room_greeting','room_ball_pair']){
    const pet=fresh();pet.setAutonomous(false);pet.perform(id);advance(pet,3);pet.setPaused(true);
    const state=pet.snapshot(),before=new Pixels();context.SingleRenderer.draw(before,pet.state);advance(pet,3);
    const after=new Pixels();context.SingleRenderer.draw(after,pet.state);assert.deepEqual(pet.snapshot(),state);assert.equal(after.hash(),before.hash());
    pet.perform('scratch_head');assert.equal(pet.state.action,'scratch_head');assert.equal(pet.state.paused,false);
    const actual=new Pixels();context.SingleRenderer.draw(actual,pet.state);const expected=render('scratch_head').pixels;assert.equal(actual.hash(),expected.hash(),'la escena saliente no deja objetos');
  }
});

test('las rutinas pueden escoger las nuevas acciones respetando energía, noche y prioridad manual',()=>{
  const pet=fresh();const brain=DailyBrain.createBrain({pet,catalog,now:()=>new Date(2026,10,5,15),seed:64});
  const allowed=new Set(brain.getContext().allowedActions.map(entry=>entry.id));for(const entry of entries)assert.ok(allowed.has(entry.id),entry.id);
  const before=pet.state.memory.interactions;
  for(const entry of entries){assert.equal(pet.decide(entry.id,'Voy a probar esta actividad.'),true,entry.id);advance(pet,entry.duration+.1);}
  assert.equal(pet.state.memory.interactions,before,'una decisión propia no simula mensajes');
  pet.state.energy=15;assert.ok(brain.getContext().allowedActions.every(entry=>['sleep','sit','stretch','read_book'].includes(entry.id)));
  brain.notifyUserAction();pet.receive('haz de DJ');const action=pet.state.action;assert.equal(action,'dj_set');for(let n=0;n<20;n++){pet.update(.1);brain.update(.1);}assert.equal(pet.state.action,action);assert.ok(brain.snapshot().manualHoldIn>0);brain.dispose();
});


test('las pelotas contactan con los límites reales y vuelven hacia dentro',()=>{
  for(const [id,axis,boundary]of[['ball_bounce',1,47],['wall_ball',0,47]]){
    const entry=context.StickRoomScenes.byId[id],centres=[];
    for(let frame=0;frame<=Math.ceil(entry.duration*8);frame++){
      const time=Math.min(entry.duration,frame/8),pixels=new Pixels(),p=context.StickDrawing.painter(pixels,-8,-16),circle=p.circle;
      p.circle=(x,y,r)=>{if(r===3)centres.push([x-8,y-16,r]);return circle(x,y,r);};entry.draw(p,time,time/entry.duration);
    }
    assert.ok(centres.length>10,id);assert.ok(centres.some(point=>Math.round(point[axis]+point[2])===boundary),`${id}: contacto exacto con borde`);
    const coordinates=centres.map(point=>point[axis]);assert.ok(Math.max(...coordinates)-Math.min(...coordinates)>8,`${id}: recorrido real`);
    assert.ok(coordinates.some((value,index)=>index>0&&index<coordinates.length-1&&value>coordinates[index-1]&&value>=coordinates[index+1]),`${id}: invierte el recorrido`);
  }
});

test('el xilófono alterna contactos visibles con sus seis láminas y levanta las mazas entre golpes',()=>{
  const entry=context.StickRoomScenes.byId.xylophone,contacts=[],poses=[];
  for(let tick=0;tick<entry.duration*8;tick++){
    const pixels=new Pixels(),p=context.StickDrawing.painter(pixels,-8,-16),fill=p.fill,bars=[],heads=[];
    p.fill=(x,y,w,h)=>{if(w===3)bars.push({x,y,w,h});if(w===2&&h===2)heads.push({x,y,w,h});return fill(x,y,w,h);};
    entry.draw(p,tick/8,tick/(entry.duration*8));
    assert.equal(bars.length,6);assert.equal(heads.length,2);
    const hits=[];
    heads.forEach((head,hand)=>{for(const bar of bars)if(head.y+head.h-1===bar.y&&head.x<bar.x+bar.w&&head.x+head.w>bar.x)hits.push({tick,hand,bar:bar.x});});
    assert.ok(hits.length<=1,'las dos manos no golpean a la vez');contacts.push(...hits);poses.push({bars,heads});
  }
  assert.ok(contacts.length>=12,'los golpes aparecen en fotogramas visibles');
  assert.equal(new Set(contacts.map(hit=>hit.bar)).size,6,'recorre todas las láminas');
  for(let i=0;i<contacts.length;i++){
    const hit=contacts[i],after=poses[hit.tick+1];
    if(i){assert.notEqual(hit.hand,contacts[i-1].hand,'alterna las manos');assert.equal(hit.tick-contacts[i-1].tick,4,'mantiene el pulso');}
    if(after){const bar=after.bars.find(bar=>bar.x===hit.bar),head=after.heads[hit.hand];assert.ok(head.y+head.h-1<bar.y-2,'la maza se separa tras el contacto');}
  }
});

test('el xilófono conserva las proporciones de brazos, mazas y cuerpo durante toda la melodía',()=>{
  const entry=context.StickRoomScenes.byId.xylophone,lengths=[],mallets=[];
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(let tick=0;tick<entry.duration*8;tick++){
    const pixels=new Pixels(),p=context.StickDrawing.painter(pixels,-8,-16),person=p.person,fill=p.fill,heads=[];let body;
    p.person=(cx,top,pose)=>{body={cx,top,pose};return person(cx,top,pose);};
    p.fill=(x,y,w,h)=>{if(w===2&&h===2)heads.push([x+1,y+1]);return fill(x,y,w,h);};
    entry.draw(p,tick/8,tick/(entry.duration*8));
    assert.deepEqual([body.cx,body.top],[31,43],'la cabeza y el torso no se desplazan para alcanzar las notas');
    for(const [index,side,name] of [[0,-1,'leftArm'],[1,1,'rightArm']]){
      const shoulder=[body.cx+side*2,body.top+6],[elbow,hand]=body.pose[name];
      const segments=[distance(shoulder,elbow),distance(elbow,hand)];lengths.push(...segments);
      assert.ok(segments.every(length=>length>=3&&length<=4),'brazos cortos, dentro de las proporciones de Stick');
      assert.ok(side*(hand[0]-body.cx)>2,'las manos no atraviesan el torso');
      mallets.push(distance(hand,heads[index]));
    }
    for(const name of ['leftLeg','rightLeg'])assert.equal(body.pose[name][1][1],63,'pies apoyados en el borde');
  }
  assert.ok(Math.max(...lengths)-Math.min(...lengths)<1e-8,'ningún segmento se alarga al cambiar de nota o de mano');
  assert.ok(Math.max(...mallets)-Math.min(...mallets)<1e-8,'las mazas giran y se desplazan como objetos rígidos');
  assert.ok(mallets.every(length=>length>=5&&length<=7),'las mazas mantienen una escala legible');
});

test('el modelo recibe escenas del cuarto dentro de sus 24 opciones, sin datos personales',async()=>{
  const pet=fresh();pet.state.memory.userName='Dato privado';let received;
  const brain=DailyBrain.createBrain({pet,catalog,now:()=>new Date(2026,10,5,15),provider:{decide:async value=>{received=value;const action=value.allowedActions.find(entry=>entries.some(scene=>scene.id===entry.id)).id;return{action,thought:'Voy a jugar en mi rincón.'};}}});
  for(let n=0;n<22;n++){pet.update(.1);brain.update(.1);}await new Promise(resolve=>setImmediate(resolve));
  assert.ok(received.allowedActions.length<=24);assert.ok(received.allowedActions.some(entry=>entries.some(scene=>scene.id===entry.id)));
  assert.equal(new Set(received.allowedActions.map(entry=>entry.id)).size,received.allowedActions.length);assert.ok(!JSON.stringify(received).includes('Dato privado'));assert.equal(brain.snapshot().lastSource,'local-llm');
  assert.ok(entries.some(entry=>entry.id===pet.state.action));brain.dispose();
});
