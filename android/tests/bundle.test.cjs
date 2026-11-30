/* Pruebas de empaquetado y del límite web/nativo; no sustituyen Android real. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),vm=require('node:vm'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'../..'),bundler=require('../../tools/bundle_android.cjs');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const host=fs.readFileSync(path.join(root,'android/web/android-host.js'),'utf8');
function harness(options={}){
  const messages=[],timers=[],listeners={},storage=new Map(Object.entries(options.storage||{}));let now=100000;
  const state={action:'idle',paused:false,energy:82,mood:84,social:72},image=new Uint8ClampedArray(48*48*4);
  function paint(dark=false){for(let i=0;i<image.length;i+=4)image.set(dark?[48,59,50,255]:[203,215,184,255],i);image.set(dark?[203,215,184,255]:[48,59,50,255],image.length-4);}
  paint();
  const elements={
    'single-canvas':{width:48,height:48,getContext:()=>({getImageData:()=>({data:image})})},
    'single-world':{dataset:{tone:'light'}},
    'single-action':{textContent:'A su aire'},
    'single-thought':{textContent:'Mensaje privado que no debe salir'},
    'pause-pet':{addEventListener:(name,callback)=>{listeners['pause:'+name]=callback;}}
  };
  const document={hidden:false,readyState:'loading',getElementById:id=>elements[id]||null,querySelector:()=>null,addEventListener:(name,callback)=>{listeners[name]=callback;}};
  const context=vm.createContext({document,location:{origin:options.origin||'https://appassets.androidplatform.net'},localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>{if(options.blockStorage)throw new Error('blocked');storage.set(key,value);}},StickNative:{postMessage:value=>messages.push(JSON.parse(value))},setInterval:callback=>{timers.push(callback);return timers.length;},clearInterval:()=>{},addEventListener:(name,callback)=>{listeners['window:'+name]=callback;},Date:{now:()=>now},Promise,Uint8ClampedArray,console});
  context.StickApp={pet:{state},save:()=>{}};
  vm.runInContext(host,context,{filename:'android-host.js'});listeners.DOMContentLoaded();
  return{context,state,storage,messages,document,elements,listeners,paint,advance:ms=>{now+=ms;timers.forEach(callback=>callback());}};
}

test('el paquete es determinista y sólo contiene fuentes permitidas, conservadas byte a byte',()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'stick-android-bundle-'));
  try{
    const before=Object.fromEntries(['index.html',...bundler.sources].map(file=>[file,hash(fs.readFileSync(path.join(root,file)))]));
    const first=bundler.bundle(temp),manifest=fs.readFileSync(path.join(temp,'bundle-manifest.json'),'utf8');
    assert.equal(first.files,21);assert.equal(first.manifest.network,false);
    assert.ok(first.manifest.files.every(file=>!file.path.includes('glyph/')),'Stick se empaqueta sin la prueba Glyph');
    assert.deepEqual(first.manifest.resources.map(file=>file.path),['drawable/ic_stick.xml','drawable-nodpi/widget_preview.png']);
    for(const file of first.manifest.resources)assert.equal(hash(fs.readFileSync(path.join(first.resourceOutput,file.path))),file.sha256);
    for(const source of bundler.sources){assert.deepEqual(fs.readFileSync(path.join(temp,'site',source)),fs.readFileSync(path.join(root,source)));assert.equal(before[source],hash(fs.readFileSync(path.join(root,source))));}
    assert.equal(before['index.html'],hash(fs.readFileSync(path.join(root,'index.html'))));
    assert.equal(fs.existsSync(path.join(temp,'site/local-mind.js')),false);
    assert.equal(fs.existsSync(path.join(temp,'site/assets/reference')),false);
    const index=fs.readFileSync(path.join(temp,'site/index.html'),'utf8');
    assert.ok(index.indexOf('android-host.js')<index.indexOf('single-app.js'));
    assert.ok(index.includes("connect-src 'none'"));assert.ok(!index.includes('neighbors.html'));assert.ok(!index.includes('local-mind.js'));
    for(const match of index.matchAll(/(?:src|href)="([^"#]+)"/g)){assert.ok(!/^(https?:|\/\/|file:)/.test(match[1]));assert.ok(fs.existsSync(path.join(temp,'site',match[1].split('?')[0])),match[1]);}
    bundler.bundle(temp);assert.equal(fs.readFileSync(path.join(temp,'bundle-manifest.json'),'utf8'),manifest);
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
});

test('la vista inicial del widget conserva una figura fuente sobre la última fila',()=>{
  const snapshot=bundler.defaultSnapshot();assert.equal(snapshot.pixels.length,2304);assert.match(snapshot.pixels,/^[01]+$/);assert.equal(snapshot.savedAt,0);assert.equal(snapshot.dark,false);assert.ok(snapshot.pixels.slice(-48).includes('1'));assert.ok(snapshot.pixels.split('1').length>50);
});

test('el preview nativo reproduce cada píxel fuente con ampliación entera 6×',()=>{
  const snapshot=bundler.defaultSnapshot(),art=bundler.resourceArtwork(snapshot),png=art['drawable-nodpi/widget_preview.png'];
  assert.deepEqual(png.subarray(0,8),Buffer.from([137,80,78,71,13,10,26,10]));
  const chunks={};for(let offset=8;offset<png.length;){const length=png.readUInt32BE(offset);chunks[png.toString('ascii',offset+4,offset+8)]=png.subarray(offset+8,offset+8+length);offset+=length+12;}
  assert.equal(chunks.IHDR.readUInt32BE(0),288);assert.equal(chunks.IHDR.readUInt32BE(4),288);
  const rows=zlib.inflateSync(chunks.IDAT);assert.equal(rows.length,288*865);
  for(let y=0;y<288;y++){assert.equal(rows[y*865],0);for(let x=0;x<288;x++){
    const color=snapshot.pixels[Math.floor(y/6)*48+Math.floor(x/6)]==='1'?[48,59,50]:[203,215,184];
    assert.deepEqual([...rows.subarray(y*865+1+x*3,y*865+4+x*3)],color);
  }}
  assert.match(art['drawable/ic_stick.xml'].toString(),/android:viewportWidth="48"/);
});

test('la adaptación desactiva red sin borrar mascota, memoria, pausa o cuadrícula',async()=>{
  const stored={version:1,pet:{memory:{userName:'Privado'},energy:40},enabled:false,settings:{useMind:true,showGrid:true}};
  const h=harness({storage:{'stick-daily-v1':JSON.stringify(stored)}}),saved=JSON.parse(h.storage.get('stick-daily-v1'));
  assert.deepEqual(saved,{...stored,settings:{...stored.settings,useMind:false}});
  assert.equal((await h.context.LocalMind.probe()).reason,'offline_android');
  assert.throws(()=>h.context.LocalMind.createProvider(),/no forma parte/);
  const failed=harness({blockStorage:true});assert.equal((await failed.context.LocalMind.probe()).available,false);
});

test('el puente limita frecuencia, envía únicamente el snapshot y no incluye el mensaje visible',()=>{
  const h=harness();assert.equal(h.messages.length,1);
  const first=h.messages[0];assert.equal(first.type,'snapshot');assert.equal(first.pixels.length,2304);assert.equal(first.pixels.at(-1),'1');assert.equal(first.pixels.at(0),'0');assert.ok(!JSON.stringify(first).includes('privado'));
  h.advance(500);assert.equal(h.messages.length,1);h.state.action='motion';h.advance(250);assert.equal(h.messages.length,1);h.advance(250);assert.equal(h.messages.length,2);
  h.advance(29999);assert.equal(h.messages.length,2);h.advance(1);assert.equal(h.messages.length,3);
  h.document.hidden=true;h.advance(60000);assert.equal(h.messages.length,3);h.listeners.visibilitychange();assert.equal(h.messages.length,4);
});

test('captura la polaridad oscura y el estado posterior al botón de pausa',async()=>{
  const h=harness();h.paint(true);h.elements['single-world'].dataset.tone='dark';h.state.action='sleep';h.context.StickAndroid.flush();
  const dark=h.messages.at(-1);assert.equal(dark.dark,true);assert.equal(dark.pixels.at(0),'0');assert.equal(dark.pixels.at(-1),'1');
  h.listeners['pause:click']();h.state.paused=true;h.elements['single-action'].textContent='En pausa';await Promise.resolve();
  assert.equal(h.messages.at(-1).label,'En pausa');
});

test('otros orígenes no publican snapshots ni solicitan widgets al puente',()=>{
  const h=harness({origin:'https://example.com'});assert.equal(h.messages.length,0);assert.equal(h.context.StickAndroid.flush(),false);h.context.StickAndroid.pinWidget();assert.equal(h.messages.length,0);
});

test('la petición de widget se limita hasta recibir respuesta nativa',()=>{
  const h=harness();h.context.StickAndroid.pinWidget();h.context.StickAndroid.pinWidget();assert.equal(h.messages.filter(value=>value.type==='pin-widget').length,1);
  h.context.StickNative.onmessage({data:JSON.stringify({type:'pin-result',supported:true,requested:true})});h.context.StickAndroid.pinWidget();assert.equal(h.messages.filter(value=>value.type==='pin-widget').length,2);
});
