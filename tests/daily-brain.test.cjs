'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const PetEngine=require('../pet-engine.js');
const DailyBrain=require('../daily-brain.js');
const source=vm.createContext({});
for(const file of ['sheet-data.js','assets/imported/gif-data.js','activities.js','sprites.js','stick-drawing.js','extra-scenes-a.js','extra-scenes-b.js','extra-animations.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),source,{filename:file});
const catalog=source.StickExtras.entries;
function setup(options={}){
  let date=options.date||new Date(2026,10,5,14,0);
  const pet=PetEngine.createPet({seed:2005,extraAnimations:catalog,animationDurations:source.CubeSprites.durations});
  if(options.energy!==undefined)pet.state.energy=options.energy;
  const brain=DailyBrain.createBrain({...options,pet,catalog,seed:options.seed||2005,now:()=>date});
  const tick=seconds=>{for(let rest=seconds;rest>1e-8;){const dt=Math.min(.1,rest);pet.update(dt);brain.update(dt);rest-=dt;}};
  return{pet,brain,tick,setDate:value=>{date=value;}};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('periodos locales cambian exactamente a las 6, 11, 18 y 22, incluido medianoche',()=>{
  for(const [hour,minute,period]of[[0,0,'night'],[5,59,'night'],[6,0,'morning'],[10,59,'morning'],[11,0,'day'],[17,59,'day'],[18,0,'evening'],[21,59,'evening'],[22,0,'night'],[23,59,'night']])assert.equal(DailyBrain.getPeriod(new Date(2026,10,5,hour,minute)),period);
  assert.equal(DailyBrain.getPeriod(new Date('incorrecta')),'day');
});
test('la primera acción comienza pronto sin sumar compañía como si alguien le hablara',()=>{
  const {pet,brain,tick}=setup();tick(2.1);
  assert.notEqual(pet.state.action,'idle');assert.equal(pet.state.actionOrigin,'self');assert.equal(pet.state.memory.interactions,0);assert.equal(pet.state.memory.decisions,1);
  assert.ok(pet.state.social<=72);assert.equal(brain.snapshot().lastSource,'routine');assert.equal(brain.takeEvents().length,1);brain.dispose();
});
test('pet.decide rechaza viajes, cierre, interrupción, pausa y sueño manual sin mutación',()=>{
  const {pet,brain}=setup();
  for(const action of ['missing','ladder_up','close_blinds','lights_off']){const before=pet.snapshot();assert.equal(pet.decide(action,'No debe ocurrir'),false);assert.deepEqual(pet.snapshot(),before);}
  pet.setPaused(true);assert.equal(pet.decide('juggle','No'),false);pet.setPaused(false);
  pet.perform('bike');let before=pet.snapshot();assert.equal(pet.decide('juggle','No'),false);assert.deepEqual(pet.snapshot(),before);
  pet.perform('sleep');before=pet.snapshot();assert.equal(pet.decide('wake_up','No'),false);assert.deepEqual(pet.snapshot(),before);brain.dispose();
});
test('el catálogo de decisiones sólo expone acciones de la habitación y estados mínimos',()=>{
  const {pet,brain}=setup();pet.state.memory.userName='Nombre privado';pet.state.memory.secret='no enviar';
  const ctx=brain.getContext();assert.deepEqual(Object.keys(ctx).sort(),['allowedActions','currentAction','hour','minute','needs','period','recentActions'].sort());
  assert.ok(ctx.allowedActions.length>50);assert.ok(!ctx.allowedActions.some(x=>['ladder_up','door_right','close_blinds','lights_off'].includes(x.id)));
  assert.ok(!JSON.stringify(ctx).includes('privado'));assert.ok(!JSON.stringify(ctx).includes('secret'));brain.dispose();
});
test('con poca energía sólo se ofrecen descanso, sueño y estiramientos',()=>{
  const {brain,tick,pet}=setup({energy:3});assert.ok(brain.getContext().allowedActions.every(entry=>['sleep','sit','stretch','read_book'].includes(entry.id)));
  tick(40);assert.ok(brain.takeEvents().every(event=>['sleep','sit','stretch','read_book'].includes(event.action)));tick(80);assert.ok(pet.state.energy>3,'recupera energía realmente');brain.dispose();
});
test('dormir de día requiere energía menor de 26 y un modelo no puede saltarse el límite',async()=>{
  for(const hour of [6,10,11,13,17,18,21]){
    const s=setup({date:new Date(2026,10,5,hour),energy:82});
    assert.ok(!s.brain.getContext().allowedActions.some(entry=>entry.id==='sleep'),`sin siesta con energía a las ${hour}`);
    s.tick(120);assert.ok(s.brain.takeEvents().every(event=>event.action!=='sleep'),'la rutina usa el mismo límite');s.brain.dispose();
  }
  for(const [energy,allowed]of[[25,true],[26,false],[30,false]]){
    const s=setup({energy});assert.equal(s.brain.getContext().allowedActions.some(entry=>entry.id==='sleep'),allowed);s.brain.dispose();
  }
  const s=setup({energy:82,provider:{decide:async()=>({action:'sleep',thought:'Me voy a dormir.'})}});
  s.tick(2.1);await flush();assert.equal(s.brain.snapshot().lastError,'invalid-decision');assert.equal(s.brain.snapshot().lastSource,'routine');assert.ok(!['sleep','ready_sleep'].includes(s.pet.state.action));
  s.brain.notifyUserAction();s.pet.receive('duerme');assert.equal(s.pet.state.action,'ready_sleep','la petición explícita conserva prioridad');s.brain.dispose();
});
test('por la noche mantiene el sueño autónomo y despierta al amanecer',()=>{
  const {pet,brain,tick,setDate}=setup({date:new Date(2026,10,5,23,0)});
  assert.ok(brain.getContext().allowedActions.every(entry=>entry.id==='sleep'||catalog.find(x=>x.id===entry.id)?.energy==='calm'||['sit','stretch','scratch_head','idle2'].includes(entry.id)));
  tick(80);assert.equal(pet.state.action,'sleep');assert.equal(pet.state.actionOrigin,'self');assert.equal(pet.state.actionDuration,0);
  const energy=pet.state.energy;tick(30);assert.ok(pet.state.energy>=energy);assert.equal(pet.state.action,'sleep');
  setDate(new Date(2026,10,6,6,0));tick(.1);assert.equal(pet.state.action,'wake_up');assert.equal(brain.snapshot().period,'morning');brain.dispose();
});
test('un sueño solicitado no se interrumpe por la hora ni por el proveedor',()=>{
  const {pet,brain,tick,setDate}=setup({date:new Date(2026,10,5,23,50)});brain.notifyUserAction();pet.receive('duerme');tick(80);
  setDate(new Date(2026,10,6,10));tick(90);assert.equal(pet.state.action,'sleep');assert.equal(pet.state.actionOrigin,'message');assert.equal(brain.snapshot().decisions,0);brain.dispose();
});
test('despertarlo de noche deja al menos sesenta segundos para jugar',()=>{
  const {pet,brain,tick}=setup({date:new Date(2026,10,5,23)});tick(80);assert.equal(pet.state.action,'sleep');
  brain.notifyUserAction('wake_up');pet.receive('despierta');tick(59.5);assert.equal(pet.state.action,'idle');assert.ok(brain.snapshot().manualHoldIn>0);brain.dispose();
});
test('pausa y desactivación detienen el controlador sin acumular tiempo oculto',()=>{
  const {pet,brain,tick}=setup();pet.setPaused(true);const before=brain.snapshot();tick(30);assert.deepEqual(brain.snapshot(),before);
  pet.setPaused(false);brain.setEnabled(false);tick(30);assert.equal(brain.snapshot().time,0);assert.equal(pet.state.action,'idle');
  brain.setEnabled(true);tick(2.1);assert.notEqual(pet.state.action,'idle');brain.dispose();
});
test('mismas entradas producen decisiones repetibles y evitan repetir la última escena',()=>{
  const a=setup({seed:15}),b=setup({seed:15});a.tick(240);b.tick(240);
  const aa=a.brain.takeEvents().map(x=>x.action),bb=b.brain.takeEvents().map(x=>x.action);assert.deepEqual(aa,bb);assert.ok(new Set(aa).size>=6);assert.ok(aa.filter((x,i)=>i&&x===aa[i-1]).length<=1);a.brain.dispose();b.brain.dispose();
});
test('valida el enum del modelo y rechaza HTML, texto vacío y descripciones excesivas',()=>{
  const allowed=[{id:'motion',label:'Pasear'}];assert.deepEqual(DailyBrain.validateDecision({action:'motion',thought:'  Voy\npor aquí. '},allowed),{action:'motion',thought:'Voy por aquí.'});
  for(const value of [null,{action:'new',thought:'Inventar'},{action:'motion',thought:''},{action:'motion',thought:'<script>'},{action:'motion',thought:'x'.repeat(161)}])assert.equal(DailyBrain.validateDecision(value,allowed),null);
});
test('un proveedor válido decide, se identifica y no se llama más de una vez por minuto activo',async()=>{
  let calls=0;const received=[];const s=setup({provider:{decide:async ctx=>{calls++;received.push(ctx);return{action:'motion',thought:'Daré una pequeña vuelta.'};}}});
  s.tick(2.1);assert.equal(s.brain.snapshot().pending,true);await flush();assert.equal(s.pet.state.action,'motion');assert.equal(s.brain.snapshot().lastSource,'local-llm');assert.ok(s.brain.snapshot().lastSuccess);
  s.tick(59);await flush();assert.equal(calls,1);
  s.tick(25);await flush();assert.equal(calls,2);assert.equal(received[0].period,'day');assert.ok(received.every(ctx=>ctx.allowedActions.length<=24));s.brain.dispose();
});
test('una orden manual invalida una respuesta tardía y conserva la acción del usuario',async()=>{
  let finish;const s=setup({provider:{decide:()=>new Promise(resolve=>{finish=resolve;})}});s.tick(2.1);await flush();
  s.brain.notifyUserAction();s.pet.receive('haz malabares');finish({action:'motion',thought:'No debe reemplazar la orden.'});await flush();assert.equal(s.pet.state.action,'juggle');assert.equal(s.brain.snapshot().lastSuccess,null);assert.equal(s.brain.snapshot().pending,false);s.brain.dispose();
});
test('pausar cancela el modelo; una respuesta inválida vuelve a la rutina local',async()=>{
  let finish;const s=setup({provider:{decide:()=>new Promise(resolve=>{finish=resolve;})}});s.tick(2.1);await flush();s.pet.setPaused(true);s.brain.update(.1);finish({action:'motion',thought:'No'});await flush();assert.equal(s.pet.state.action,'idle');assert.equal(s.brain.snapshot().pending,false);s.brain.dispose();
  const b=setup({provider:{decide:async()=>({action:'ladder_up',thought:'Salgo del cuadrado'})}});b.tick(2.1);await flush();assert.equal(b.brain.snapshot().lastSource,'routine');assert.equal(b.brain.snapshot().lastError,'invalid-decision');assert.notEqual(b.pet.state.action,'idle');b.brain.dispose();
});
test('timeout del modelo aborta la llamada, usa rutina y no acepta resultados posteriores',async()=>{
  let finish,signal;const s=setup({timeoutMs:15,provider:{decide:(_ctx,options)=>{signal=options.signal;return new Promise(resolve=>{finish=resolve;});}}});s.tick(2.1);await new Promise(resolve=>setTimeout(resolve,30));
  assert.equal(signal.aborted,true);assert.equal(s.brain.snapshot().lastError,'timeout');assert.equal(s.brain.snapshot().lastSource,'routine');const before=s.pet.snapshot();finish({action:'bike',thought:'Tarde'});await flush();assert.deepEqual(s.pet.snapshot(),before);s.brain.dispose();
});
test('un cambio de horario descarta el plan pendiente y nunca manda metadatos privados',async()=>{
  let finish;const s=setup({date:new Date(2026,10,5,21,59),provider:{decide:()=>new Promise(resolve=>{finish=resolve;})}});s.tick(2.1);await flush();s.setDate(new Date(2026,10,5,22));s.brain.update(.1);finish({action:'juggle',thought:'A jugar'});await flush();assert.notEqual(s.pet.state.action,'juggle');assert.equal(s.brain.snapshot().period,'night');assert.equal(s.brain.snapshot().lastSuccess,null);s.brain.dispose();
});
test('límites de delta, fechas inválidas y cola de eventos permanecen acotados',()=>{
  const {brain,pet}=setup();const before=brain.snapshot();for(const dt of [0,-1,NaN,Infinity])brain.update(dt);assert.deepEqual(brain.snapshot(),before);brain.update(100000);assert.equal(brain.snapshot().time,.25);
  for(let i=0;i<4000;i++){pet.update(.25);brain.update(.25);}assert.ok(brain.takeEvents().length<=24);brain.dispose();
});
