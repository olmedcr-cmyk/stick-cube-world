'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {source,root}=require('./reactive-helpers.cjs');
const ReactiveAgent=require('../reactive-agent.js');
vm.runInContext(fs.readFileSync(path.join(root,'single-renderer.js'),'utf8'),source,{filename:'single-renderer.js'});
const {draw,colors}=source.SingleRenderer;
function paint(state,options){
  const pixels=Array.from({length:48},()=>Array(48).fill(null)),stack=[];
  const ctx={fillStyle:colors.paper,imageSmoothingEnabled:false,save(){stack.push(this.fillStyle);},restore(){this.fillStyle=stack.pop();},beginPath(){},rect(){},clip(){},
    fillRect(x,y,w,h){for(let row=Math.max(0,y);row<Math.min(48,y+h);row++)for(let col=Math.max(0,x);col<Math.min(48,x+w);col++)pixels[row][col]=this.fillStyle;}};
  draw(ctx,state,options);return pixels;
}
const state=(room={})=>({action:'idle',actionTime:0,actionDuration:0,room:{lightsOn:true,blindsClosed:false,...room}});
const emote=ReactiveAgent.emotes.carinoso;
const region=pixels=>emote.map((row,y)=>[...row].map((_,x)=>pixels[22+y][34+x]));

test('el símbolo se dibuja en tinta junto a la cabeza',()=>{
  const plain=paint(state(),{}),marked=paint(state(),{emote});
  emote.forEach((row,y)=>[...row].forEach((bit,x)=>assert.equal(marked[22+y][34+x],bit==='1'?colors.ink:plain[22+y][34+x],`${x},${y}`)));
  let differences=0;
  for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(plain[y][x]!==marked[y][x]){differences++;assert.ok(x>=34&&x<39&&y>=22&&y<27);}
  assert.ok(differences>0);
});
test('a oscuras se dibuja en claro y con la persiana bajada no se dibuja',()=>{
  const dark=paint(state({lightsOn:false}),{emote});
  emote.forEach((row,y)=>[...row].forEach((bit,x)=>{if(bit==='1')assert.equal(dark[22+y][34+x],colors.paper);}));
  assert.deepEqual(paint(state({blindsClosed:true}),{emote}),paint(state({blindsClosed:true}),{}));
});
test('un símbolo mal formado se ignora y la caricia sigue funcionando sin él',()=>{
  const plain=paint(state(),{});
  for(const bad of [['1'],'11111',[1,2,3,4,5],null])assert.deepEqual(paint(state(),{emote:bad}),plain);
  assert.notDeepEqual(region(paint(state(),{touched:true})),region(plain));
  assert.deepEqual(region(paint(state(),{touched:true,emote})),region(paint(state(),{emote})));
});
