'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {catalog,travel}=require('./reactive-helpers.cjs');
const ReactiveAgent=require('../reactive-agent.js');

const ids=['juggle','bike','sit','wake_up'];
const zero={mood:0,social:0,energy:0,curiosity:0};

test('una reacción válida se devuelve saneada',()=>{
  assert.deepEqual(ReactiveAgent.validateReaction({emotion:'alegre',actions:['juggle','bike'],needs:{mood:5,social:-3},extra:'x'},ids),
    {emotion:'alegre',actions:['juggle','bike'],needs:{mood:5,social:-3,energy:0,curiosity:0}});
});
test('se rechazan ids fuera de la lista, emociones inventadas y recuentos imposibles',()=>{
  const v=ReactiveAgent.validateReaction;
  assert.equal(v({emotion:'alegre',actions:['fly'],needs:{}},ids),null);
  assert.equal(v({emotion:'eufórico',actions:['juggle'],needs:{}},ids),null);
  assert.equal(v({emotion:'alegre',actions:[],needs:{}},ids),null);
  assert.equal(v({emotion:'alegre',actions:['juggle','bike','sit','wake_up'],needs:{}},ids),null);
  assert.equal(v({emotion:'alegre',actions:'juggle'},ids),null);
  assert.equal(v(null,ids),null);
  assert.equal(v('{"emotion":"alegre"}',ids),null);
  assert.equal(v({emotion:'alegre',actions:['juggle']},null),null);
});
test('los cambios de necesidades se acotan a ±15 y lo no numérico vale cero',()=>{
  const r=ReactiveAgent.validateReaction({emotion:'triste',actions:['sit'],needs:{mood:99,social:-99,energy:'x',curiosity:NaN}},ids);
  assert.deepEqual(r.needs,{mood:15,social:-15,energy:0,curiosity:0});
  assert.deepEqual(ReactiveAgent.validateReaction({emotion:'triste',actions:['sit']},ids).needs,zero);
  assert.deepEqual(ReactiveAgent.validateReaction({emotion:'triste',actions:['sit'],needs:{mood:4.6}},ids).needs.mood,5);
});
test('las frases de control se quedan en local',()=>{
  for(const text of ['para','Para, por favor','no hagas nada','No te muevas.','sigue jugando','continúa','me llamo Ana','Me gusta la bici','me encantan los malabares','quieto','decide tú'])
    assert.equal(ReactiveAgent.isControl(text),true,text);
  for(const text of ['hoy estoy fatal','para qué sirve esto','¿te gusta la música?','no sé qué hacer','',null])
    assert.equal(ReactiveAgent.isControl(text),false,String(text));
});
test('la lista permitida cubre portada y órdenes directas, sin viajes ni repetidos',()=>{
  const allowed=ReactiveAgent.allowedActions([...catalog,...travel,{id:'BAD ID',label:'x'},{id:'juggle',label:'otra'}]);
  const list=allowed.map(entry=>entry.id);
  for(const id of ['wake_up','lights_on','open_blinds','sleep','juggle','scratch_head','mad',catalog[0].id])assert.ok(list.includes(id),id);
  for(const entry of travel)assert.ok(!list.includes(entry.id),entry.id);
  assert.ok(!list.includes('BAD ID'));assert.ok(!list.includes('idle'));assert.ok(!list.includes('ready_sleep'));
  assert.equal(new Set(list).size,list.length);
  for(const entry of allowed){assert.match(entry.id,/^[a-z][a-z0-9_]{0,63}$/);assert.ok(entry.label&&entry.label.length<=80);}
});
test('el contexto lleva hora, periodo, estado del cuarto e historia de ocho turnos',()=>{
  const state={action:'ready_sleep',energy:40.4,mood:200,social:-5,curiosity:'x',room:{lightsOn:false,blindsClosed:true}};
  const history=Array.from({length:12},(_,i)=>({said:'m'+i,emotion:'alegre',actions:['sit']}));
  const allowed=[{id:'sit',label:'Sentarse'}];
  const c=ReactiveAgent.buildContext({state,date:new Date(2026,10,26,22,0),allowed,history,said:'hola'});
  assert.equal(c.period,'night');assert.equal(c.hour,22);assert.equal(c.minute,0);
  assert.deepEqual(c.needs,{energy:40,mood:100,social:0,curiosity:50});
  assert.equal(c.asleep,true);assert.equal(c.lightsOn,false);assert.equal(c.blindsClosed,true);
  assert.equal(c.history.length,8);assert.equal(c.history[7].said,'m11');
  assert.equal(c.said,'hola');assert.deepEqual(c.allowedActions,allowed);assert.equal(c.currentAction,'ready_sleep');
  const period=(h,m)=>ReactiveAgent.buildContext({state,date:new Date(2026,10,26,h,m),allowed,history:[],said:'x'}).period;
  assert.equal(period(5,59),'night');assert.equal(period(6,0),'morning');assert.equal(period(11,0),'day');assert.equal(period(18,0),'evening');
  assert.equal(ReactiveAgent.buildContext({state,date:new Date(2026,10,26,12,0),allowed,history:[],said:'x'.repeat(900)}).said.length,500);
});
test('cada símbolo es un bitmap de 5 × 5',()=>{
  const ok=rows=>Array.isArray(rows)&&rows.length===5&&rows.every(row=>/^[01]{5}$/.test(row));
  assert.equal(ReactiveAgent.EMOTIONS.length,9);
  for(const emotion of ReactiveAgent.EMOTIONS)assert.ok(ok(ReactiveAgent.emotes[emotion]),emotion);
  assert.ok(ok(ReactiveAgent.emotes.escuchando));
  assert.equal(ReactiveAgent.emotes.pensando.length,3);
  for(const frame of ReactiveAgent.emotes.pensando)assert.ok(ok(frame));
});

// ---- Máquina de estados ----
const {createPet,deferred,flush}=require('./reactive-helpers.cjs');
function setup(options={}){
  const pet=createPet(),calls={react:[],listen:[],hold:0};
  const brain={notifyUserAction(){calls.hold++;}};
  const transport={
    react(context,{signal}){const d=deferred();calls.react.push({context,signal,...d});return d.promise;},
    listen(audio,{signal}){const d=deferred();calls.listen.push({audio,signal,...d});return d.promise;}
  };
  const agent=ReactiveAgent.createAgent({pet,brain,catalog,transport,now:()=>new Date(2026,10,26,14,0),...options});
  const tick=seconds=>{for(let rest=seconds;rest>1e-8;){const dt=Math.min(.1,rest);pet.update(dt);agent.update(dt);rest-=dt;}};
  return {pet,agent,calls,tick};
}
const fail=code=>Object.assign(new Error(code),{code});
const good={emotion:'alegre',actions:['juggle','bike'],needs:{mood:10,social:5,energy:-4,curiosity:0}};

test('enact ejecuta sin contar como caricia y admite luz y persiana',()=>{
  const pet=createPet(),social=pet.state.social,interactions=pet.state.memory.interactions;
  assert.equal(pet.enact('juggle').recognized,true);
  assert.equal(pet.state.action,'juggle');assert.equal(pet.state.social,social);assert.equal(pet.state.memory.interactions,interactions);
  pet.state.room.lightsOn=false;pet.state.room.blindsClosed=true;
  pet.enact('lights_on');pet.enact('open_blinds');
  assert.equal(pet.state.room.lightsOn,true);assert.equal(pet.state.room.blindsClosed,false);
  assert.equal(pet.enact('nope').recognized,false);assert.equal(pet.enact(null).recognized,false);
});
test('un mensaje normal pasa por pensando y reaccionando y aplica las necesidades una vez',async()=>{
  const {pet,agent,calls,tick}=setup();
  pet.state.mood=50;pet.state.social=98;pet.state.energy=2;
  const sent=agent.send('hoy estoy fatal');
  assert.equal(agent.snapshot().phase,'thinking');assert.equal(pet.state.action,'scratch_head');
  assert.deepEqual(agent.overlay().emote,ReactiveAgent.emotes.pensando[0]);
  assert.equal(calls.react.length,1);assert.equal(calls.react[0].context.said,'hoy estoy fatal');
  assert.ok(calls.react[0].context.allowedActions.some(entry=>entry.id==='juggle'));
  calls.react[0].resolve(good);
  const outcome=await sent;
  assert.equal(outcome.source,'cloud');assert.deepEqual(outcome.reaction.actions,['juggle','bike']);
  assert.equal(agent.snapshot().phase,'reacting');assert.equal(pet.state.action,'juggle');
  assert.equal(pet.state.mood,60);assert.equal(pet.state.social,100);assert.equal(pet.state.energy,0);
  assert.deepEqual(agent.overlay().emote,ReactiveAgent.emotes.alegre);
  tick(4.2);assert.equal(pet.state.action,'bike');assert.equal(agent.snapshot().phase,'reacting');
  tick(4.2);assert.equal(agent.snapshot().phase,'idle');
  assert.deepEqual(agent.overlay().emote,ReactiveAgent.emotes.alegre);
  tick(1.6);assert.equal(agent.overlay(),null);
  assert.deepEqual(agent.history(),[{said:'hoy estoy fatal',emotion:'alegre',actions:['juggle','bike']}]);
  assert.equal(agent.snapshot().lastSource,'cloud');assert.equal(agent.snapshot().lastError,null);
});
test('las frases de control y el agente apagado no tocan la nube',async()=>{
  const {pet,agent,calls}=setup();
  const a=await agent.send('para');
  assert.equal(a.source,'control');assert.equal(pet.state.paused,true);
  agent.setEnabled(false);
  const b=await agent.send('haz malabares');
  assert.equal(b.source,'local');assert.equal(pet.state.action,'juggle');assert.ok(b.reply);
  assert.equal(calls.react.length,0);assert.equal(agent.snapshot().phase,'idle');
});
test('«me gusta» que el motor no reconoce sí llega al modelo',async()=>{
  const {agent,calls}=setup();
  const sent=agent.send('me gusta verte contento');
  assert.equal(calls.react.length,1);
  calls.react[0].resolve(good);assert.equal((await sent).source,'cloud');
});
test('un fallo de la nube cae al repertorio local y no deja a Stick pensando',async()=>{
  for(const code of ['limit','offline']){
    const {pet,agent,calls}=setup();
    const sent=agent.send('haz malabares');
    calls.react[0].reject(fail(code));
    const outcome=await sent;
    assert.equal(outcome.source,'local');assert.equal(outcome.error,code);
    assert.equal(agent.snapshot().phase,'idle');assert.equal(agent.snapshot().lastError,code);
    assert.equal(pet.state.action,'juggle');assert.equal(agent.history().length,0);
  }
});
test('una reacción inválida o tardía también cae a local',async()=>{
  const first=setup();
  const sent=first.agent.send('hola');
  first.calls.react[0].resolve({emotion:'alegre',actions:['volar']});
  const outcome=await sent;
  assert.equal(outcome.source,'local');assert.equal(outcome.error,'invalid');assert.equal(first.pet.state.action,'idle2');
  const slow=setup({timeoutMs:20});
  const late=await slow.agent.send('hola');
  assert.equal(late.source,'local');assert.equal(late.error,'timeout');
  assert.equal(slow.calls.react[0].signal.aborted,true);
  slow.calls.react[0].resolve(good);await flush();
  assert.equal(slow.agent.snapshot().phase,'idle');assert.notEqual(slow.pet.state.action,'juggle');
});
test('un mensaje nuevo cancela al anterior y su respuesta tardía no se aplica',async()=>{
  const {pet,agent,calls}=setup();
  const one=agent.send('primero'),two=agent.send('segundo');
  assert.equal(calls.react[0].signal.aborted,true);
  calls.react[1].resolve({emotion:'curioso',actions:['sit'],needs:{}});
  assert.equal((await two).source,'cloud');assert.equal(pet.state.action,'sit');
  calls.react[0].resolve(good);
  assert.equal((await one).source,'cancelled');
  assert.equal(pet.state.action,'sit');assert.equal(agent.history().length,1);assert.equal(agent.history()[0].said,'segundo');
});
test('un mensaje durante la reacción vacía la cola',async()=>{
  const {pet,agent,calls,tick}=setup();
  const sent=agent.send('uno');calls.react[0].resolve(good);await sent;
  const next=agent.send('dos');
  assert.deepEqual(agent.snapshot().queue,[]);
  calls.react[1].resolve({emotion:'curioso',actions:['sit'],needs:{}});await next;
  tick(8);assert.notEqual(pet.state.action,'bike');assert.equal(agent.snapshot().phase,'idle');
});
test('dormido: no se rasca la cabeza, salta lo que el motor rechaza y despierta si se le pide',async()=>{
  const {pet,agent,calls,tick}=setup();
  pet.enact('sleep');tick(1);assert.equal(pet.state.action,'sleep');
  const sent=agent.send('juega conmigo');
  assert.equal(pet.state.action,'sleep');assert.equal(calls.react[0].context.asleep,true);
  calls.react[0].resolve({emotion:'sonoliento',actions:['juggle','bike'],needs:{}});await sent;
  assert.equal(pet.state.action,'sleep');
  tick(1);assert.equal(agent.snapshot().phase,'idle');
  const wake=agent.send('despierta dormilón');
  calls.react[1].resolve({emotion:'alegre',actions:['wake_up','juggle'],needs:{}});await wake;
  assert.equal(pet.state.action,'wake_up');tick(4);assert.equal(pet.state.action,'juggle');
});
test('dormir termina la cola y las órdenes de luz no la bloquean',async()=>{
  const {pet,agent,calls,tick}=setup();
  pet.state.room.lightsOn=false;
  const sent=agent.send('enciende y a dormir');
  assert.equal(pet.state.action,'idle');
  calls.react[0].resolve({emotion:'sonoliento',actions:['lights_on','sleep','juggle'],needs:{}});await sent;
  assert.equal(pet.state.room.lightsOn,true);
  tick(2);assert.equal(pet.state.action,'sleep');assert.equal(agent.snapshot().phase,'idle');assert.deepEqual(agent.snapshot().queue,[]);
});
test('mientras trabaja retiene la autonomía como mucho cada cinco segundos',async()=>{
  const {agent,calls,tick}=setup();
  agent.send('hola').catch(()=>{});
  assert.equal(calls.hold,1);tick(4);assert.equal(calls.hold,1);tick(1.2);assert.equal(calls.hold,2);
  agent.cancel();tick(12);assert.equal(calls.hold,2);assert.equal(agent.snapshot().phase,'idle');
});
test('escuchar: símbolo, quietud, transcripción y continuación como texto',async()=>{
  const {pet,agent,calls}=setup();
  pet.enact('juggle');
  assert.equal(agent.startListening(),true);
  assert.equal(agent.snapshot().phase,'listening');assert.equal(pet.state.action,'idle');
  assert.deepEqual(agent.overlay().emote,ReactiveAgent.emotes.escuchando);
  const audio={size:9};
  const done=agent.stopListening(audio);
  assert.equal(agent.snapshot().phase,'thinking');assert.equal(calls.listen[0].audio,audio);
  calls.listen[0].resolve({text:'  qué tal el día  '});await flush();
  assert.equal(agent.snapshot().heard,'qué tal el día');
  assert.equal(calls.react[0].context.said,'qué tal el día');
  calls.react[0].resolve(good);
  assert.equal((await done).source,'cloud');
});
test('audio vacío o silencio: gesto de confusión sin llamar al modelo',async()=>{
  const {agent,calls,tick}=setup();
  agent.startListening();
  const none=await agent.stopListening(null);
  assert.equal(none.source,'empty');assert.equal(calls.listen.length,0);
  assert.deepEqual(agent.overlay().emote,ReactiveAgent.emotes.confundido);
  tick(1.6);assert.equal(agent.overlay(),null);
  agent.startListening();
  const silent=agent.stopListening({size:3});calls.listen[0].resolve({text:'   '});
  assert.equal((await silent).source,'empty');
  agent.startListening();
  const broken=agent.stopListening({size:3});calls.listen[1].reject(fail('offline'));
  const outcome=await broken;
  assert.equal(outcome.source,'empty');assert.equal(outcome.error,'offline');
  assert.equal(calls.react.length,0);assert.equal(agent.snapshot().phase,'idle');
});
test('la escucha se cierra sola al llegar al límite y apagado no escucha',()=>{
  const {agent,tick}=setup({listenLimit:2});
  agent.startListening();tick(1.9);assert.equal(agent.snapshot().phase,'listening');
  tick(.3);assert.equal(agent.snapshot().phase,'idle');
  agent.setEnabled(false);assert.equal(agent.startListening(),false);
});
test('la memoria conserva ocho turnos',async()=>{
  const {agent,calls}=setup();
  for(let i=0;i<10;i++){const sent=agent.send('m'+i);calls.react[i].resolve({emotion:'curioso',actions:['sit'],needs:{}});await sent;}
  assert.equal(agent.history().length,8);assert.equal(agent.history()[0].said,'m2');
  assert.equal(calls.react[9].context.history.length,8);
});
test('la caída a local usa la función de la portada cuando se le pasa',async()=>{
  const seen=[];
  const {agent,calls}=setup({local:text=>{seen.push(text);return {reply:'local: '+text,recognized:true};}});
  const control=await agent.send('para');
  assert.equal(control.source,'control');assert.equal(control.reply,'local: para');
  const sent=agent.send('hola');calls.react[0].reject(fail('offline'));
  assert.equal((await sent).reply,'local: hola');
  agent.setEnabled(false);assert.equal((await agent.send('eh')).reply,'local: eh');
  assert.deepEqual(seen,['para','hola','eh']);
});
test('de noche, despertarlo con un mensaje le deja el mismo minuto de margen que la orden local',async()=>{
  const DailyBrain=require('../daily-brain.js');
  const pet=createPet(),night=new Date(2026,10,27,1,45),calls=[];
  const brain=DailyBrain.createBrain({pet,catalog,now:()=>night,seed:2026});
  const transport={react(){const d=deferred();calls.push(d);return d.promise;}};
  const agent=ReactiveAgent.createAgent({pet,brain,catalog,transport,now:()=>night});
  const tick=seconds=>{for(let rest=seconds;rest>1e-8;){const dt=Math.min(.1,rest);pet.update(dt);brain.update(dt);agent.update(dt);rest-=dt;}};
  tick(6);assert.ok(['sleep','ready_sleep'].includes(pet.state.action),'la rutina nocturna lo duerme');
  const sent=agent.send('despierta');tick(1.5);
  calls[0].resolve({emotion:'sorprendido',actions:['wake_up','stretch'],needs:{}});await sent;
  assert.equal(pet.state.action,'wake_up');
  let asleepAt=null;
  for(let second=1;second<=50;second++){tick(1);if(asleepAt===null&&['sleep','ready_sleep'].includes(pet.state.action))asleepAt=second;}
  assert.equal(asleepAt,null,'se volvió a dormir a los '+asleepAt+' s');
  tick(40);assert.ok(['sleep','ready_sleep'].includes(pet.state.action),'pasado el margen, la noche manda');
  brain.dispose();
});
test('lo entendido por voz no se arrastra a un mensaje escrito posterior',async()=>{
  const {agent,calls}=setup();
  agent.startListening();
  const voice=agent.stopListening({size:9});calls.listen[0].resolve({text:'hola por voz'});await flush();
  calls.react[0].resolve(good);await voice;
  assert.equal(agent.snapshot().heard,'hola por voz');
  const typed=agent.send('ahora escribo');
  assert.equal(agent.snapshot().heard,'');
  calls.react[1].resolve(good);await typed;
  assert.equal(agent.snapshot().heard,'');
});

// ---- Detector de voz para el micrófono abierto ----
function gate(options){
  const g=ReactiveAgent.createVoiceGate(options),events=[];
  const feed=(level,ms)=>{for(let t=0;t<ms;t+=50){const e=g.feed(level,50);if(e)events.push(e);}};
  return {g,events,feed};
}
test('el silencio y un golpe breve no abren un mensaje',()=>{
  const {events,feed}=gate();
  feed(.002,600);feed(.002,3000);assert.deepEqual(events,[]);
  feed(.3,100);feed(.002,1500);
  assert.deepEqual(events,['candidate','cancel']);
});
test('una frase empieza, aguanta pausas cortas y termina tras 900 ms de silencio',()=>{
  const {events,feed}=gate();
  feed(.002,600);feed(.3,200);assert.deepEqual(events,['candidate','start']);
  feed(.3,800);feed(.002,600);feed(.3,400);assert.deepEqual(events,['candidate','start']);
  feed(.002,850);assert.deepEqual(events,['candidate','start']);
  feed(.002,100);assert.deepEqual(events,['candidate','start','end']);
  feed(.3,200);assert.deepEqual(events.slice(3),['candidate','start']);
});
test('voz demasiado corta se descarta y una frase interminable se corta a los 20 s',()=>{
  const short=gate();short.feed(.002,600);short.feed(.3,150);short.feed(.002,1000);
  assert.deepEqual(short.events,['candidate','start','discard']);
  const long=gate();long.feed(.002,600);long.feed(.3,21000);
  assert.deepEqual(long.events.slice(0,3),['candidate','start','end']);
});
test('se calibra con el ruido de fondo y reset vuelve a esperar sin recalibrar',()=>{
  const {g,events,feed}=gate();
  feed(.05,600);feed(.05,3000);assert.deepEqual(events,[],'el ruido constante no es voz');
  feed(.4,200);assert.deepEqual(events,['candidate','start']);
  g.reset();feed(.05,1500);assert.deepEqual(events,['candidate','start']);
  feed(.4,200);assert.deepEqual(events.slice(2),['candidate','start']);
  assert.equal(g.feed(NaN,50),null);assert.equal(g.feed(.4,-5),null);
});
