/* Servidor de ensayo: la portada real con proveedores simulados. No usa
   claves ni red. Sirve para revisar la interfaz y los estados a mano.
   Uso: node tests/reactive-demo-server.mjs [puerto] [tope] [retardo_ms] */
import os from 'node:os';
import path from 'node:path';
import {createServer} from '../server/stick-server.mjs';

const port=Number.parseInt(process.argv[2],10)||8766;
const limit=process.argv[3]||'5';
const delay=Number.parseInt(process.argv[4],10)||1200;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const pick=(ids,wanted)=>wanted.filter(id=>ids.includes(id));
const anthropic={model:'simulado',async react(context){
  await wait(delay);
  const ids=context.allowedActions.map(entry=>entry.id),said=context.said.toLowerCase();
  if(said.includes('falla'))throw Object.assign(new Error('x'),{code:'upstream'});
  if(/triste|fatal|horrible|mal/.test(said))return {emotion:'carinoso',actions:pick(ids,['sit']),needs:{mood:6,social:10,energy:0,curiosity:0}};
  if(/dorm|sueño/.test(said))return {emotion:'sonoliento',actions:pick(ids,['lights_off','sleep']),needs:{mood:0,social:2,energy:0,curiosity:0}};
  if(/despierta/.test(said))return {emotion:'sorprendido',actions:pick(ids,['wake_up','stretch']),needs:{mood:2,social:4,energy:0,curiosity:5}};
  // Como pide el guion real: si le hablan dormido, primero se despierta.
  if(context.asleep)return {emotion:'sorprendido',actions:pick(ids,['wake_up','idle2']),needs:{mood:2,social:6,energy:0,curiosity:4}};
  if(/\?/.test(said))return {emotion:'curioso',actions:pick(ids,['scratch_head','idle2']),needs:{mood:0,social:4,energy:0,curiosity:8}};
  return {emotion:'alegre',actions:pick(ids,['idle2','juggle','bike']),needs:{mood:8,social:6,energy:-4,curiosity:3}};
}};
const scribe={async transcribe(){await wait(600);return 'qué tal el día';}};
createServer({env:{STICK_DAILY_LIMIT:limit},anthropic,scribe,usagePath:path.join(os.tmpdir(),`stick-demo-usage-${port}.json`)})
  .listen(port,'127.0.0.1',()=>console.log(`Ensayo con proveedores simulados en http://127.0.0.1:${port}/ (tope ${limit})`));
