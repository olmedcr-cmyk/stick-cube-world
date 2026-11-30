'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createProvider,probe,preferredModel}=require('../local-mind.js');
const context=()=>({hour:9,minute:30,period:'morning',needs:{energy:80,mood:70,social:60,curiosity:90},recentActions:['motion'],currentAction:'idle',allowedActions:[{id:'motion',label:'Pasear'},{id:'stretch',label:'Estirarse'}]});
const answer=(action='stretch',thought='Voy a estirarme un poquito.')=>({ok:true,json:async()=>({message:{content:JSON.stringify({action,thought})}})});
test('envía sólo contexto mínimo al endpoint local y limita la generación',async()=>{
  let captured;
  const provider=createProvider({fetchImpl:async(url,options)=>{captured={url,options,body:JSON.parse(options.body)};return answer();}});
  const input={...context(),chat:'privado',userName:'Nombre privado',memory:{secret:'privado'}};
  assert.deepEqual(await provider.decide(input),{action:'stretch',thought:'Me apetece estirarme un poquito.'});
  assert.equal(captured.url,'http://127.0.0.1:11434/api/chat');assert.equal(captured.options.credentials,'omit');
  assert.equal(captured.body.model,preferredModel);assert.equal(captured.body.think,false);assert.equal(captured.body.stream,false);
  assert.equal(captured.body.options.num_predict,96);assert.equal(captured.body.options.num_ctx,2048);
  assert.deepEqual(captured.body.format.properties.action.enum,['motion','stretch']);
  assert.ok(!captured.options.body.includes('privado'));assert.equal(provider.id,'ollama');
});
test('valida la acción y nunca muestra texto libre o HTML generado por el modelo',async()=>{
  for(const [action,thought]of[['delete_all','Nada'],['<script>','Nada']]){
    const provider=createProvider({fetchImpl:async()=>answer(action,thought)});
    await assert.rejects(provider.decide(context()));
  }
  for(const thought of ['<script>hola</script>','x'.repeat(121),'https://example.com','¡Malabares para dormir!']){
    const provider=createProvider({fetchImpl:async()=>answer('stretch',thought)});
    assert.equal((await provider.decide(context())).thought,'Me apetece estirarme un poquito.');
  }
  const provider=createProvider({fetchImpl:async()=>({ok:true,json:async()=>({message:{content:'```json {}'}})})});
  await assert.rejects(provider.decide(context()),/invalid_json/);
});
test('rechaza modelos remotos y listas vacías sin solicitar generación',async()=>{
  assert.throws(()=>createProvider({model:'qwen3:cloud'}),/local_model_required/);
  assert.throws(()=>createProvider({model:'https://remote.example/model'}),/local_model_required/);
  let calls=0;const provider=createProvider({fetchImpl:async()=>{calls++;return answer();}});
  await assert.rejects(provider.decide({allowedActions:[]}),/no_allowed_actions/);assert.equal(calls,0);
});
test('cancelar invalida la petición aunque fetch ignore AbortSignal y permite otra',async()=>{
  let first=true,resolve;
  const provider=createProvider({fetchImpl:async()=>first?(first=false,await new Promise(r=>{resolve=r;})):answer()});
  const controller=new AbortController(),pending=provider.decide(context(),{signal:controller.signal});
  await assert.rejects(provider.decide(context()),/busy/);controller.abort();
  await assert.rejects(pending,/cancelled/);resolve(answer());
  assert.equal((await provider.decide(context())).action,'stretch');
  const already=new AbortController();already.abort();await assert.rejects(provider.decide(context(),{signal:already.signal}),/cancelled/);
});
test('probe elige el modelo pequeño y descarta nube, embeddings y modelos grandes',async()=>{
  const model=(name,size,parameters,extra={})=>({name,size,details:{parameter_size:parameters},capabilities:['completion'],...extra});
  const models=[model('remote:cloud',1,'0.1B'),model('large:70b',100,'70B'),model('embed:tiny',2,'0.1B',{capabilities:['embedding']}),model('qwen2.5:7b',4e9,'7.6B'),model(preferredModel,5e8,'752M')];
  const result=await probe({fetchImpl:async()=>({ok:true,json:async()=>({models})})});
  assert.deepEqual(result,{available:true,model:preferredModel});
  assert.equal((await probe({fetchImpl:async()=>({ok:true,json:async()=>({models:models.slice(0,3)})})})).available,false);
  assert.equal((await probe({fetchImpl:async()=>{throw new Error('offline');}})).available,false);
});
test('acota necesidades, horas, acciones duplicadas y recuerdos sin mutar origen',async()=>{
  let payload;const provider=createProvider({fetchImpl:async(_,options)=>{payload=JSON.parse(options.body);return answer();}});
  const input=context();input.hour=70;input.minute=-4;input.needs.energy=Infinity;input.needs.mood=-1;input.allowedActions.push({id:'stretch',label:'duplicada'},{id:'bad code',label:'No'});input.recentActions=['bad','motion','motion','stretch','motion','stretch'];
  const before=JSON.stringify(input);await provider.decide(input);
  const safe=JSON.parse(payload.messages[1].content);
  assert.equal(safe.hour,23);assert.equal(safe.minute,0);assert.equal(safe.needs.energy,50);assert.equal(safe.needs.mood,0);
  assert.equal(safe.allowedActions.length,2);assert.equal(safe.recentActions.length,4);assert.equal(JSON.stringify(input),before);
});
test('un proveedor que no responde agota cuatro segundos y libera la siguiente llamada',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let first=true;
  const provider=createProvider({fetchImpl:async()=>first?(first=false,await new Promise(()=>{})):answer()});
  const pending=provider.decide(context());
  const rejected=assert.rejects(pending,/timeout/);
  t.mock.timers.tick(4001);await rejected;
  assert.equal((await provider.decide(context())).action,'stretch');
});
