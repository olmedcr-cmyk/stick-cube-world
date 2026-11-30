'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function load(){
  const context=vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(root,'assets/imported/gif-data.js'),'utf8'),context);
  context.originalGifData=JSON.stringify(context.CubeGifData);
  vm.runInContext(fs.readFileSync(path.join(root,'activities.js'),'utf8'),context);
  return context;
}
const context=load(),data=context.CubeActivityData;
const count=bitmap=>bitmap.reduce((sum,row)=>sum+[...row].filter(value=>value==='1').length,0);
test('las seis escenas caben en el LCD y tienen tiempos y procedencia propios',()=>{
  assert.deepEqual(Object.keys(data.animations),['bike','juggle','bed_jump','stairs','close_blinds','lights_off']);
  for(const sequence of Object.values(data.animations)){
    assert.equal(sequence.scene,true);assert.equal(sequence.kind,'authored');
    assert.equal(sequence.source.basename,'activities.js');
    assert.ok(sequence.durationMs>=3000&&sequence.durationMs<=6000);
    assert.equal(sequence.frames.reduce((sum,frame)=>sum+frame.durationMs,0),sequence.durationMs);
    for(const [index,frame] of sequence.frames.entries()){
      assert.equal(frame.frameIndex,index);assert.ok(frame.durationMs>0);
      assert.equal(frame.bitmap.length,32);
      for(const row of frame.bitmap)assert.match(row,/^[01]{32}$/);
      assert.ok(count(frame.bitmap)>0);
    }
    assert.ok(new Set(sequence.frames.map(frame=>frame.bitmap.join(''))).size>=6);
  }
});
test('la cabeza y el torso mantienen los píxeles de la referencia',()=>{
  const source=context.CubeGifData.animations.scratch_head.frames[0].bitmap;
  const first=data.animations.juggle.frames[0].bitmap;
  for(let y=0;y<5;y++)assert.equal(first[10+y].slice(14,18),source[11+y].slice(14,18));
  for(let y=0;y<7;y++)assert.equal(first[15+y].slice(15,17),source[16+y].slice(15,17));
});
test('la persiana baja sobre todo el cuadrado y oculta al personaje sin filtraciones',()=>{
  const frames=data.animations.close_blinds.frames,closed=data.closedBlindsBitmap;
  const open=frames[0].bitmap,halfway=frames[12].bitmap,last=frames.at(-1).bitmap;
  assert.equal(frames.length,24);
  assert.equal(data.animations.close_blinds.durationMs,3870);
  assert.equal(closed.length,32);
  assert.deepEqual(last,closed);
  // Las lamas llegan a ambos extremos, incluida la barra inferior del LCD.
  for(const row of closed)assert.match(row,/^(0{32}|1{32})$/);
  assert.equal(closed[0],'1'.repeat(32));
  assert.equal(closed[31],'1'.repeat(32));
  // A mitad de bajada ya se oculta la cabeza; las piernas aún quedan visibles.
  for(let y=0;y<=16;y++)assert.match(halfway[y],/^(0{32}|1{32})$/);
  assert.equal(halfway[16],'1'.repeat(32));
  assert.match(halfway[27],/0+1+0+1+0+/);
  assert.ok(open[11].includes('1'));
  assert.equal(halfway[11],'0'.repeat(32));
  assert.ok(open[29].includes('1'));
  assert.equal(closed[29],'0'.repeat(32));
});
test('apagar la luz acaba con tinta mínima clara sobre fondo oscuro',()=>{
  const sequence=data.animations.lights_off;
  assert.equal(sequence.frames[0].background,'light');
  assert.equal(sequence.frames.at(-1).background,'dark');
  assert.equal(count(sequence.frames.at(-1).bitmap),2);
  assert.equal(count(data.darkRoomBitmap),2);
  for(const frame of sequence.frames.filter(frame=>frame.background==='dark'))assert.equal(count(frame.bitmap),2);
});
test('la construcción de fotogramas es determinista y no modifica los importados',()=>{
  const second=load();
  assert.equal(JSON.stringify(data),JSON.stringify(second.CubeActivityData));
  assert.equal(JSON.stringify(context.CubeGifData),context.originalGifData);
});
