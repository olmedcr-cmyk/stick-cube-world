import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../worker/handler.mjs';

const good={emotion:'alegre',actions:['sit'],needs:{mood:1,social:0,energy:0,curiosity:0}};
const context={said:'hola',hour:14,minute:0,period:'day',needs:{energy:80,mood:40,social:50,curiosity:60},currentAction:'idle',asleep:false,lightsOn:true,blindsClosed:false,history:[],allowedActions:[{id:'sit',label:'Sentarse'}]};
function setup({env={STICK_DAILY_LIMIT:'2'},providers=true}={}){
  const calls={react:[],transcribe:[],assets:[]},counts={};
  const usage={async peek(day){return counts[day]||{used:0,heard:0};},
    async spend(kind,limit,day){const c=counts[day]||(counts[day]={used:0,heard:0});if(c[kind]>=limit)return false;c[kind]++;return true;}};
  const assets={fetch:async request=>{calls.assets.push(new URL(request.url).pathname);return new Response('estático',{status:200});}};
  const handler=createHandler(providers?{anthropic:{model:'doble',react:async ctx=>{calls.react.push(ctx);return good;}},scribe:{transcribe:async(audio,mime)=>{calls.transcribe.push({size:audio.byteLength,mime});return 'hola Stick';}}}:{});
  const call=(path,init={})=>handler(new Request('https://stick.example.workers.dev'+path,init),{env,usage,assets,today:()=>'2026-11-26'});
  const post=(path,body,headers={})=>call(path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:typeof body==='string'||body instanceof Uint8Array?body:JSON.stringify(body)});
  return {call,post,calls,counts};
}

test('estado sin claves y con claves, sin revelarlas',async()=>{
  const bare=setup({providers:false,env:{}});
  assert.deepEqual(await (await bare.call('/api/status')).json(),{text:false,voice:false,model:null,limit:100,used:0});
  const keyed=setup({providers:false,env:{ANTHROPIC_API_KEY:'sk-secreto',ELEVENLABS_API_KEY:'el-secreto',CLAUDE_MODEL:'claude-haiku-5-5',STICK_DAILY_LIMIT:'7'}});
  const text=await (await keyed.call('/api/status')).text();
  assert.deepEqual(JSON.parse(text),{text:true,voice:true,model:'claude-haiku-5-5',limit:7,used:0});assert.ok(!text.includes('secreto'));
});
test('reaccionar gasta cupo, corta en el tope y sin clave responde offline',async()=>{
  const s=setup();
  const first=await s.post('/api/react',{context});assert.equal(first.status,200);assert.deepEqual(await first.json(),good);
  assert.equal((await s.post('/api/react',{context})).status,200);
  const third=await s.post('/api/react',{context});assert.equal(third.status,429);assert.deepEqual(await third.json(),{error:'limit'});
  assert.equal(s.calls.react.length,2);assert.equal((await (await s.call('/api/status')).json()).used,2);
  const bare=setup({providers:false,env:{}});
  assert.equal((await bare.post('/api/react',{context})).status,503);
});
test('contexto inválido, cuerpo enorme y otro origen se rechazan sin gastar',async()=>{
  const s=setup();
  assert.equal((await s.post('/api/react',{context:{...context,said:''}})).status,400);
  assert.equal((await s.post('/api/react','{no json')).status,400);
  assert.equal((await s.post('/api/react','x'.repeat(70000))).status,413);
  assert.equal((await s.post('/api/react',{context},{Origin:'https://otra.example'})).status,403);
  assert.equal((await s.call('/api/status',{headers:{Origin:'https://otra.example'}})).status,403);
  assert.equal((await s.post('/api/react',{context},{Origin:'https://stick.example.workers.dev'})).status,200);
  assert.equal(s.calls.react.length,1);
});
test('escuchar transcribe con tope propio y valida el audio',async()=>{
  const s=setup();
  const ok=await s.post('/api/listen',new Uint8Array(1200),{'Content-Type':'audio/webm;codecs=opus'});
  assert.equal(ok.status,200);assert.deepEqual(await ok.json(),{text:'hola Stick'});assert.deepEqual(s.calls.transcribe[0],{size:1200,mime:'audio/webm'});
  assert.equal((await s.post('/api/listen',new Uint8Array(10),{'Content-Type':'text/plain'})).status,415);
  assert.equal((await s.post('/api/listen',new Uint8Array(0),{'Content-Type':'audio/webm'})).status,400);
  assert.equal((await s.post('/api/listen',new Uint8Array(3*1024*1024),{'Content-Type':'audio/webm'})).status,413);
  assert.equal((await s.post('/api/listen',new Uint8Array(9),{'Content-Type':'audio/webm'})).status,200);
  assert.equal((await s.post('/api/listen',new Uint8Array(9),{'Content-Type':'audio/webm'})).status,429);
});
test('lo que no es API va a los archivos estáticos y las rutas API desconocidas dan 404',async()=>{
  const s=setup();
  assert.equal(await (await s.call('/')).text(),'estático');assert.deepEqual(s.calls.assets,['/']);
  assert.equal((await s.call('/api/otra')).status,404);
  assert.equal((await s.call('/api/react')).status,404);
});
