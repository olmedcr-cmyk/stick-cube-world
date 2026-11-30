'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const guide=require('../glyph/guide-core.js');
function harness(){
  const elements=new Map(),documentEvents={},timers=new Map();let nextTimer=0,resolveMedia,stopped=0,closed=0;
  function element(id){if(!elements.has(id))elements.set(id,{id,disabled:false,textContent:'',checked:false,events:{},dataset:{},addEventListener(name,fn){this.events[name]=fn;},setAttribute(){},querySelector(){return null;},replaceChildren(){},getContext(){return new Proxy({},{get:()=>()=>{}});}});return elements.get(id);}
  const stateButtons=guide.states.map(state=>{const button=element(state);button.dataset.state=state;return button;});
  const document={getElementById:element,querySelectorAll:()=>stateButtons,addEventListener:(name,fn)=>{documentEvents[name]=fn;},hidden:false};
  const stream={getTracks:()=>[{stop(){stopped++;}}]};
  class AudioContext{resume(){return Promise.resolve();}close(){closed++;return Promise.resolve();}createAnalyser(){return {fftSize:512};}createMediaStreamSource(){return {connect(){}};}}
  const window={GlyphGuide:{...guide,createProvider:()=>({probe:async()=>false})},addEventListener(){}};
  const context=vm.createContext({window,document,AudioContext,navigator:{mediaDevices:{getUserMedia:()=>new Promise(resolve=>{resolveMedia=resolve;})}},matchMedia:()=>({matches:false,addEventListener(){}}),performance:{now:()=>0},AbortController,Float32Array,requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:(fn)=>{timers.set(++nextTimer,fn);return nextTimer;},clearTimeout:id=>timers.delete(id)});
  vm.runInContext(fs.readFileSync(require.resolve('../glyph/preview.js'),'utf8'),context);
  return {element,document,documentEvents,timers,resolve:()=>resolveMedia(stream),get stopped(){return stopped;},get closed(){return closed;}};
}
test('al pasar de micrófono a simulación se apagan pista, contexto, timer y aviso de escucha',async()=>{
  const h=harness(),opening=h.element('microphone').events.click();h.resolve();await opening;
  assert.match(h.element('audio-status').textContent,/volumen/);assert.equal(h.timers.size,1);
  h.element('thinking').events.click();
  assert.equal(h.stopped,1);assert.equal(h.closed,1);assert.equal(h.timers.size,0);assert.equal(h.element('audio-status').textContent,'Micrófono apagado.');
});
test('Detener cancela una petición de permiso pendiente y descarta una pista que llegue tarde',async()=>{
  const h=harness(),opening=h.element('microphone').events.click();
  assert.equal(h.element('stop').disabled,false);h.element('stop').events.click();h.resolve();await opening;
  assert.equal(h.stopped,1);assert.equal(h.timers.size,0);assert.match(h.element('audio-status').textContent,/apagado/);assert.equal(h.element('microphone').disabled,false);
});
test('ocultar la página detiene la escucha y deja el aviso coherente',async()=>{
  const h=harness(),opening=h.element('microphone').events.click();h.resolve();await opening;
  h.document.hidden=true;h.documentEvents.visibilitychange();assert.equal(h.stopped,1);assert.equal(h.closed,1);assert.equal(h.element('audio-status').textContent,'Micrófono apagado.');
});
