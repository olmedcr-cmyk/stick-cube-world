/* Stick reactivo: entiende un mensaje y contesta sin palabras.
   Este módulo no hace red ni toca el DOM. El transporte se inyecta. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.ReactiveAgent=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const EMOTIONS=Object.freeze(['alegre','curioso','sorprendido','confundido','carinoso','triste','enfadado','orgulloso','sonoliento']);
  const NEEDS=Object.freeze(['mood','social','energy','curiosity']);
  const DIRECT=Object.freeze(['sleep','wake_up','open_blinds','close_blinds','lights_on','lights_off']);
  const LIMITS=Object.freeze({said:500,history:8,actions:3,delta:15,label:80,catalog:400});
  const BASE=[
    ['idle2','Saludar con un pequeño baile'],['scratch_head','Rascarse la cabeza, pensativo'],['stretch','Estirarse'],
    ['sit','Sentarse tranquilo'],['motion','Dar un paseo'],['juggle','Hacer malabares'],['bike','Montar en bici'],
    ['bed_jump','Saltar en la cama'],['cube_turn','Dar una vuelta'],['stairs','Subir las escaleras'],
    ['mad','Poner cara de enfado y negarse'],['dizzy','Marearse'],
    ['sleep','Irse a dormir'],['wake_up','Despertarse'],['open_blinds','Abrir la persiana'],
    ['close_blinds','Bajar la persiana'],['lights_on','Encender la luz'],['lights_off','Apagar la luz']
  ];
  const emotes=Object.freeze({
    alegre:['00110','00101','00100','01100','01100'],
    curioso:['01110','10001','00110','00000','00100'],
    sorprendido:['00100','00100','00100','00000','00100'],
    confundido:['00000','01001','10101','10010','00000'],
    carinoso:['01010','11111','11111','01110','00100'],
    triste:['00100','00100','01110','11111','01110'],
    enfadado:['10001','01010','00000','01010','10001'],
    orgulloso:['00100','01110','11111','01110','01010'],
    sonoliento:['11111','00010','00100','01000','11111'],
    escuchando:['10010','01001','01001','01001','10010'],
    pensando:[['00000','00000','10000','00000','00000'],['00000','00000','10100','00000','00000'],['00000','00000','10101','00000','00000']]
  });
  const idPattern=/^[a-z][a-z0-9_]{0,63}$/;
  const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
  const plain=value=>value.toLocaleLowerCase('es').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();

  // Estas frases cambian el propio funcionamiento (parar, reanudar, nombre,
  // favorito). Se resuelven en el motor local y nunca salen del ordenador.
  function isControl(text){
    if(typeof text!=='string')return false;
    const t=plain(text);
    if(!t)return false;
    return /^(no hagas nada|no te muevas|no hagas mas|deja de jugar|deja de moverte|no sigas)( por favor)?$/.test(t)
      ||/^(para|quieto|quieta|detente|pausa|parar|stop)( por favor)?$/.test(t)
      ||/\b(continua|continuar|reanuda|reanudar)\b|\bsigue jugando\b|\bjuega solo\b|\bdecide tu\b/.test(t)
      ||/^me llamo\s+\S/.test(t)
      ||/\bme (gusta|gustan|encanta|encantan)\b/.test(t);
  }
  function allowedActions(catalog){
    const list=[],seen=new Set();
    const add=(id,label)=>{
      if(typeof id!=='string'||!idPattern.test(id)||seen.has(id)||id==='idle'||id==='ready_sleep')return;
      if(typeof label!=='string'||!label.trim())return;
      seen.add(id);list.push({id,label:label.trim().slice(0,LIMITS.label)});
    };
    for(const [id,label] of BASE)add(id,label);
    for(const entry of (Array.isArray(catalog)?catalog:[]).slice(0,LIMITS.catalog))if(entry&&!entry.travel)add(entry.id,entry.description||entry.label);
    return list;
  }
  function period(date){
    const hour=date instanceof Date&&Number.isFinite(date.getTime())?date.getHours():12;
    return hour>=6&&hour<11?'morning':hour>=11&&hour<18?'day':hour>=18&&hour<22?'evening':'night';
  }
  function buildContext({state,date,allowed,history,said}){
    const valid=date instanceof Date&&Number.isFinite(date.getTime())?date:new Date(2000,0,1,12);
    const needs={};
    for(const key of ['energy','mood','social','curiosity'])needs[key]=Math.round(clamp(Number.isFinite(state?.[key])?state[key]:50,0,100));
    const action=typeof state?.action==='string'&&idPattern.test(state.action)?state.action:'idle';
    return {
      said:typeof said==='string'?said.trim().slice(0,LIMITS.said):'',
      hour:valid.getHours(),minute:valid.getMinutes(),period:period(valid),needs,currentAction:action,
      asleep:action==='sleep'||action==='ready_sleep',lightsOn:state?.room?.lightsOn!==false,blindsClosed:state?.room?.blindsClosed===true,
      history:(Array.isArray(history)?history:[]).slice(-LIMITS.history),
      allowedActions:(Array.isArray(allowed)?allowed:[]).map(({id,label})=>({id,label}))
    };
  }
  function validateReaction(candidate,allowedIds){
    if(!candidate||typeof candidate!=='object'||!Array.isArray(allowedIds))return null;
    if(!EMOTIONS.includes(candidate.emotion))return null;
    const actions=candidate.actions;
    if(!Array.isArray(actions)||actions.length<1||actions.length>LIMITS.actions)return null;
    if(!actions.every(id=>typeof id==='string'&&allowedIds.includes(id)))return null;
    const needs={};
    for(const key of NEEDS){
      const value=candidate.needs&&typeof candidate.needs==='object'?candidate.needs[key]:0;
      needs[key]=typeof value==='number'&&Number.isFinite(value)?Math.round(clamp(value,-LIMITS.delta,LIMITS.delta)):0;
    }
    return {emotion:candidate.emotion,actions:actions.slice(),needs};
  }
  function failure(code){const error=new Error(code);error.code=code;return error;}
  /* Detector de voz para el micrófono abierto. Recibe el nivel (RMS, 0–1) y
     los milisegundos transcurridos; devuelve 'candidate' al primer sonido
     (para empezar a grabar sin perder el arranque), 'cancel' si fue un golpe,
     'start' cuando ya es voz, y 'end' o 'discard' al callar. */
  function createVoiceGate(options={}){
    const startMs=options.startMs??120,endMs=options.endMs??900,minMs=options.minMs??350,maxMs=options.maxMs??20000;
    const calibrateMs=options.calibrateMs??500,windowMs=options.windowMs??400,minLevel=options.minLevel??.02;
    let state='calibrating',floor=0,samples=0,elapsed=0,loudMs=0,candMs=0,voicedMs=0,quietMs=0,totalMs=0;
    const threshold=()=>Math.max(minLevel,Math.min(.08,floor)*3);
    function feed(level,dt){
      if(!Number.isFinite(level)||!Number.isFinite(dt)||dt<=0)return null;
      if(state==='calibrating'){
        floor=(floor*samples+level)/(samples+1);samples++;elapsed+=dt;
        if(elapsed>=calibrateMs)state='idle';
        return null;
      }
      const loud=level>threshold();
      if(state==='idle'){
        if(!loud){floor+=(level-floor)*.02;return null;}
        state='candidate';loudMs=dt;candMs=dt;return 'candidate';
      }
      if(state==='candidate'){
        candMs+=dt;if(loud)loudMs+=dt;
        if(loudMs>=startMs){state='speaking';voicedMs=loudMs;quietMs=0;totalMs=candMs;return 'start';}
        if(candMs>=windowMs){state='idle';return 'cancel';}
        return null;
      }
      totalMs+=dt;
      if(loud){voicedMs+=dt;quietMs=0;}else quietMs+=dt;
      if(totalMs>=maxMs){state='idle';return 'end';}
      if(quietMs>=endMs){state='idle';return voicedMs>=minMs?'end':'discard';}
      return null;
    }
    return {feed,reset(){if(state!=='calibrating')state='idle';},get state(){return state;},get threshold(){return threshold();}};
  }

  /* Estados: idle → listening → thinking → reacting → idle.
     Cada entrada nueva invalida la anterior mediante `generation`. */
  function createAgent(options){
    const {pet,brain,catalog,transport}=options||{};
    if(!pet?.state||typeof pet.enact!=='function'||typeof pet.receive!=='function')throw new TypeError('ReactiveAgent necesita un PetEngine con enact().');
    if(typeof transport?.react!=='function')throw new TypeError('ReactiveAgent necesita un transporte.');
    const now=typeof options.now==='function'?options.now:()=>new Date();
    const timeoutMs=Number.isFinite(options.timeoutMs)?options.timeoutMs:8000;
    const listenTimeoutMs=Number.isFinite(options.listenTimeoutMs)?options.listenTimeoutMs:6000;
    const listenLimit=Number.isFinite(options.listenLimit)?options.listenLimit:20;
    // La portada pasa su propio envío local para conservar pausa y autonomía.
    const receive=typeof options.local==='function'?options.local:text=>pet.receive(text);
    const allowed=allowedActions(catalog),allowedIds=allowed.map(entry=>entry.id);
    let phase='idle',enabled=true,clock=0,generation=0,abort=null;
    let queue=[],emotion=null,emoteUntil=0,gapUntil=0,lastHold=0,listenStart=0;
    let heard='',lastSource='local',lastError=null,turns=[],woke=false;
    const asleep=()=>pet.state.action==='sleep'||pet.state.action==='ready_sleep';
    const lit=()=>pet.state.room?.lightsOn!==false&&!pet.state.room?.blindsClosed;
    // Si la reacción lo despertó, se avisa como despertar: de noche la rutina
    // concede un minuto antes de volver a dormirlo, igual que con la orden local.
    function hold(){lastHold=clock;brain?.notifyUserAction?.(woke?'wake_up':undefined);}
    function enter(next){phase=next;if(next!=='idle')hold();}
    function stop(){generation++;if(abort){abort.abort();abort=null;}queue=[];woke=false;}
    function cancel(){stop();phase='idle';emotion=null;emoteUntil=0;}
    function gesture(name){emotion=name;emoteUntil=clock+1.5;}
    function empty(error){
      phase='idle';gesture('confundido');
      return {source:'empty',text:'',...(error?{error}:{})};
    }
    // Carrera contra un reloj propio: un transporte que ignore abort no
    // puede dejar a Stick pensando para siempre.
    async function call(task,limit){
      const controller=new AbortController();abort=controller;let timer;
      const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(failure('timeout'));},limit);});
      let work;try{work=Promise.resolve(task(controller.signal));}catch(error){work=Promise.reject(error);}
      work.catch(()=>{}); // si gana el reloj, el rechazo tardío ya no interesa
      try{return await Promise.race([work,deadline]);}
      finally{clearTimeout(timer);if(abort===controller)abort=null;}
    }
    function local(text,source,error){
      phase='idle';emotion=null;lastSource=source;
      const result=receive(text)||{};
      return {source,text,reply:result.reply,...(error?{error}:{})};
    }
    function startNext(){
      while(queue.length){
        const id=queue.shift();
        // Dormido, el motor solo acepta órdenes directas; el resto se salta
        // para que la cola no espere a algo que nunca empezará.
        if(asleep()&&!DIRECT.includes(id))continue;
        const wasAsleep=asleep();
        pet.enact(id);gapUntil=clock+.4;
        if(id==='wake_up'&&wasAsleep){woke=true;hold();}
        if(id==='sleep')queue=[];
        return;
      }
      gapUntil=clock+.4;
    }
    async function send(input,spoken=false){
      if(typeof input!=='string'||!input.trim())return {source:'empty',text:''};
      const text=input.trim().slice(0,LIMITS.said);
      stop();
      if(spoken!==true)heard='';
      if(!enabled)return local(text,'local');
      if(isControl(text)){
        phase='idle';emotion=null;lastSource='control';
        const result=receive(text)||{};
        // «Me gusta verte» no es una orden del motor: que la entienda el modelo.
        if(result.recognized)return {source:'control',text,reply:result.reply};
      }
      const token=generation;
      enter('thinking');emotion=null;
      if(!asleep()&&lit())pet.enact('scratch_head');
      const context=buildContext({state:pet.state,date:now(),allowed,history:turns,said:text});
      try{
        const reaction=validateReaction(await call(signal=>transport.react(context,{signal}),timeoutMs),allowedIds);
        if(token!==generation)return {source:'cancelled',text};
        if(!reaction)throw failure('invalid');
        for(const key of NEEDS)pet.state[key]=clamp((Number.isFinite(pet.state[key])?pet.state[key]:50)+reaction.needs[key],0,100);
        turns.push({said:text,emotion:reaction.emotion,actions:reaction.actions.slice()});
        if(turns.length>LIMITS.history)turns=turns.slice(-LIMITS.history);
        lastSource='cloud';lastError=null;emotion=reaction.emotion;queue=reaction.actions.slice();
        enter('reacting');startNext();
        return {source:'cloud',text,reaction};
      }catch(error){
        if(token!==generation)return {source:'cancelled',text};
        lastError=typeof error?.code==='string'?error.code:'offline';
        return local(text,'local',lastError);
      }
    }
    function startListening(){
      if(!enabled)return false;
      stop();emotion=null;heard='';listenStart=clock;enter('listening');
      if(!asleep())pet.enact('idle');
      return true;
    }
    async function stopListening(audio){
      if(phase!=='listening')return {source:'empty',text:''};
      if(!audio||typeof transport.listen!=='function')return empty();
      stop();const token=generation;enter('thinking');
      let text='';
      try{
        const result=await call(signal=>transport.listen(audio,{signal}),listenTimeoutMs);
        if(token!==generation)return {source:'cancelled',text:''};
        text=typeof result?.text==='string'?result.text.replace(/\s+/g,' ').trim().slice(0,LIMITS.said):'';
      }catch(error){
        if(token!==generation)return {source:'cancelled',text:''};
        lastError=typeof error?.code==='string'?error.code:'offline';
        return empty(lastError);
      }
      if(!text)return empty();
      heard=text;
      return send(text,true);
    }
    function update(dt){
      if(!Number.isFinite(dt)||dt<=0)return;
      clock+=dt;
      if(phase==='idle')return;
      if(clock-lastHold>=5)hold();
      if(phase==='listening'){if(clock-listenStart>=listenLimit)cancel();return;}
      if(phase==='thinking'){if(pet.state.action==='idle'&&!asleep()&&lit()&&!pet.state.paused)pet.enact('scratch_head');return;}
      if(clock<gapUntil||!(pet.state.action==='idle'||asleep()))return;
      if(queue.length)startNext();
      else{phase='idle';emoteUntil=clock+1.5;}
    }
    function overlay(){
      if(phase==='listening')return {emote:emotes.escuchando};
      if(phase==='thinking')return {emote:emotes.pensando[Math.floor(clock*3)%3]};
      if(emotion&&(phase==='reacting'||clock<emoteUntil))return {emote:emotes[emotion]};
      return null;
    }
    function setEnabled(value){enabled=!!value;if(!enabled)cancel();}
    const snapshot=()=>({phase,enabled,lastSource,lastError,heard,queue:queue.slice(),emotion:overlay()?emotion:null});
    return {send,startListening,stopListening,cancel,update,overlay,snapshot,setEnabled,history:()=>turns.map(turn=>({...turn,actions:turn.actions.slice()}))};
  }
  return {EMOTIONS,NEEDS,DIRECT,limits:LIMITS,emotes,isControl,allowedActions,buildContext,validateReaction,period,createAgent,createVoiceGate};
});
