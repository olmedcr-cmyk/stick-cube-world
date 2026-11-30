/* Servidor local de Stick reactivo. Guarda las claves, aplica el tope diario
   y sirve la portada con el agente inyectado. Solo escucha en 127.0.0.1.
   Uso: node prototypes/cube-world/server/stick-server.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createAnthropic,createScribe} from './providers.mjs';
import {cleanContext,injectAgent,LIMITS} from './context.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.gif':'image/gif','.svg':'image/svg+xml','.md':'text/markdown; charset=utf-8'};

// El .env del propio repositorio manda; el de una carpeta superior (cuando el
// prototipo vive dentro de otro proyecto) solo rellena lo que falte.
export function envFiles(base=path.join(here,'..')){return [path.join(base,'..','..','.env'),path.join(base,'.env')];}

export function loadEnv(file){
  let text;
  try{text=fs.readFileSync(file,'utf8');}catch{return {};}
  const env={};
  for(const raw of text.split(/\r?\n/)){
    const match=raw.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if(!match)continue;
    let value=match[2].trim();
    const quoted=value.match(/^(["'])(.*)\1/);
    if(quoted)value=quoted[2];else value=value.replace(/\s+#.*$/,'').trim();
    env[match[1]]=value;
  }
  return env;
}

function localDay(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}

export function createServer(options={}){
  const root=path.resolve(options.root||path.join(here,'..'));
  const env=options.env||{};
  const today=options.today||localDay;
  const usagePath=options.usagePath||path.join(here,'.usage.json');
  const parsedLimit=Number.parseInt(env.STICK_DAILY_LIMIT,10);
  const limit=Number.isFinite(parsedLimit)&&parsedLimit>=0?parsedLimit:100;
  const anthropic=options.anthropic||(env.ANTHROPIC_API_KEY?createAnthropic({apiKey:env.ANTHROPIC_API_KEY,model:env.CLAUDE_MODEL||'claude-opus-5-5'}):null);
  const scribe=options.scribe||(env.ELEVENLABS_API_KEY?createScribe({apiKey:env.ELEVENLABS_API_KEY}):null);

  // Dos contadores: mensajes al modelo y transcripciones, con el mismo tope.
  let usage={date:today(),used:0,heard:0};
  try{
    const saved=JSON.parse(fs.readFileSync(usagePath,'utf8'));
    if(saved&&saved.date===usage.date&&Number.isInteger(saved.used)&&saved.used>=0){usage.used=saved.used;if(Number.isInteger(saved.heard)&&saved.heard>=0)usage.heard=saved.heard;}
  }catch{/* primer arranque o archivo ilegible: se empieza de cero */}
  function used(){if(usage.date!==today())usage={date:today(),used:0,heard:0};return usage.used;}
  function spend(kind='used'){used();usage[kind]++;try{fs.writeFileSync(usagePath,JSON.stringify(usage));}catch{/* el tope sigue en memoria */}}

  function send(res,status,body,type='application/json; charset=utf-8'){
    const data=typeof body==='string'||Buffer.isBuffer(body)?body:JSON.stringify(body);
    res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(data);
  }
  function readBody(req,max){
    return new Promise((resolve,reject)=>{
      const chunks=[];let size=0,done=false;
      req.on('data',chunk=>{
        if(done)return;
        size+=chunk.length;
        if(size>max){done=true;reject(Object.assign(new Error('too large'),{status:413}));req.resume();return;}
        chunks.push(chunk);
      });
      req.on('end',()=>{if(!done){done=true;resolve(Buffer.concat(chunks));}});
      req.on('error',error=>{if(!done){done=true;reject(error);}});
    });
  }
  // Otra web abierta en el mismo navegador no debe poder gastar el cupo ni
  // leer el estado: se exige el propio origen y un Host local.
  function foreign(req){
    const host=String(req.headers.host||'');
    if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host))return true;
    const origin=req.headers.origin;
    return origin!==undefined&&origin!==`http://${host}`;
  }
  async function react(req,res){
    if(!anthropic)return send(res,503,{error:'offline'});
    let payload;
    try{payload=JSON.parse((await readBody(req,LIMITS.json)).toString('utf8'));}
    catch(error){return send(res,error.status===413?413:400,{error:error.status===413?'too_large':'bad_request'});}
    const context=cleanContext(payload?.context);
    if(!context)return send(res,400,{error:'bad_request'});
    if(used()>=limit)return send(res,429,{error:'limit'});
    spend();
    try{send(res,200,await anthropic.react(context,{}));}
    catch(error){send(res,502,{error:['timeout','upstream','invalid'].includes(error?.code)?error.code:'upstream'});}
  }
  async function listen(req,res){
    if(!scribe||!anthropic)return send(res,503,{error:'offline'});
    const mime=String(req.headers['content-type']||'').split(';')[0].trim().toLowerCase();
    if(!/^audio\/[a-z0-9.+-]+$/.test(mime)){req.resume();return send(res,415,{error:'bad_request'});}
    if(used()>=limit||usage.heard>=limit){req.resume();return send(res,429,{error:'limit'});}
    let audio;
    try{audio=await readBody(req,LIMITS.audio);}
    catch(error){return send(res,error.status===413?413:400,{error:error.status===413?'too_large':'bad_request'});}
    if(!audio.length)return send(res,400,{error:'bad_request'});
    spend('heard');
    try{send(res,200,{text:await scribe.transcribe(audio,mime,{})});}
    catch(error){send(res,502,{error:error?.code==='timeout'?'timeout':'upstream'});}
  }
  function serve(pathname,res){
    let relative;
    try{relative=decodeURIComponent(pathname);}catch{return send(res,404,'No encontrado','text/plain; charset=utf-8');}
    if(relative==='/'||relative==='')relative='/index.html';
    const file=path.resolve(root,'.'+path.posix.normalize(relative));
    const inside=path.relative(root,file);
    const parts=inside.split(path.sep);
    if(!inside||inside.startsWith('..')||path.isAbsolute(inside)||parts.some(part=>part.startsWith('.'))||parts[0].toLowerCase()==='server')return send(res,404,'No encontrado','text/plain; charset=utf-8');
    let data;
    try{if(!fs.statSync(file).isFile())throw new Error('no file');data=fs.readFileSync(file);}
    catch{return send(res,404,'No encontrado','text/plain; charset=utf-8');}
    const type=TYPES[path.extname(file).toLowerCase()]||'application/octet-stream';
    if(inside==='index.html'){
      const html=data.toString('utf8');
      return send(res,200,injectAgent(html),type);
    }
    send(res,200,data,type);
  }
  return http.createServer((req,res)=>{
    const pathname=(req.url||'/').split('?')[0];
    if(foreign(req)){req.resume();return send(res,403,{error:'forbidden'});}
    if(pathname==='/api/status'&&req.method==='GET')return send(res,200,{text:!!anthropic,voice:!!(anthropic&&scribe),model:anthropic?.model||null,limit,used:used()});
    if(pathname==='/api/react'&&req.method==='POST')return void react(req,res).catch(()=>send(res,500,{error:'upstream'}));
    if(pathname==='/api/listen'&&req.method==='POST')return void listen(req,res).catch(()=>send(res,500,{error:'upstream'}));
    if(pathname.startsWith('/api/'))return send(res,404,{error:'not_found'});
    if(req.method!=='GET'&&req.method!=='HEAD'){req.resume();return send(res,405,'Método no permitido','text/plain; charset=utf-8');}
    serve(pathname,res);
  });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  // Claves de .env; el entorno del proceso manda si trae valor.
  const env=Object.assign({},...envFiles().map(loadEnv));
  for(const key of ['ANTHROPIC_API_KEY','ELEVENLABS_API_KEY','CLAUDE_MODEL','STICK_DAILY_LIMIT','STICK_PORT'])if(process.env[key])env[key]=process.env[key];
  const port=Number.parseInt(env.STICK_PORT,10)||8770;
  const server=createServer({env});
  server.listen(port,'127.0.0.1',()=>{
    console.log(`Stick en http://127.0.0.1:${port}/`);
    console.log(env.ANTHROPIC_API_KEY?`Reacciones: ${env.CLAUDE_MODEL||'claude-opus-5-5'} · tope diario ${Number.parseInt(env.STICK_DAILY_LIMIT,10)>=0?Number.parseInt(env.STICK_DAILY_LIMIT,10):100}`:'Sin ANTHROPIC_API_KEY: Stick funciona con su repertorio local.');
    console.log(env.ELEVENLABS_API_KEY?'Voz: transcripción con ElevenLabs.':'Sin ELEVENLABS_API_KEY: solo texto.');
  });
}
