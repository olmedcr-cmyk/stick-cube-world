/* Catálogo de escenas propias. No modifica ni sustituye las fuentes de Radica. */
(function(root){
  'use strict';
  const categories={viajes:'Entre cuadrados',deportes:'Deportes',juegos:'Juegos',musica:'Música',naturaleza:'Naturaleza',casa:'Casa',taller:'Taller',rutina:'Rutina',curiosidad:'Curiosidad',fantasia:'Fantasía'};
  const entries=root.StickExtraPacks.flat().map((entry,index)=>({...entry,number:index+1}));
  const byId=Object.fromEntries(entries.map(entry=>[entry.id,entry]));
  if(entries.length!==100||Object.keys(byId).length!==100)throw new Error('El repertorio necesita exactamente 100 escenas distintas.');
  for(const entry of entries){
    if(!categories[entry.category]||typeof entry.draw!=='function'||!entry.command||!entry.description||!(entry.duration>0&&entry.duration<=30))throw new Error('Escena incompleta: '+entry.id);
  }
  function draw(ctx,id,time,x=0,y=0,color='#303b32',options={}){
    const entry=byId[id];if(!entry)return false;
    const seconds=Math.min(entry.duration,Math.max(0,Number.isFinite(time)?time:0));
    // Ocho poses por segundo: vocabulario LCD y carga acotada.
    const phase=Math.floor(seconds*8)/8;
    ctx.save();
    if(!entry.travel){ctx.beginPath();ctx.rect(x,y,32,32);ctx.clip();}
    entry.draw(root.StickDrawing.painter(ctx,x,y,color,options),phase,Math.min(1,phase/entry.duration));
    ctx.restore();return true;
  }
  root.StickExtras={entries,byId,categories,draw,provenance:'100 escenas nuevas dibujadas por código con la cabeza y el torso de la referencia aportada. Accesorios, movimientos y duraciones propios; no son animaciones originales recuperadas de Radica.'};
})(globalThis);
