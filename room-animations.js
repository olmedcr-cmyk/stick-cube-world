/* Escenas del cuadrado completo. Conservan la figura fuente y el archivo anterior. */
(function(root){
  'use strict';
  const categories={juegos:'Juegos',deportes:'Deporte',musica:'Música',rutina:'Pequeñas rutinas',ejercicio:'Ejercicio',espacio:'Su espacio',visitas:'Con un vecino'};
  const entries=(root.StickRoomPacks||[]).flat().map(entry=>({...entry,surface:'room'}));
  const byId=Object.fromEntries(entries.map(entry=>[entry.id,entry]));
  if(entries.length!==19||Object.keys(byId).length!==19)throw new Error('Faltan escenas del cuadrado.');
  for(const entry of entries){
    if(!/^[a-z][a-z0-9_]+$/.test(entry.id)||!categories[entry.category]||typeof entry.draw!=='function'||!entry.command||!entry.label||!entry.description||!(entry.duration>0&&entry.duration<=30))throw new Error('Escena incompleta: '+entry.id);
  }
  function draw(ctx,id,time,color='#303b32'){
    const entry=byId[id];if(!entry)return false;
    const seconds=Math.min(entry.duration,Math.max(0,Number.isFinite(time)?time:0));
    const poseTime=Math.floor(seconds*8)/8;
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.beginPath();ctx.rect(0,0,48,48);ctx.clip();
    // Reencuadre entero: el cuerpo mantiene sus píxeles; los anclajes de las
    // escenas ya se han adaptado a paredes8/55 y techo16 del plano lógico.
    entry.draw(root.StickDrawing.painter(ctx,-8,-16,color),poseTime,Math.min(1,poseTime/entry.duration));
    ctx.restore();return true;
  }
  root.StickRoomScenes={entries,byId,categories,draw,provenance:'19 escenas propias basadas en las referencias aportadas: 13 actividades nuevas y 6 refinadas para el cuadrado completo. Cabeza y torso fuente conservados. Poses, objetos y tiempos propios; no se extraen animaciones del hardware ni se reproducen daños del LCD.'};
})(globalThis);
