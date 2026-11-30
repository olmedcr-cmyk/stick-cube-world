'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const context=vm.createContext({});
for(const file of ['sheet-data.js','assets/imported/gif-data.js','activities.js','sprites.js','stick-drawing.js','extra-scenes-a.js','extra-scenes-b.js','extra-animations.js','duo-renderer.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
const original=JSON.stringify([context.CubeSheetData,context.CubeGifData,context.CubeActivityData]);
class Pixels{
  constructor(){this.fillStyle='';this.imageSmoothingEnabled=true;this.pixels=new Map();this.stack=[];this.clipping=[0,0,128,64];this.calls=[];}
  save(){this.stack.push({clipping:[...this.clipping],fillStyle:this.fillStyle});}
  restore(){Object.assign(this,this.stack.pop());}
  beginPath(){}
  rect(x,y,w,h){this.path=[x,y,w,h];}
  clip(){const [x,y,w,h]=this.path,[a,b,c,d]=this.clipping;this.clipping=[Math.max(x,a),Math.max(y,b),Math.max(0,Math.min(x+w,a+c)-Math.max(x,a)),Math.max(0,Math.min(y+h,b+d)-Math.max(y,b))];}
  fillRect(x,y,w,h){
    assert.ok([x,y,w,h].every(Number.isFinite));assert.ok([x,y,w,h].every(Number.isInteger),'píxeles enteros');
    assert.ok(w>=0&&h>=0);assert.ok(w<=128&&h<=64);this.calls.push([x,y,w,h,this.fillStyle]);
    const [a,b,c,d]=this.clipping;
    for(let py=Math.max(y,b);py<Math.min(y+h,b+d);py++)for(let px=Math.max(x,a);px<Math.min(x+w,a+c);px++)this.pixels.set(`${px},${py}`,this.fillStyle);
  }
  at(x,y){return this.pixels.get(`${x},${y}`);}
}
const pets=()=>[0,1].map(()=>({state:{action:'idle',actionTime:0,room:{lightsOn:true,blindsClosed:false}}}));
const initial=()=>({connected:true,paused:false,actors:[{id:'stick',home:0,room:0,x:24},{id:'pip',home:1,room:1,x:104}],interaction:null});
function scene(kind,time=1,duration=6,initiator=0){const state=initial();const targets=kind==='high_five'?[56,72]:['help','gift'].includes(kind)?[53,75]:kind==='visit'?(initiator?[16,38]:[90,112]):[46,82];state.actors.forEach((actor,i)=>{actor.x=targets[i];actor.room=actor.x>=64?1:0;});state.interaction={kind,phase:'play',time,duration,initiator};return state;}
test('dos cuadrados planos y una puerta que sólo se abre al conectar',()=>{
  const state=initial(),canvas=new Pixels();
  const report=context.DuoRenderer.draw(canvas,state,pets());
  assert.equal(report.actors.length,2);assert.equal(canvas.at(1,1),'#cbd7b8');assert.equal(canvas.at(65,1),'#dce4cc');
  assert.equal(canvas.at(63,33),'#9bad88');assert.equal(canvas.at(63,40),'#cbd7b8');
  state.connected=false;context.DuoRenderer.draw(canvas,state,pets());assert.equal(canvas.at(63,40),'#9bad88');
  assert.equal(canvas.stack.length,0);assert.equal(canvas.imageSmoothingEnabled,false);
});
test('ocho escenas coordinadas producen dos personajes y como máximo un objeto compartido',()=>{
  const objectFor={ball:'ball',tug:'rope',help:'box',gift:'gift'};
  for(const kind of ['greet','visit','ball','high_five','tug','help','gift','dance'])for(const time of [0,.25,.75,1.25,2,3.8,5.99])for(const initiator of [0,1]){
    const canvas=new Pixels(),state=scene(kind,time,6,initiator),before=JSON.stringify(state);
    const report=context.DuoRenderer.draw(canvas,state,pets());
    assert.equal(report.actors.length,2);assert.equal(report.objects.length,objectFor[kind]?1:0);
    if(objectFor[kind])assert.equal(report.objects[0].type,objectFor[kind]);
    assert.equal(JSON.stringify(state),before,'el render no mueve ni modifica el motor');
    for(const point of canvas.pixels.keys()){const [x,y]=point.split(',').map(Number);assert.ok(x>=0&&x<128&&y>=0&&y<64);}
  }
});
test('la pelota cruza una sola vez la puerta en cada lanzamiento y cambia de receptor',()=>{
  const render=t=>context.DuoRenderer.draw(new Pixels(),scene('ball',t),pets()).objects[0];
  assert.equal(render(0).x,53);assert.ok(render(.875).x>=63&&render(.875).x<=64);
  assert.ok(render(.875).y>=36);assert.ok(render(1.75).x>73);assert.ok(render(2.875).x<65);
  assert.equal(render(0).owner,0);assert.equal(render(1.75).owner,1);
  const pipStarts=context.DuoRenderer.draw(new Pixels(),scene('ball',0,7.2,1),pets()).objects[0];
  assert.equal(pipStarts.owner,1);assert.equal(pipStarts.x,75);
});
test('el regalo pasa del iniciador al receptor sin duplicarse',()=>{
  for(const initiator of [0,1]){
    const start=context.DuoRenderer.draw(new Pixels(),scene('gift',0,4.8,initiator),pets()).objects;
    const end=context.DuoRenderer.draw(new Pixels(),scene('gift',4.5,4.8,initiator),pets()).objects;
    assert.equal(start.length,1);assert.equal(end.length,1);assert.equal(start[0].owner,initiator);assert.equal(end[0].owner,1-initiator);
    assert.ok(initiator===0?end[0].x>start[0].x:end[0].x<start[0].x);
  }
});
test('las manos del choque coinciden y la cuerda es continua entre ambos',()=>{
  let canvas=new Pixels();context.DuoRenderer.draw(canvas,scene('high_five',1,2.4),pets());assert.equal(canvas.at(64,38),'#303b32');
  canvas=new Pixels();context.DuoRenderer.draw(canvas,scene('tug',0,6.4),pets());for(let x=53;x<=75;x++)assert.equal(canvas.at(x,49),'#303b32');
});
test('Pip añade sólo una gorra a la misma fuente y la API anterior conserva su salida',()=>{
  const frame=context.CubeGifData.animations.scratch_head.frames[0],canvas=new Pixels();
  assert.equal(context.DuoRenderer.decorateOriginal(canvas,frame,0,0,'#303b32','stick'),false);assert.equal(canvas.calls.length,0);
  assert.equal(context.DuoRenderer.decorateOriginal(canvas,frame,0,0,'#303b32','pip'),true);
  assert.equal(canvas.calls.length,2);assert.deepEqual(canvas.calls.map(call=>call.slice(0,4)),[[14,9,4,2],[13,11,7,1]]);
  const first=new Pixels(),second=new Pixels();
  context.StickDrawing.painter(first).person();context.StickDrawing.painter(second,0,0,'#303b32',{}).person();assert.deepEqual(first.calls,second.calls);
});
test('las 100 actividades locales conservan sus límites y el viaje queda en su propio cuadrado',()=>{
  for(const entry of context.StickExtras.entries){
    const pp=pets();pp[1].state.action=entry.id;pp[1].state.actionTime=entry.duration*.45;
    const canvas=new Pixels(),report=context.DuoRenderer.draw(canvas,initial(),pp);
    assert.equal(report.actors.length,2);assert.equal(canvas.at(63,40),'#cbd7b8');assert.equal(canvas.stack.length,0);
  }
});
test('persianas completas por habitación y oscuridad sin afectar al vecino',()=>{
  const pp=pets(),canvas=new Pixels();pp[0].state.room.blindsClosed=true;
  context.DuoRenderer.draw(canvas,initial(),pp);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++)assert.equal(canvas.at(x,y),(y%3===0||y===63)?'#303b32':'#cbd7b8');
  assert.equal(canvas.at(65,1),'#dce4cc');pp[0].state.room.blindsClosed=false;pp[0].state.room.lightsOn=false;
  context.DuoRenderer.draw(canvas,initial(),pp);assert.equal(canvas.at(0,0),'#303b32');assert.equal(canvas.at(65,1),'#dce4cc');
});
test('aproximación, regreso y actividad desconocida son finitos y no modifican fuentes',()=>{
  for(const phase of ['approach','return','play']){
    const state=scene('unknown');state.interaction.phase=phase;
    assert.equal(context.DuoRenderer.draw(new Pixels(),state,pets()).actors.length,2);
  }
  assert.equal(JSON.stringify([context.CubeSheetData,context.CubeGifData,context.CubeActivityData]),original);
});
