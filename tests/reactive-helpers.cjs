'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const PetEngine=require('../pet-engine.js');
const root=path.join(__dirname,'..');
const source=vm.createContext({});
for(const file of ['sheet-data.js','assets/imported/gif-data.js','activities.js','sprites.js','stick-drawing.js','extra-scenes-a.js','extra-scenes-b.js','extra-animations.js','room-scenes-play.js','room-scenes-space.js','room-scene-xylophone.js','room-animations.js'])
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),source,{filename:file});
// El mismo catálogo que monta single-app.js para la portada.
const catalog=[...source.StickRoomScenes.entries,...source.StickExtras.entries.filter(entry=>!entry.travel&&!source.StickRoomScenes.byId[entry.id])];
const travel=source.StickExtras.entries.filter(entry=>entry.travel);
function createPet(){return PetEngine.createPet({seed:2005,extraAnimations:[...catalog,...travel],animationDurations:source.CubeSprites.durations});}
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};}
const flush=async()=>{for(let i=0;i<5;i++)await new Promise(resolve=>setImmediate(resolve));};
module.exports={catalog,travel,createPet,deferred,flush,source,root};
