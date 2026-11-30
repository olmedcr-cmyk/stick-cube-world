import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer,loadEnv} from '../server/stick-server.mjs';

const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const good={emotion:'alegre',actions:['sit'],needs:{mood:1,social:0,energy:0,curiosity:0}};
const context=(extra={})=>({said:'hola',hour:14,minute:0,period:'day',needs:{energy:80,mood:40,social:50,curiosity:60},currentAction:'idle',asleep:false,lightsOn:true,blindsClosed:false,history:[],allowedActions:[{id:'sit',label:'Sentarse'}],...extra});
async function start(options={}){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'stick-'));
  const calls={react:[],transcribe:[]};
  const anthropic={model:'doble',react:async ctx=>{calls.react.push(ctx);if(options.reactError)throw Object.assign(new Error('x'),{code:options.reactError});return good;}};
  const scribe={transcribe:async(buffer,mime)=>{calls.transcribe.push({size:buffer.length,mime});return 'hola Stick';}};
  const server=createServer({root,env:{STICK_DAILY_LIMIT:'2',...options.env},usagePath:options.usagePath||path.join(dir,'usage.json'),
    ...(options.bare?{}:{anthropic,scribe}),...(options.today?{today:options.today}:{})});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=`http://127.0.0.1:${server.address().port}`;
  const post=(route,body,headers={})=>fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:typeof body==='string'||body instanceof Uint8Array?body:JSON.stringify(body)});
  return {base,calls,post,dir,close:()=>new Promise(resolve=>server.close(resolve))};
}

test('el estado dice qué hay disponible sin revelar claves',async()=>{
  const bare=await start({bare:true,env:{}});
  assert.deepEqual(await (await fetch(bare.base+'/api/status')).json(),{text:false,voice:false,model:null,limit:2,used:0});
  await bare.close();
  const keyed=await start({bare:true,env:{ANTHROPIC_API_KEY:'sk-secret-1',ELEVENLABS_API_KEY:'el-secret-2',CLAUDE_MODEL:'claude-haiku-5-5'}});
  const text=await (await fetch(keyed.base+'/api/status')).text();
  assert.deepEqual(JSON.parse(text),{text:true,voice:true,model:'claude-haiku-5-5',limit:2,used:0});
  assert.ok(!text.includes('secret'));await keyed.close();
});
test('la portada se sirve con el agente inyectado y el archivo en disco no cambia',async()=>{
  const s=await start(),before=fs.readFileSync(path.join(root,'index.html'),'utf8');
  for(const route of ['/','/index.html']){
    const html=await (await fetch(s.base+route)).text();
    for(const tag of ['<link rel="stylesheet" href="reactive.css">','<script src="reactive-agent.js" defer></script>','<script src="reactive-ui.js" defer></script>'])assert.ok(html.includes(tag),tag);
    assert.ok(html.indexOf('reactive-ui.js')<html.indexOf('</head>'));assert.ok(html.indexOf('single-app.js')<html.indexOf('reactive-agent.js'));
  }
  assert.equal(fs.readFileSync(path.join(root,'index.html'),'utf8'),before);assert.ok(!before.includes('reactive'));
  const js=await fetch(s.base+'/reactive-agent.js');assert.equal(js.status,200);assert.match(js.headers.get('content-type'),/javascript/);
  await s.close();
});
test('no sirve claves, código del servidor ni rutas fuera del directorio',async()=>{
  const s=await start();
  for(const route of ['/.env','/.superpowers/sdd/2026-11-26-stick-reactivo/progress.md','/server/stick-server.mjs','/server/.usage.json','/..%2f..%2f.env.example','/%2e%2e/%2e%2e/.env.example','/no-existe.js'])
    assert.equal((await fetch(s.base+route)).status,404,route);
  assert.equal((await fetch(s.base+'/single.css',{method:'POST'})).status,405);
  await s.close();
});
test('reaccionar: camino feliz con contexto saneado',async()=>{
  const s=await start();
  const response=await s.post('/api/react',{context:context({extra:'x',history:[{said:'antes',emotion:'alegre',actions:['sit'],junk:1}]})});
  assert.equal(response.status,200);assert.deepEqual(await response.json(),good);
  assert.equal(s.calls.react[0].said,'hola');assert.equal(s.calls.react[0].extra,undefined);
  assert.deepEqual(s.calls.react[0].history,[{said:'antes',emotion:'alegre',actions:['sit']}]);
  await s.close();
});
test('un contexto que no se puede sanear se rechaza sin gastar cupo',async()=>{
  const s=await start();
  const bad=[context({allowedActions:[{id:'BAD ID',label:'x'}]}),context({said:'x'.repeat(501)}),context({said:''}),context({allowedActions:[]}),
    context({history:Array.from({length:9},()=>({said:'a',emotion:'alegre',actions:['sit']}))}),context({history:[{said:'a',emotion:'rara',actions:['sit']}]}),null];
  for(const ctx of bad)assert.equal((await s.post('/api/react',{context:ctx})).status,400);
  assert.equal((await s.post('/api/react','{no json')).status,400);
  assert.equal((await s.post('/api/react','x'.repeat(70000))).status,413);
  assert.equal(s.calls.react.length,0);assert.equal((await (await fetch(s.base+'/api/status')).json()).used,0);
  await s.close();
});
test('el tope diario corta, persiste al reiniciar y se renueva al cambiar el día',async()=>{
  let day='2026-11-26';
  const first=await start({today:()=>day});
  const usagePath=path.join(first.dir,'usage.json');
  assert.equal((await first.post('/api/react',{context:context()})).status,200);
  assert.equal((await first.post('/api/react',{context:context()})).status,200);
  const third=await first.post('/api/react',{context:context()});
  assert.equal(third.status,429);assert.deepEqual(await third.json(),{error:'limit'});
  assert.equal((await first.post('/api/listen',new Uint8Array([1,2,3]),{'Content-Type':'audio/webm'})).status,429);
  assert.equal(first.calls.react.length,2);await first.close();
  const second=await start({today:()=>day,usagePath});
  assert.equal((await (await fetch(second.base+'/api/status')).json()).used,2);
  assert.equal((await second.post('/api/react',{context:context()})).status,429);
  day='2026-11-27';
  assert.equal((await second.post('/api/react',{context:context()})).status,200);
  assert.equal((await (await fetch(second.base+'/api/status')).json()).used,1);
  await second.close();
});
test('sin clave o con el proveedor caído responde con el código que espera el navegador',async()=>{
  const bare=await start({bare:true,env:{}});
  const off=await bare.post('/api/react',{context:context()});
  assert.equal(off.status,503);assert.deepEqual(await off.json(),{error:'offline'});
  assert.equal((await bare.post('/api/listen',new Uint8Array([1]),{'Content-Type':'audio/webm'})).status,503);
  await bare.close();
  for(const code of ['timeout','upstream','invalid']){
    const s=await start({reactError:code});
    const response=await s.post('/api/react',{context:context()});
    assert.equal(response.status,502);assert.deepEqual(await response.json(),{error:code});await s.close();
  }
});
test('escuchar transcribe audio pequeño y rechaza lo que no es audio o pesa demasiado',async()=>{
  const s=await start();
  const ok=await s.post('/api/listen',new Uint8Array(1200),{'Content-Type':'audio/webm;codecs=opus'});
  assert.equal(ok.status,200);assert.deepEqual(await ok.json(),{text:'hola Stick'});
  assert.deepEqual(s.calls.transcribe[0],{size:1200,mime:'audio/webm'});
  assert.equal((await s.post('/api/listen',new Uint8Array(10),{'Content-Type':'text/plain'})).status,415);
  assert.equal((await s.post('/api/listen',new Uint8Array(0),{'Content-Type':'audio/webm'})).status,400);
  assert.equal((await s.post('/api/listen',new Uint8Array(3*1024*1024),{'Content-Type':'audio/webm'})).status,413);
  assert.equal((await (await fetch(s.base+'/api/status')).json()).used,0);
  await s.close();
});
test('otra web no puede usar el servidor',async()=>{
  const s=await start();
  assert.equal((await s.post('/api/react',{context:context()},{Origin:'http://evil.test'})).status,403);
  assert.equal((await fetch(s.base+'/api/status',{headers:{Origin:'http://evil.test'}})).status,403);
  assert.equal((await s.post('/api/react',{context:context()},{Origin:s.base})).status,200);
  assert.equal(s.calls.react.length,1);await s.close();
});
test('loadEnv lee claves sin comentarios y tolera que falte el archivo',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'stick-env-')),file=path.join(dir,'.env');
  fs.writeFileSync(file,'# nota\nANTHROPIC_API_KEY=abc\nCLAUDE_MODEL="claude-haiku-5-5"\n\nVACIA=\nexport STICK_PORT=9000 # puerto\nmal formada\n');
  assert.deepEqual(loadEnv(file),{ANTHROPIC_API_KEY:'abc',CLAUDE_MODEL:'claude-haiku-5-5',VACIA:'',STICK_PORT:'9000'});
  assert.deepEqual(loadEnv(path.join(dir,'no-existe')),{});
});
test('la transcripción tiene su propio tope diario y no se sirve el servidor con otra capitalización',async()=>{
  const s=await start();
  const listen=()=>s.post('/api/listen',new Uint8Array(100),{'Content-Type':'audio/webm'});
  assert.equal((await listen()).status,200);assert.equal((await listen()).status,200);
  const third=await listen();
  assert.equal(third.status,429);assert.deepEqual(await third.json(),{error:'limit'});
  assert.equal(s.calls.transcribe.length,2);
  assert.equal((await s.post('/api/react',{context:context()})).status,200,'el texto conserva su propio cupo');
  for(const route of ['/Server/stick-server.mjs','/SERVER/providers.mjs'])assert.equal((await fetch(s.base+route)).status,404,route);
  await s.close();
});
test('el .env del repositorio manda sobre el de una carpeta superior',async()=>{
  const {envFiles}=await import('../server/stick-server.mjs');
  const outer=fs.mkdtempSync(path.join(os.tmpdir(),'stick-outer-')),repo=path.join(outer,'a','b');
  fs.mkdirSync(repo,{recursive:true});
  fs.writeFileSync(path.join(outer,'.env'),'CLAUDE_MODEL=de-fuera\nELEVENLABS_API_KEY=solo-fuera\n');
  fs.writeFileSync(path.join(repo,'.env'),'CLAUDE_MODEL=del-repo\n');
  const env=Object.assign({},...envFiles(repo).map(loadEnv));
  assert.deepEqual(env,{CLAUDE_MODEL:'del-repo',ELEVENLABS_API_KEY:'solo-fuera'});
});
