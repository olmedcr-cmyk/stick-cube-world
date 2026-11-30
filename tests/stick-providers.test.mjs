import test from 'node:test';
import assert from 'node:assert/strict';
import {createAnthropic,createScribe} from '../server/providers.mjs';

const context={said:'hoy estoy fatal',hour:14,minute:0,period:'day',needs:{energy:80,mood:40,social:50,curiosity:60},currentAction:'idle',asleep:false,lightsOn:true,blindsClosed:false,history:[],
  allowedActions:[{id:'sit',label:'Sentarse'},{id:'juggle',label:'Malabares'},{id:'wake_up',label:'Despertar'}]};
const reply=(body,status=200)=>({ok:status>=200&&status<300,status,json:async()=>body});
const message=(reaction,extra={})=>({stop_reason:'end_turn',content:[{type:'thinking',thinking:''},{type:'text',text:JSON.stringify(reaction)}],...extra});
function fake(result){const calls=[];const fetchImpl=async(url,init)=>{calls.push({url,init});return typeof result==='function'?result(url,init):result;};return {calls,fetchImpl};}

test('la petición a Claude lleva la clave en cabecera, el modelo y el esquema con los ids exactos',async()=>{
  const {calls,fetchImpl}=fake(reply(message({emotion:'carinoso',actions:['sit'],needs:{mood:8,social:6,energy:0,curiosity:0}})));
  const claude=createAnthropic({apiKey:'sk-test-123',model:'claude-haiku-5-5',fetchImpl});
  const reaction=await claude.react(context,{});
  assert.deepEqual(reaction,{emotion:'carinoso',actions:['sit'],needs:{mood:8,social:6,energy:0,curiosity:0}});
  const {url,init}=calls[0],body=JSON.parse(init.body);
  assert.equal(url,'https://api.anthropic.com/v1/messages');assert.equal(init.method,'POST');
  assert.equal(init.headers['x-api-key'],'sk-test-123');assert.equal(init.headers['anthropic-version'],'2026-10-21');
  assert.ok(!init.body.includes('sk-test-123'));
  assert.equal(body.model,'claude-haiku-5-5');assert.equal(body.output_config.effort,'low');
  const schema=body.output_config.format.schema;
  assert.equal(body.output_config.format.type,'json_schema');assert.equal(schema.additionalProperties,false);
  assert.deepEqual(schema.properties.actions.items.enum,['sit','juggle','wake_up']);
  assert.equal(schema.properties.emotion.enum.length,9);
  assert.equal(body.tool_choice,undefined);assert.equal(body.thinking,undefined);assert.equal(body.temperature,undefined);
  assert.equal(body.fallbacks,undefined);assert.equal(init.headers['anthropic-beta'],undefined);
  assert.equal(body.messages.length,1);assert.equal(JSON.parse(body.messages[0].content).said,'hoy estoy fatal');
  assert.match(body.system,/Stick/);
});
test('con Opus 5.5 se activa el respaldo ante rechazos',async()=>{
  const {calls,fetchImpl}=fake(reply(message({emotion:'alegre',actions:['juggle'],needs:{mood:0,social:0,energy:0,curiosity:0}})));
  await createAnthropic({apiKey:'k',model:'claude-opus-5-5',fetchImpl}).react(context,{});
  assert.equal(JSON.parse(calls[0].init.body).fallbacks,'default');
  assert.equal(calls[0].init.headers['anthropic-beta'],'server-side-fallback-2026-07-01');
});
test('más de tres acciones se recortan; lo inválido se rechaza con código',async()=>{
  const many=fake(reply(message({emotion:'alegre',actions:['sit','juggle','sit','juggle'],needs:{}})));
  assert.deepEqual((await createAnthropic({apiKey:'k',model:'m',fetchImpl:many.fetchImpl}).react(context,{})).actions,['sit','juggle','sit']);
  const cases=[
    [reply({stop_reason:'end_turn',content:[{type:'text',text:'hola, soy Stick'}]}),'invalid'],
    [reply(message({emotion:'alegre',actions:['volar'],needs:{}})),'invalid'],
    [reply({stop_reason:'refusal',content:[]}),'invalid'],
    [reply({stop_reason:'max_tokens',content:[{type:'text',text:'{"emotion":"aleg'}]}),'invalid'],
    [reply({error:{type:'overloaded_error'}},529),'upstream'],
    [()=>{throw new TypeError('fetch failed');},'upstream']
  ];
  for(const [result,code] of cases){
    const {fetchImpl}=fake(result);
    await assert.rejects(createAnthropic({apiKey:'k',model:'m',fetchImpl}).react(context,{}),error=>error.code===code,code);
  }
});
test('un proveedor que no contesta agota el tiempo y se aborta',async()=>{
  let seen;
  const fetchImpl=(url,init)=>{seen=init.signal;return new Promise(()=>{});};
  await assert.rejects(createAnthropic({apiKey:'k',model:'m',fetchImpl,timeoutMs:20}).react(context,{}),error=>error.code==='timeout');
  assert.equal(seen.aborted,true);
});
test('la transcripción envía el audio en multipart y devuelve el texto recortado',async()=>{
  const {calls,fetchImpl}=fake(reply({text:'  hola Stick  ',language_code:'spa'}));
  const scribe=createScribe({apiKey:'el-key',fetchImpl});
  assert.equal(await scribe.transcribe(Buffer.from([1,2,3,4]),'audio/webm',{}),'hola Stick');
  const {url,init}=calls[0];
  assert.equal(url,'https://api.elevenlabs.io/v1/speech-to-text');assert.equal(init.headers['xi-api-key'],'el-key');
  assert.ok(init.body instanceof FormData);
  assert.equal(init.body.get('model_id'),'scribe_v3');assert.equal(init.body.get('language_code'),'es');
  const file=init.body.get('file');assert.equal(file.size,4);assert.equal(file.type,'audio/webm');
  const long=fake(reply({text:'a'.repeat(900)}));
  assert.equal((await createScribe({apiKey:'k',fetchImpl:long.fetchImpl}).transcribe(Buffer.from([1]),'audio/webm',{})).length,500);
  const none=fake(reply({}));
  assert.equal(await createScribe({apiKey:'k',fetchImpl:none.fetchImpl}).transcribe(Buffer.from([1]),'audio/webm',{}),'');
  const bad=fake(reply({detail:'x'},401));
  await assert.rejects(createScribe({apiKey:'k',fetchImpl:bad.fetchImpl}).transcribe(Buffer.from([1]),'audio/webm',{}),error=>error.code==='upstream');
});
