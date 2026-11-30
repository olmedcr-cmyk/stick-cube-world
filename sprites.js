/* Reproductor de fuentes extraídas y escenas propias, sin interpolación. */
(function(root){
  'use strict';
  const width=32,height=32;
  const sequences={...root.CubeSheetData.animations,...root.CubeGifData.animations,...root.CubeActivityData.animations};
  const names=['idle','idle2','scratch_head','stretch','sit','mad','motion','cube_turn','dizzy','ready_sleep','sleep','wake_up','bike','juggle','bed_jump','stairs','close_blinds','lights_off'];
  const labels=Object.fromEntries(names.map(name=>[name,sequences[name].label]));
  // El desplazamiento entre cubos es propio; las poses siguen saliendo del sheet.
  const aliases={walk:'motion',wave:'idle2',shake:'cube_turn',tumble:'cube_turn'};
  const resolve=name=>sequences[name]?name:(aliases[name]||'idle');
  const durations=Object.fromEntries(names.map(name=>[name,sequences[name].frames.reduce((ms,f)=>ms+f.durationMs,0)/1000]));
  const animations=Object.fromEntries(names.map(name=>[name,sequences[name].frames]));
  function frameAt(name,timeSeconds,loop=true){
    name=resolve(name);
    const frames=animations[name],total=durations[name]*1000;
    let time=Math.max(0,Number.isFinite(timeSeconds)?timeSeconds*1000:0);
    time=loop?time%total:Math.min(time,total-.00001);
    for(let index=0;index<frames.length;index++){if(time<frames[index].durationMs)return index;time-=frames[index].durationMs;}
    return frames.length-1;
  }
  function draw(ctx,name,frameIndex,x=0,y=0,facing=1,color='#303b32'){
    name=resolve(name);
    const frames=animations[name];
    const frame=frames[((Math.floor(frameIndex)%frames.length)+frames.length)%frames.length];
    ctx.fillStyle=color;
    frame.bitmap.forEach((row,py)=>{for(let px=0;px<width;px++)if(row[px]==='1')ctx.fillRect(Math.round(x)+(facing<0?width-1-px:px),Math.round(y)+py,1,1);});
    return frame;
  }
  function getFrame(name,time,loop=true){name=resolve(name);return animations[name][frameAt(name,time,loop)];}
  root.CubeSprites={width,height,names,labels,animations,sequences,durations,resolve,frameAt,getFrame,draw,
    provenance:'Doce secuencias extraídas del PNG y cuatro GIF aportados: GIF con orden, offsets y duraciones originales; PNG con ritmo y anclaje elegidos. Seis escenas propias de actividades, con cabeza y torso derivados del personaje original; accesorios, articulaciones y tiempos nuevos. Comportamiento entre cubos propio.'};
})(globalThis);
