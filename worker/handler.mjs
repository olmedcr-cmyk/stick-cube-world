/* Rutas del agente para Cloudflare Workers. Sin APIs de Node: las pruebas
   lo ejecutan tal cual con Request/Response estándar. */
import {createAnthropic,createScribe} from '../server/providers.mjs';
import {cleanContext,LIMITS} from '../server/context.mjs';

const json=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
// El tope diario se cuenta con el día de Madrid.
const madridDay=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());

async function readLimited(request,max){
  const declared=Number(request.headers.get('content-length'));
  if(Number.isFinite(declared)&&declared>max)return null;
  const reader=request.body?.getReader();
  if(!reader)return new Uint8Array(0);
  const chunks=[];let size=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>max){await reader.cancel();return null;}
    chunks.push(value);
  }
  const out=new Uint8Array(size);let offset=0;
  for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.byteLength;}
  return out;
}

export function createHandler(doubles={}){
  return async function handle(request,{env={},usage,assets,today=madridDay}){
    const url=new URL(request.url),pathname=url.pathname;
    if(!pathname.startsWith('/api/'))return assets.fetch(request);
    // Otra web no debe poder gastar el cupo desde el navegador de alguien.
    const origin=request.headers.get('origin');
    if(origin!==null&&origin!==url.origin)return json(403,{error:'forbidden'});
    const anthropic=doubles.anthropic||(env.ANTHROPIC_API_KEY?createAnthropic({apiKey:env.ANTHROPIC_API_KEY,model:env.CLAUDE_MODEL||'claude-opus-5-5'}):null);
    const scribe=doubles.scribe||(env.ELEVENLABS_API_KEY?createScribe({apiKey:env.ELEVENLABS_API_KEY}):null);
    const parsed=Number.parseInt(env.STICK_DAILY_LIMIT,10);
    const limit=Number.isFinite(parsed)&&parsed>=0?parsed:100;
    const day=today();

    if(pathname==='/api/status'&&request.method==='GET'){
      const count=await usage.peek(day);
      return json(200,{text:!!anthropic,voice:!!(anthropic&&scribe),model:anthropic?.model||null,limit,used:Math.min(limit,count.used)});
    }
    if(pathname==='/api/react'&&request.method==='POST'){
      if(!anthropic)return json(503,{error:'offline'});
      const body=await readLimited(request,LIMITS.json);
      if(!body)return json(413,{error:'too_large'});
      let payload;
      try{payload=JSON.parse(new TextDecoder().decode(body));}catch{return json(400,{error:'bad_request'});}
      const context=cleanContext(payload?.context);
      if(!context)return json(400,{error:'bad_request'});
      if(!await usage.spend('used',limit,day))return json(429,{error:'limit'});
      try{return json(200,await anthropic.react(context,{}));}
      catch(error){return json(502,{error:['timeout','upstream','invalid'].includes(error?.code)?error.code:'upstream'});}
    }
    if(pathname==='/api/listen'&&request.method==='POST'){
      if(!scribe||!anthropic)return json(503,{error:'offline'});
      const mime=String(request.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
      if(!/^audio\/[a-z0-9.+-]+$/.test(mime))return json(415,{error:'bad_request'});
      const audio=await readLimited(request,LIMITS.audio);
      if(!audio)return json(413,{error:'too_large'});
      if(!audio.byteLength)return json(400,{error:'bad_request'});
      if((await usage.peek(day)).used>=limit||!await usage.spend('heard',limit,day))return json(429,{error:'limit'});
      try{return json(200,{text:await scribe.transcribe(audio,mime,{})});}
      catch(error){return json(502,{error:error?.code==='timeout'?'timeout':'upstream'});}
    }
    return json(404,{error:'not_found'});
  };
}
