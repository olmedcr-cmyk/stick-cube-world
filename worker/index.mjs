/* Entrada del Worker: archivos estáticos de la portada y rutas del agente.
   El contador diario vive en un Durable Object para que el tope sea exacto. */
import {DurableObject} from 'cloudflare:workers';
import {createHandler} from './handler.mjs';

export class Usage extends DurableObject{
  async peek(day){
    const saved=await this.ctx.storage.get('usage');
    return saved&&saved.day===day?{used:saved.used,heard:saved.heard}:{used:0,heard:0};
  }
  // Comprobar y gastar en una sola llamada: dos peticiones a la vez no saltan el tope.
  async spend(kind,limit,day){
    const count={day,...await this.peek(day)};
    if(kind!=='used'&&kind!=='heard')return false;
    if(count[kind]>=limit)return false;
    count[kind]++;
    await this.ctx.storage.put('usage',count);
    return true;
  }
}

const handle=createHandler();
export default {
  fetch(request,env){
    const usage=env.USAGE.get(env.USAGE.idFromName('diario'));
    return handle(request,{env,usage,assets:env.ASSETS});
  }
};
