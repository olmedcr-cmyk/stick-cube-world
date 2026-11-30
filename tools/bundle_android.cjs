/* Empaqueta únicamente los recursos de Stick; conserva todas las fuentes. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..');
const defaultOutput=path.join(root,'android/app/build/generated/stickAssets');
const defaultResources=path.join(root,'android/app/build/generated/stickRes');
const sources=Object.freeze([
  'single.css','sheet-data.js','assets/imported/gif-data.js','activities.js','sprites.js',
  'stick-drawing.js','extra-scenes-a.js','extra-scenes-b.js','extra-animations.js',
  'room-scenes-play.js','room-scenes-space.js','room-scene-xylophone.js','room-animations.js',
  'pet-engine.js','daily-brain.js','single-renderer.js','single-app.js'
]);
const adapters=Object.freeze(['android-host.js','android-host.css']);
const sha256=value=>crypto.createHash('sha256').update(value).digest('hex');
function makeIndex(source){
  const remove='  <script src="local-mind.js?v=daily1" defer></script>\n';
  const app='  <script src="single-app.js?v=grid1" defer></script>';
  if(!source.includes(remove)||!source.includes(app))throw new Error('La portada cambió: revisar el adaptador Android antes de empaquetar.');
  return source.replace(remove,'')
    .replace('<meta charset="utf-8">','<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; style-src \'self\'; img-src \'self\' data:; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">')
    .replace(app,'  <link rel="stylesheet" href="android-host.css">\n  <script src="android-host.js" defer></script>\n'+app)
    .replace(/\s*<nav class="archive-links"[^>]*>[\s\S]*?<\/nav>/,'');
}
function defaultSnapshot(){
  const context=vm.createContext({});
  const renderSources=sources.filter(file=>file.endsWith('.js')&&!file.startsWith('glyph/')&&!['pet-engine.js','daily-brain.js','single-app.js'].includes(file));
  for(const file of renderSources)vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file,timeout:1000});
  const pixels=Array(48*48).fill('0'),stack=[];
  const canvas={fillStyle:'#cbd7b8',imageSmoothingEnabled:false,save(){stack.push(this.fillStyle);},restore(){this.fillStyle=stack.pop();},beginPath(){},rect(){},clip(){},fillRect(x,y,w,h){
    if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||x+w>48||y+h>48)throw new Error('El frame inicial sale de 48×48.');
    for(let row=y;row<y+h;row++)for(let column=x;column<x+w;column++)pixels[row*48+column]=this.fillStyle==='#303b32'?'1':'0';
  }};
  context.SingleRenderer.draw(canvas,{action:'idle',actionTime:0,actionDuration:2.4,room:{lightsOn:true,blindsClosed:false}});
  return {type:'snapshot',version:1,width:48,height:48,pixels:pixels.join(''),dark:false,label:'A su aire',thought:'Abre Stick para acompañarlo.',energy:82,mood:84,social:72,savedAt:0};
}
function resourceArtwork(snapshot){
  // Las filas del bitmap fuente se convierten en rectángulos: no se redibuja Stick.
  let vectorPath='';
  for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(snapshot.pixels[y*48+x]==='1'){
    const start=x;while(x+1<48&&snapshot.pixels[y*48+x+1]==='1')x++;
    vectorPath+='M'+start+','+y+'h'+(x-start+1)+'v1h-'+(x-start+1)+'z';
  }
  const vector='<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="48dp" android:height="48dp" android:viewportWidth="48" android:viewportHeight="48">\n  <path android:fillColor="#CBD7B8" android:pathData="M0,0h48v48H0z"/>\n  <path android:fillColor="#303B32" android:pathData="'+vectorPath+'"/>\n</vector>\n';
  // PNG RGB con ampliación entera 6× y sin metadatos, fechas ni dependencias.
  const size=288,scanlines=Buffer.alloc((size*3+1)*size),palette=[[203,215,184],[48,59,50]];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const color=palette[Number(snapshot.pixels[Math.floor(y/6)*48+Math.floor(x/6)])];
    for(let c=0;c<3;c++)scanlines[y*(size*3+1)+1+x*3+c]=color[c];
  }
  function chunk(type,data){
    const payload=Buffer.concat([Buffer.from(type),data]);let crc=0xffffffff;
    for(const byte of payload){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
    const header=Buffer.alloc(4),footer=Buffer.alloc(4);header.writeUInt32BE(data.length);footer.writeUInt32BE((crc^0xffffffff)>>>0);
    return Buffer.concat([header,payload,footer]);
  }
  const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=2;
  const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(scanlines,{level:9})),chunk('IEND',Buffer.alloc(0))]);
  return {'drawable/ic_stick.xml':Buffer.from(vector),'drawable-nodpi/widget_preview.png':png};
}
function bundle(output=defaultOutput,resourceOutput){
  output=path.resolve(output);
  resourceOutput=path.resolve(resourceOutput||(output===defaultOutput?defaultResources:path.join(output,'res')));
  if(output===root||!output.includes(path.sep))throw new Error('La salida debe ser una carpeta de derivados.');
  // Sólo se limpia el subdirectorio generado; nunca se recorren carpetas fuente.
  const site=path.join(output,'site');
  if(fs.existsSync(site)&&!fs.existsSync(path.join(output,'bundle-manifest.json')))throw new Error('La salida contiene una carpeta site sin manifiesto propio.');
  fs.rmSync(site,{recursive:true,force:true});fs.mkdirSync(site,{recursive:true});
  const records=[];
  function write(relative,data,source,sourceData=data){
    const target=path.join(output,relative);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data);
    records.push({path:relative,source,sha256:sha256(data),sourceSha256:sha256(sourceData),bytes:Buffer.byteLength(data)});
  }
  const index=fs.readFileSync(path.join(root,'index.html'),'utf8');write('site/index.html',makeIndex(index),'index.html',index);
  for(const source of sources)write('site/'+source,fs.readFileSync(path.join(root,source)),source);
  for(const file of adapters){const source='android/web/'+file;write('site/'+file,fs.readFileSync(path.join(root,source)),source);}
  const snapshot=defaultSnapshot();write('widget-default.json',JSON.stringify(snapshot)+'\n','renderer:idle');
  const resources=[];
  for(const [relative,data] of Object.entries(resourceArtwork(snapshot))){
    const target=path.join(resourceOutput,relative);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data);
    resources.push({path:relative,source:'renderer:idle',sha256:sha256(data),bytes:data.length});
  }
  const manifest={version:1,sourceSurface:'index.html',nativeSize:[48,48],network:false,files:records,resources};
  fs.writeFileSync(path.join(output,'bundle-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  return {output,resourceOutput,files:records.length,bytes:records.reduce((sum,file)=>sum+file.bytes,0),manifest};
}
if(require.main===module){
  const args=process.argv.slice(2);if(args.length&&!(args.length===2&&args[0]==='--out'))throw new Error('Uso: node tools/bundle_android.cjs [--out carpeta]');
  const result=bundle(args.length?args[1]:undefined);console.log(JSON.stringify({output:result.output,files:result.files,bytes:result.bytes}));
}
module.exports={bundle,makeIndex,defaultSnapshot,resourceArtwork,sources,adapters,defaultOutput,defaultResources};
