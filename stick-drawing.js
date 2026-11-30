/* Primitivas enteras para escenas propias. Copian la cabeza y el torso originales;
   las articulaciones y los objetos se dibujan con píxeles, sin suavizado. */
(function(root){
  'use strict';
  // La fase sale del recorrido, no del reloj. Durante medio ciclo, cx y el
  // retroceso relativo del pie se compensan: el apoyo permanece en el suelo.
  function walkPose(cx,top,distance,facing=1){
    facing=facing<0?-1:1;
    distance=Number.isFinite(distance)?Math.max(0,distance):0;
    const phase=(distance%12)/12,half=(phase*2)%1;
    const bodyTop=top-Math.round(Math.sin(half*Math.PI));
    const feet=[0,.5].map(offset=>{
      const value=distance/12+offset,cycle=Math.floor(value),q=value-cycle;
      const planted=q<.5,u=(q-.5)*2;
      const relative=planted?3-q*12:-3+u*6;
      return {x:cx+facing*relative,y:top+20-(planted?0:Math.sin(u*Math.PI)*3),planted,cycle};
    });
    const legs=feet.map((foot,index)=>{
      const hipX=cx+(index?1:-1),hipY=bodyTop+13;
      return [[(hipX+foot.x)/2+facing*(foot.planted?.6:2),hipY+(foot.y-hipY)*.5-(foot.planted?0:1)],[foot.x,foot.y]];
    });
    const swing=feet.map(foot=>(cx-foot.x)*.8);
    const pose={
      leftLeg:legs[0],rightLeg:legs[1],
      leftArm:[[cx-3+swing[0]*.4,bodyTop+9],[cx-2+swing[0],bodyTop+12]],
      rightArm:[[cx+3+swing[1]*.4,bodyTop+9],[cx+2+swing[1],bodyTop+12]],facing
    };
    return {top:bodyTop,pose,feet,phase};
  }
  function patrol(time,duration,home,span=10){
    const q=Math.max(0,Math.min(1,time/Math.max(.001,duration))),out=.45,back=.55;
    if(q>=1)return{x:home,distance:span*2,facing:-1,walking:false};
    if(q>=out&&q<=back)return{x:home+span,distance:span,facing:1,walking:false};
    const returning=q>back,part=returning?(q-back)/(1-back):q/out;
    return{x:home+span*(returning?1-part:part),distance:span*(returning?1+part:part),facing:returning?-1:1,walking:true};
  }
  function painter(ctx,originX=0,originY=0,color='#303b32',options={}){
    const reference=root.CubeGifData.animations.scratch_head.frames[0].bitmap;
    const pixel=(x,y)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(originX+x),Math.round(originY+y),1,1);};
    function line(x0,y0,x1,y1,width=1){
      [x0,y0,x1,y1]=[x0,y0,x1,y1].map(Math.round);
      if(![x0,y0,x1,y1,width].every(Number.isFinite))throw new Error('Coordenada no finita');
      const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;
      let error=dx+dy;
      for(let limit=0;limit<512;limit++){
        pixel(x0,y0);if(width>=2)pixel(x0+1,y0);
        if(x0===x1&&y0===y1)return;
        const twice=2*error;
        if(twice>=dy){error+=dy;x0+=sx;}
        if(twice<=dx){error+=dx;y0+=sy;}
      }
      throw new Error('Línea fuera de los límites de escena');
    }
    const fill=(x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(originX+x),Math.round(originY+y),Math.round(w),Math.round(h));};
    function rect(x,y,w,h){line(x,y,x+w-1,y);line(x,y+h-1,x+w-1,y+h-1);line(x,y,x,y+h-1);line(x+w-1,y,x+w-1,y+h-1);}
    function ellipse(cx,cy,rx,ry){
      for(let step=0;step<64;step++){const a=step*Math.PI/32;pixel(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry);}
    }
    const circle=(x,y,r)=>ellipse(x,y,r,r);
    function limb(start,joint,end){line(...start,...joint,2);line(...joint,...end,2);}
    function copy(sx,sy,w,h,x,y){for(let py=0;py<h;py++)for(let px=0;px<w;px++)if(reference[sy+py][sx+px]==='1')pixel(x+px,y+py);}
    function person(cx=15,top=10,pose={}){
      const leftArm=pose.leftArm||[[cx-5,top+9],[cx-5,top+11]],rightArm=pose.rightArm||[[cx+4,top+9],[cx+5,top+11]];
      const leftLeg=pose.leftLeg||[[cx-3,top+16],[cx-4,top+20]],rightLeg=pose.rightLeg||[[cx+3,top+16],[cx+4,top+20]];
      limb([cx-2,top+6],...leftArm);limb([cx+2,top+6],...rightArm);
      limb([cx-1,top+13],...leftLeg);limb([cx+1,top+13],...rightLeg);
      for(const foot of [leftLeg[1],rightLeg[1]])line(foot[0]-1,foot[1],foot[0]+1,foot[1]);
      copy(14,11,4,5,cx-1,top);copy(15,16,2,7,cx,top+5);
      line(cx-2,top+5,cx+2,top+5);line(cx-1,top+12,cx+2,top+12);
      // Pip conserva el cuerpo original; la gorra es un accesorio superpuesto.
      if(options.variant==='pip'){fill(cx-1,top-2,4,2);line(cx+(pose.facing<0?-3:-2),top,cx+(pose.facing<0?3:4),top);}
    }
    function walk(cx,top,distance,facing=1,extraPose={}){
      const gait=walkPose(cx,top,distance,facing);
      person(cx,gait.top,{...gait.pose,...extraPose});return gait;
    }
    function source(name,index=0,x=0,y=0){root.CubeSprites.draw(ctx,name,index,originX+x,originY+y,1,color);}
    function star(cx,cy,r=3){line(cx-r,cy,cx+r,cy);line(cx,cy-r,cx,cy+r);if(r>2){pixel(cx-1,cy-1);pixel(cx+1,cy+1);}}
    return{pixel,line,rect,fill,circle,ellipse,person,walk,source,star};
  }
  root.StickDrawing={painter,walkPose,patrol};
  root.StickExtraPacks=[];
})(globalThis);
