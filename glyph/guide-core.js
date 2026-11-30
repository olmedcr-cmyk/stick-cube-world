/* Sonda conversacional: matriz física, proveedor local y contexto acotado. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.GlyphGuide=api;})(globalThis,function(){
  'use strict';
  const rowWidths=Object.freeze([5,9,11,11,13,13,13,13,13,11,11,9,5]);
  const mask=Object.freeze(Array.from({length:169},(_,i)=>Math.abs(i%13-6)<=(rowWidths[Math.floor(i/13)]-1)/2));
  const states=Object.freeze(['idle','listening','thinking','speaking']);
  const endpoint='http://127.0.0.1:11434',model='qwen2.5:7b';
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number.isFinite(v)?v:min));
  function render(state,time,level=0,bands=null){
    if(!states.includes(state)||!Number.isFinite(time)||time<0)throw new TypeError('Estado de sonda no válido');
    if(bands!==null&&(!Array.isArray(bands)||bands.length!==7))throw new TypeError('Se necesitan siete bandas de audio');
    level=clamp(level,0,1);const pixels=Array(169).fill(0),t=time/1000;
    function point(x,y,value){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>12||y>12||!mask[y*13+x])return;pixels[y*13+x]=Math.max(pixels[y*13+x],Math.round(clamp(value,0,255)));}
    // Siete barras separadas, centradas en la misma línea y recortadas al círculo.
    // Cada banda tiene su propio ritmo: no se escala una forma rígida en bloque.
    const maxHeights=[2,4,5,5,5,4,2];
    for(let i=0;i<7;i++){
      let height,power;
      if(state==='idle'){
        height=i===3&&Math.sin(t*1.6)>.35?1:0;
        power=80+40*(.5+.5*Math.sin(t*1.6-i*.3));
      }else if(state==='thinking'){
        const crest=.5+.5*Math.sin(t*2.8-i*.9);
        height=Math.round(Math.min(3,maxHeights[i])*crest*crest);power=110+110*crest;
      }else{
        const rhythm=.25+.75*(.6*(.5+.5*Math.sin(t*5.4+i*1.2))+.4*(.5+.5*Math.sin(t*8.1-i*.8)));
        const amplitude=state==='listening'&&bands?clamp(bands[i],0,1):Math.sqrt(level)*rhythm;
        height=Math.round(maxHeights[i]*amplitude);power=155+90*amplitude;
      }
      for(let y=6-height;y<=6+height;y++)point(i*2,y,power-(height?Math.abs(y-6)/height*30:0));
    }
    return pixels;
  }
  function normalizeMessages(history,text){
    if(typeof text!=='string'||!text.trim()||text.length>800)throw new TypeError('Escribe entre 1 y 800 caracteres.');
    const past=(Array.isArray(history)?history:[]).filter(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string').slice(-8).map(m=>({role:m.role,content:m.content.slice(0,1200)}));
    return [{role:'system',content:'Eres Sonda, un asistente conversacional cercano y conciso. Habla en español en una o dos frases, sin Markdown. Propón un paso pequeño y concreto según la petición. No repitas saludos ni hagas preguntas genéricas si ya tienes información suficiente. Si falta un dato imprescindible, pregunta por ese dato. Eres un prototipo local: no tienes acceso a sensores, ubicación, archivos, navegación ni acciones del teléfono. No afirmes ver, oír o ejecutar algo que no esté en el texto. No eres Stick ni su mascota.'},...past,{role:'user',content:text.trim()}];
  }
  function createProvider({fetchImpl=globalThis.fetch,timeout=25000}={}){
    let busy=false;
    async function request(path,payload,signal){
      if(signal?.aborted)throw new Error('cancelled');
      const controller=new AbortController();let timer,rejectCancel;
      const cancelled=new Promise((_,reject)=>{rejectCancel=reject;});
      const abort=()=>{controller.abort();rejectCancel(new Error('cancelled'));};
      signal?.addEventListener('abort',abort,{once:true});
      const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('timeout'));},timeout);});
      try{return await Promise.race([(async()=>{
        const response=await fetchImpl(endpoint+path,{method:payload?'POST':'GET',headers:payload?{'Content-Type':'application/json'}:{},body:payload?JSON.stringify(payload):undefined,signal:controller.signal,credentials:'omit',cache:'no-store',mode:'cors'});
        if(!response.ok)throw new Error('unavailable');
        return response.json();
      })(),cancelled,deadline]);}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
    }
    return {
      async probe(){try{const result=await request('/api/tags');return result.models?.some(m=>m.name===model&&!m.remote_host&&!m.remote_model)||false;}catch{return false;}},
      async reply(history,text,{signal}={}){
        if(busy)throw new Error('busy');
        const messages=normalizeMessages(history,text);busy=true;
        try{
          const result=await request('/api/chat',{model,stream:false,keep_alive:'5m',options:{num_predict:220,num_ctx:2048,temperature:.45},messages},signal);
          if(signal?.aborted)throw new Error('cancelled');
          const answer=result?.message?.content;
          if(typeof answer!=='string'||!answer.trim()||answer.length>3000)throw new Error('invalid_response');
          return answer.trim().slice(0,1200);
        }finally{busy=false;}
      }
    };
  }
  return Object.freeze({mask,rowWidths,states,render,createProvider,normalizeMessages,model,endpoint});
});
