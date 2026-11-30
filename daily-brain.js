/* Rutinas según la hora local y un proveedor opcional de decisiones.
   No envía mensajes ni identidad. El proveedor sólo puede elegir acciones conocidas. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DailyBrain = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const BASE = [
    ['motion', 'Dar un paseo', 'active'], ['scratch_head', 'Pensar un momento', 'calm'],
    ['stretch', 'Estirarse', 'calm'], ['sit', 'Descansar sentado', 'calm'],
    ['idle2', 'Saludar', 'calm'], ['juggle', 'Hacer malabares', 'active'],
    ['bike', 'Montar en bici', 'active'], ['bed_jump', 'Saltar en la cama', 'active'],
    ['cube_turn', 'Dar una vuelta', 'active'], ['sleep', 'Dormir', 'calm']
  ];
  const PERIOD_LABELS = {morning:'Por la mañana',day:'Durante el día',evening:'Al caer la tarde',night:'Es hora de descansar'};
  const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;
  const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
  const copy = value => JSON.parse(JSON.stringify(value));
  function getPeriod(date) {
    const hour = date instanceof Date && Number.isFinite(date.getTime()) ? date.getHours() : 12;
    return hour >= 6 && hour < 11 ? 'morning' : hour >= 11 && hour < 18 ? 'day' : hour >= 18 && hour < 22 ? 'evening' : 'night';
  }
  function cleanCatalog(catalog) {
    const map = new Map(BASE.map(([id,label,energy])=>[id,{id,label,energy,category:''}]));
    if (Array.isArray(catalog)) for (const entry of catalog.slice(0, 1000)) {
      if (!entry || typeof entry.id !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(entry.id) || entry.travel || map.has(entry.id)) continue;
      if (['close_blinds','lights_off','open_blinds','lights_on','ready_sleep','wake_up'].includes(entry.id)) continue;
      if (typeof entry.label !== 'string' || !entry.label.trim() || !Number.isFinite(entry.duration) || entry.duration <= 0 || entry.duration > 30) continue;
      map.set(entry.id,{id:entry.id,label:entry.label.trim().slice(0,80),energy:entry.energy==='calm'?'calm':'active',category:typeof entry.category==='string'?entry.category.slice(0,30):'',surface:entry.surface==='room'?'room':null});
    }
    return map;
  }
  function validateDecision(candidate, allowedActions) {
    if (!candidate || typeof candidate !== 'object' || typeof candidate.action !== 'string' || !Array.isArray(allowedActions)) return null;
    if (!allowedActions.some(entry => (typeof entry === 'string' ? entry : entry?.id) === candidate.action)) return null;
    if (typeof candidate.thought !== 'string') return null;
    const thought = candidate.thought.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim();
    if (!thought || thought.length > 160 || /[<>]/.test(thought)) return null;
    return {action:candidate.action,thought};
  }
  function createBrain(options = {}) {
    const pet = options.pet;
    if (!pet?.state || typeof pet.decide !== 'function') throw new TypeError('DailyBrain necesita un PetEngine con decide().');
    const entries = cleanCatalog(options.catalog), now = typeof options.now === 'function' ? options.now : () => new Date();
    const initialSeed = (finite(options.seed, 2005) >>> 0) || 2005;
    let seed = initialSeed, clock = 0, enabled = options.enabled !== false, nextAt = 2, nextProviderAt = 0;
    let provider = typeof options.provider?.decide === 'function' ? options.provider : null;
    let pending = null, generation = 0, disposed = false, lastSource = 'routine', lastSuccess = null, lastError = null, manualUntil = 0;
    let decisions = 0, events = [], lastPeriod = getPeriod(readDate());
    const timeoutMs = clamp(finite(options.timeoutMs,4000),10,4000);
    pet.setAutonomous(false);
    function readDate() {
      try {const value=now();return value instanceof Date && Number.isFinite(value.getTime()) ? value : new Date(2000,0,1,12);}
      catch {return new Date(2000,0,1,12);}
    }
    function random() {seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;}
    function emit(event) {events.push(event);if(events.length>24)events.shift();}
    function available(period, energy) {
      let choices=[...entries.values()];
      // Dormir de día sólo se ofrece cuando necesita recuperarse. Un modelo
      // pequeño no debe convertir una mañana con energía en una siesta.
      if(period!=='night'&&energy>=26)choices=choices.filter(entry=>entry.id!=='sleep');
      if (energy < 26) choices=choices.filter(entry=>['sleep','sit','stretch','read_book'].includes(entry.id));
      else if (period==='night') choices=choices.filter(entry=>entry.energy==='calm');
      return choices;
    }
    function context() {
      const date=readDate(),state=pet.state,period=getPeriod(date);
      const needs=Object.fromEntries(['energy','mood','social','curiosity'].map(key=>[key,Math.round(clamp(finite(state[key],70),0,100))]));
      return {hour:date.getHours(),minute:date.getMinutes(),period,needs,currentAction:state.action,
        recentActions:Array.isArray(state.memory?.recentActions)?state.memory.recentActions.filter(id=>entries.has(id)).slice(-4):[],
        allowedActions:available(period,needs.energy).map(({id,label})=>({id,label}))};
    }
    function localDecision(ctx) {
      const favorite=pet.state.memory?.favoriteAction;
      const choices=ctx.allowedActions.map(({id})=>{
        const entry=entries.get(id);let weight=1;
        if (id==='sleep') weight=ctx.period==='night'?100:ctx.needs.energy<26?30:.04;
        else if (ctx.needs.energy<26) weight=id==='sit'?8:1;
        else {
          if (entry.energy==='active') weight=ctx.period==='day'?3:ctx.period==='morning'?2:.5;
          if (ctx.period==='morning'&&['stretch','motion','wash_face','water_plant'].includes(id)) weight*=5;
          if (ctx.period==='evening'&&['read_book','sit','stretch'].includes(id)) weight*=6;
          if (ctx.needs.curiosity>60&&['motion','scratch_head'].includes(id)) weight*=3;
          if (ctx.needs.social<35&&id==='idle2') weight*=5;
          if (id===favorite) weight*=2;
          if (entry.surface==='room') weight*=2;
        }
        if (ctx.recentActions.includes(id)&&id!=='sleep') weight*=.05;
        return {entry,weight};
      });
      let target=random()*choices.reduce((sum,item)=>sum+item.weight,0),chosen=choices[choices.length-1].entry;
      for(const item of choices){target-=item.weight;if(target<=0){chosen=item.entry;break;}}
      const thoughts={sleep:ctx.period==='night'?'Ya es de noche. Me acomodo para dormir.':'Me vendrá bien una siesta para recuperar energía.',motion:'Voy a dar una vuelta por mi rincón.',stretch:'Voy a estirarme un poquito.',sit:'Me siento un momento y respiro tranquilo.',idle2:'¡Hola! Me gusta tenerte cerca.',scratch_head:'Mmm… ¿qué podría probar ahora?'};
      return {action:chosen.id,thought:thoughts[chosen.id]||`Me apetece ${chosen.label.charAt(0).toLowerCase()+chosen.label.slice(1)}.`};
    }
    function cancelPending() {
      generation++;
      if(pending){clearTimeout(pending.timer);pending.abort.abort();pending=null;}
    }
    function mayDecide() {return !disposed&&enabled&&!pet.state.paused&&pet.state.action==='idle'&&!pet.state.room?.blindsClosed&&pet.state.room?.lightsOn!==false&&clock>=manualUntil;}
    function commit(decision,source) {
      if(!mayDecide())return false;
      const ctx=context(),safe=validateDecision(decision,ctx.allowedActions);
      if(!safe||!pet.decide(safe.action,safe.thought))return false;
      decisions++;lastSource=source;nextAt=clock+8+random()*8;
      const event={type:'decision',action:safe.action,thought:safe.thought,source,period:ctx.period};emit(event);
      if(typeof options.onDecision==='function')options.onDecision(copy(event));
      return true;
    }
    function fallback(reason) {
      if(reason)lastError=reason;
      commit(localDecision(context()),'routine');
    }
    function askProvider(ctx) {
      const token=++generation,abort=new AbortController();
      const request={token,abort,timer:null};pending=request;nextProviderAt=clock+60;
      // Un modelo pequeño recibe como máximo 24 opciones. El resto del
      // repertorio sigue disponible para la rutina y rota en consultas futuras.
      const coreIds=new Set(BASE.map(entry=>entry[0]).concat(pet.state.memory?.favoriteAction||[]));
      const core=ctx.allowedActions.filter(entry=>coreIds.has(entry.id)).slice(0,12);
      const remaining=ctx.allowedActions.filter(entry=>!coreIds.has(entry.id)&&!ctx.recentActions.includes(entry.id));
      const offset=remaining.length?(ctx.hour*13+Math.floor(clock/60)*17)%remaining.length:0;
      const rotated=remaining.slice(offset).concat(remaining.slice(0,offset));
      const roomChoices=rotated.filter(entry=>entries.get(entry.id)?.surface==='room').slice(0,6);
      const roomIds=new Set(roomChoices.map(entry=>entry.id));
      const requestContext={...ctx,allowedActions:core.concat(roomChoices,rotated.filter(entry=>!roomIds.has(entry.id)).slice(0,24-core.length-roomChoices.length))};
      function finish(candidate,error) {
        if(disposed||pending!==request||token!==generation)return;
        clearTimeout(request.timer);pending=null;
        if(!mayDecide())return;
        const fresh=context(),decision=validateDecision(candidate,requestContext.allowedActions)&&validateDecision(candidate,fresh.allowedActions);
        if(!error&&ctx.period===fresh.period&&decision&&commit(decision,'local-llm')){lastSuccess={time:clock,period:fresh.period,action:decision.action};lastError=null;}
        else fallback(error||'invalid-decision');
      }
      request.timer=setTimeout(()=>{abort.abort();finish(null,'timeout');},timeoutMs);
      const activeProvider=provider;
      Promise.resolve().then(()=>activeProvider.decide(copy(requestContext),{signal:abort.signal})).then(value=>finish(value,null),()=>finish(null,'unavailable'));
    }
    function update(delta) {
      if(disposed||!Number.isFinite(delta)||delta<=0)return snapshot();
      // El propietario anima PetEngine. Este controlador nunca avanza la mascota.
      pet.setAutonomous(false);
      if(pet.state.paused){cancelPending();return snapshot();}
      if(!enabled)return snapshot();
      clock+=Math.min(delta,.25);
      const ctx=context();
      if(ctx.period!==lastPeriod){lastPeriod=ctx.period;cancelPending();nextAt=Math.min(nextAt,clock+2);}
      const selfSleep=['sleep','ready_sleep'].includes(pet.state.action)&&pet.state.actionOrigin==='self';
      if(selfSleep&&pet.state.action==='sleep'){
        if(ctx.period==='night')pet.state.actionDuration=0;
        else if(pet.state.actionDuration===0){
          if(ctx.needs.energy<26){pet.state.actionDuration=pet.state.actionTime+30;}
          else if(pet.decide('wake_up','Ya es de día. Voy a desperezarme.'))nextAt=clock+10;
        }
      }
      if(pending&&!mayDecide())cancelPending();
      if(!mayDecide()||pending||clock<nextAt)return snapshot();
      if(provider&&clock>=nextProviderAt)askProvider(ctx);
      else fallback();
      return snapshot();
    }
    function notifyUserAction(action) {
      cancelPending();
      const wakingAtNight=context().period==='night'&&(action==='wake_up'||['sleep','ready_sleep'].includes(pet.state.action));
      manualUntil=clock+(wakingAtNight?60:12);nextAt=manualUntil;
    }
    function setEnabled(value) {
      enabled=!!value;cancelPending();pet.setAutonomous(false);
      if(enabled){manualUntil=0;nextAt=clock+2;}
    }
    function setProvider(value) {
      cancelPending();provider=value&&typeof value.decide==='function'?value:null;lastSource='routine';lastSuccess=null;lastError=null;nextAt=Math.max(nextAt,clock+1);
    }
    function snapshot() {
      const ctx=context();return {enabled,period:ctx.period,periodLabel:PERIOD_LABELS[ctx.period],hour:ctx.hour,minute:ctx.minute,time:clock,
        provider:provider?'local-llm':'routine',pending:!!pending,lastSource,lastSuccess:lastSuccess?copy(lastSuccess):null,lastError,
        decisions,nextDecisionIn:Math.max(0,nextAt-clock),nextProviderIn:Math.max(0,nextProviderAt-clock),manualHoldIn:Math.max(0,manualUntil-clock)};
    }
    function takeEvents(){const result=events;events=[];return result;}
    function dispose(){cancelPending();disposed=true;}
    return {update,setEnabled,setProvider,notifyUserAction,snapshot,takeEvents,dispose,getContext:context};
  }
  return {createBrain,getPeriod,validateDecision,periodLabels:{...PERIOD_LABELS}};
});
