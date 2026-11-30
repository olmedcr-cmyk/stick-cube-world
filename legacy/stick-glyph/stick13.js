/* Adaptación propia de Stick: 13×13, máscara circular del Phone (4a) Pro.
   No modifica ni reduce automáticamente los sprites originales de Radica. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.StickGlyph=api;
})(globalThis,function(){
  'use strict';
  const size=13,fps=8;
  const rowWidths=Object.freeze([5,9,11,11,13,13,13,13,13,11,11,9,5]);
  const mask=Object.freeze(Array.from({length:size*size},(_,i)=>{
    const y=Math.floor(i/size),x=i%size,start=(size-rowWidths[y])/2;
    return x>=start&&x<start+rowWidths[y];
  }));
  function frame(draw){
    const pixels=Array(size*size).fill(0);
    function dot(x,y){
      if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=size||y>=size||!mask[y*size+x])throw new Error('Píxel fuera de la matriz visible: '+x+','+y);
      pixels[y*size+x]=1;
    }
    function line(x,y,endX,endY){
      const dx=Math.abs(endX-x),sx=x<endX?1:-1,dy=-Math.abs(endY-y),sy=y<endY?1:-1;let error=dx+dy;
      for(;;){dot(x,y);if(x===endX&&y===endY)break;const e=2*error;if(e>=dy){error+=dy;x+=sx;}if(e<=dx){error+=dx;y+=sy;}}
    }
    draw({dot,line});return pixels.join('');
  }
  function upper(d,offset=0,arms='rest'){
    // El original tiene cabeza 2/4/4/4/2, torso de dos píxeles y piernas largas.
    // Condensamos sus 21 filas en 12, conservando esos rasgos, sin añadir una cara.
    d.line(5+offset,0,6+offset,0);
    d.line(4+offset,1,7+offset,1);
    d.line(5+offset,2,6+offset,2);
    d.line(4+offset,3,7+offset,3);
    d.line(5+offset,4,5+offset,7);d.line(6+offset,4,6+offset,7);
    d.line(3+offset,4,2+offset,5);d.line(8+offset,4,9+offset,5);
    if(arms==='rest'||arms==='fidget'){
      d.dot((arms==='fidget'?2:1)+offset,6);d.dot(10+offset,6);
    }else{
      // Balanceo opuesto a la pierna que avanza; codos siempre legibles.
      d.dot((arms==='forward'?3:2)+offset,6);
      d.dot((arms==='forward'?9:8)+offset,6);
    }
  }
  const idle=Array.from({length:8},(_,i)=>frame(d=>{
    upper(d,0,i>=6?'fidget':'rest');
    d.line(4,7,7,7);
    d.line(3,8,4,8);d.line(7,8,8,8);
    d.line(3,9,3,11);d.dot(2,11);
    d.line(8,9,8,11);d.dot(9,11);
  }));
  // Apoyo fijo, despegue, rodilla alta y aterrizaje. El torso avanza tres columnas.
  // Cada extremo coincide con el primer fotograma reflejado: el giro no teleporta.
  const forward=Array.from({length:8},(_,i)=>frame(d=>{
    const offset=-1+Math.floor(i/2);
    upper(d,offset,i<4?'forward':'back');
    const leftX=[3,3,3,3,3,4,5,6][i],leftY=[11,11,11,11,10,9,10,11][i];
    const rightX=[6,7,8,9,9,9,9,9][i],rightY=[11,10,9,11,11,11,11,11][i];
    const leftKnee=[3,3,4,4,5,5,6,6][i],rightKnee=[6,6,7,8,8,8,9,9][i];
    const leftKneeY=i===5?8:9,rightKneeY=i===2?8:9;
    d.line(5+offset,7,leftKnee,leftKneeY);d.line(leftKnee,leftKneeY,leftX,leftY);d.dot(leftX-1,leftY);
    d.line(6+offset,7,rightKnee,rightKneeY);d.line(rightKnee,rightKneeY,rightX,rightY);d.dot(rightX+1,rightY);
  }));
  const mirror=bits=>Array.from({length:size},(_,y)=>bits.slice(y*size,(y+1)*size).split('').reverse().join('')).join('');
  const walk=[...forward,...forward.map(mirror)];
  const sleep=Array.from({length:8},(_,i)=>frame(d=>{
    // La cabeza 2/4/2 se gira, con las mismas ocho luces, al acostarse.
    d.dot(2,8);d.line(1,9,3,9);d.line(1,10,3,10);d.dot(2,11);
    d.dot(4,10);d.line(5,9,7,9);d.line(5,10,8,10);d.line(5,11,6,11);
    d.line(8,9,9,10);d.line(9,11,10,11);
    if(i<4){d.line(8,4,10,4);d.dot(9,5);d.line(8,6,10,6);}
  }));
  const animations=Object.freeze({idle:Object.freeze(idle),walk:Object.freeze(walk),sleep:Object.freeze(sleep)});
  function chooseAction(hour,minute){
    if(!Number.isInteger(hour)||hour<0||hour>23||!Number.isInteger(minute)||minute<0||minute>59)throw new TypeError('Hora no válida');
    return hour>=22||hour<7?'sleep':minute%3===0?'walk':'idle';
  }
  function at(action,elapsedMs){
    if(!Object.hasOwn(animations,action)||!Number.isFinite(elapsedMs)||elapsedMs<0)throw new TypeError('Animación no válida');
    return animations[action][Math.floor(elapsedMs*fps/1000)%animations[action].length];
  }
  return Object.freeze({size,fps,rowWidths,mask,animations,chooseAction,at});
});
