/* Escenas propias para el prototipo. La cabeza y el torso se copian del GIF;
   las articulaciones, los objetos y los tiempos de estas seis escenas son nuevos. */
(function(root){
  'use strict';
  const size=32;
  const reference=root.CubeGifData?.animations?.scratch_head?.frames?.[0]?.bitmap;
  if(!reference)throw new Error('activities.js necesita CubeGifData antes de cargarse.');
  const create=()=>Array.from({length:size},()=>Array(size).fill('0'));
  const finish=bitmap=>bitmap.map(row=>row.join(''));
  function pixel(bitmap,x,y,value='1'){
    x=Math.round(x);y=Math.round(y);
    if(x<0||x>=size||y<0||y>=size)throw new Error(`Píxel de actividad fuera del LCD: ${x},${y}`);
    bitmap[y][x]=value;
  }
  function line(bitmap,x0,y0,x1,y1,thickness=1){
    x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
    const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;
    let error=dx+dy;
    while(true){
      pixel(bitmap,x0,y0);
      if(thickness===2)pixel(bitmap,x0+1,y0);
      if(x0===x1&&y0===y1)break;
      const twice=2*error;
      if(twice>=dy){error+=dy;x0+=sx;}
      if(twice<=dx){error+=dx;y0+=sy;}
    }
  }
  function rect(bitmap,x,y,w,h){line(bitmap,x,y,x+w-1,y);line(bitmap,x,y+h-1,x+w-1,y+h-1);line(bitmap,x,y,x,y+h-1);line(bitmap,x+w-1,y,x+w-1,y+h-1);}
  function circle(bitmap,cx,cy,r){
    let x=r,y=0,error=1-r;
    while(x>=y){
      for(const [dx,dy] of [[x,y],[y,x],[-y,x],[-x,y],[-x,-y],[-y,-x],[y,-x],[x,-y]])pixel(bitmap,cx+dx,cy+dy);
      y+=1;
      if(error<0)error+=2*y+1;else{x-=1;error+=2*(y-x)+1;}
    }
  }
  function copySource(bitmap,sx,sy,w,h,x,y){
    for(let py=0;py<h;py++)for(let px=0;px<w;px++)if(reference[sy+py][sx+px]==='1')pixel(bitmap,x+px,y+py);
  }
  function limb(bitmap,start,joint,end){line(bitmap,...start,...joint,2);line(bitmap,...joint,...end,2);}
  // cx es la columna izquierda del torso, igual que x=15 en el GIF de referencia.
  function person(bitmap,cx,top,pose={}){
    const shoulderY=top+6,hipY=top+13,footY=top+20;
    const leftArm=pose.leftArm||[[cx-5,top+9],[cx-5,top+11]];
    const rightArm=pose.rightArm||[[cx+4,top+9],[cx+5,top+11]];
    const leftLeg=pose.leftLeg||[[cx-3,top+16],[cx-4,footY]];
    const rightLeg=pose.rightLeg||[[cx+3,top+16],[cx+4,footY]];
    limb(bitmap,[cx-2,shoulderY],...leftArm);
    limb(bitmap,[cx+2,shoulderY],...rightArm);
    limb(bitmap,[cx-1,hipY],...leftLeg);
    limb(bitmap,[cx+1,hipY],...rightLeg);
    for(const foot of [leftLeg[1],rightLeg[1]])line(bitmap,foot[0]-1,foot[1],foot[0]+1,foot[1]);
    copySource(bitmap,14,11,4,5,cx-1,top);
    copySource(bitmap,15,16,2,7,cx,top+5);
    line(bitmap,cx-2,top+5,cx+2,top+5);
    line(bitmap,cx-1,top+12,cx+2,top+12);
  }
  function frame(bitmap,durationMs=150,background='light'){return{bitmap:finish(bitmap),durationMs,background};}
  function sequence(label,frames,loop=true){
    frames.forEach((item,frameIndex)=>{item.frameIndex=frameIndex;});
    return{label,kind:'authored',scene:true,loop,
      source:{basename:'activities.js',description:'Escena propia; cabeza y torso copiados del GIF Scratch Head aportado por el usuario.',referenceBasename:root.CubeGifData.animations.scratch_head.source.basename},
      timing:'Duraciones elegidas para esta escena propia.',alignment:'Escena completa de 32×32; dibujar en (0,0), sin espejo ni desplazamiento.',
      frames,durationMs:frames.reduce((sum,item)=>sum+item.durationMs,0)};
  }
  function bicycleFrames(){
    const frames=[];
    for(let index=0;index<24;index++){
      const bitmap=create(),angle=index*Math.PI/4;
      // Ruedas, radios, cuadro triangular y manillar.
      for(const cx of [6,25]){
        circle(bitmap,cx,25,5);
        const dx=Math.round(Math.cos(angle)*4),dy=Math.round(Math.sin(angle)*4);
        line(bitmap,cx-dx,25-dy,cx+dx,25+dy);
      }
      line(bitmap,6,25,12,18);line(bitmap,12,18,17,25);line(bitmap,17,25,6,25);
      line(bitmap,12,18,23,18);line(bitmap,23,18,17,25);line(bitmap,23,18,25,25);
      line(bitmap,22,15,24,15);line(bitmap,22,15,23,18);line(bitmap,10,17,15,17);
      const pedalA=[17+Math.round(Math.cos(angle)*3),25+Math.round(Math.sin(angle)*3)];
      const pedalB=[34-pedalA[0],50-pedalA[1]];
      person(bitmap,14,5,{
        leftArm:[[18,14],[22,15]],rightArm:[[20,13],[23,15]],
        leftLeg:[[12,21],pedalB],rightLeg:[[20,20],pedalA],
      });
      line(bitmap,...pedalA,...pedalB);
      line(bitmap,pedalA[0]-1,pedalA[1],pedalA[0]+1,pedalA[1]);
      line(bitmap,pedalB[0]-1,pedalB[1],pedalB[0]+1,pedalB[1]);
      frames.push(frame(bitmap,150));
    }
    return frames;
  }
  function jugglingFrames(){
    const frames=[];
    for(let index=0;index<30;index++){
      const bitmap=create(),phase=index/15;
      const leftLift=Math.round(Math.sin(phase*Math.PI)*2),rightLift=Math.round(Math.sin((phase+1)*Math.PI)*2);
      person(bitmap,15,10,{leftArm:[[9,19],[7,16+leftLift]],rightArm:[[22,19],[23,16+rightLift]]});
      for(let ball=0;ball<3;ball++){
        const flight=(index/30+ball/3)%1;
        const x=7+17*flight;
        const y=15-13*Math.sin(Math.PI*flight);
        // Pelota de tres píxeles por lado: rombo relleno, distinto a cabeza y manos.
        const bx=Math.round(x),by=Math.round(y);
        pixel(bitmap,bx,by);pixel(bitmap,bx-1,by);pixel(bitmap,bx+1,by);pixel(bitmap,bx,by-1);pixel(bitmap,bx,by+1);
      }
      frames.push(frame(bitmap,120));
    }
    return frames;
  }
  function bedFrames(){
    const frames=[];
    const heights=[0,0,-1,-2,0,3,5,6,6,5,3,0,-2,-1,0,0];
    for(let cycle=0;cycle<2;cycle++)for(const lift of heights){
      const bitmap=create(),compressed=lift<0,mattressY=compressed?29:28;
      line(bitmap,3,23,3,31);line(bitmap,28,26,28,31);
      line(bitmap,3,mattressY,28,mattressY);line(bitmap,3,30,28,30);
      line(bitmap,5,27,10,27);line(bitmap,5,26,9,26); // Almohada.
      const top=7-lift;
      const footY=compressed?mattressY-1:27-lift;
      const pose={
        leftArm:[[13,top+7],[12,top+3]],rightArm:[[23,top+7],[24,top+3]],
        leftLeg:[[15,top+16],[14,footY]],rightLeg:[[22,top+16],[23,footY]],
      };
      if(compressed){pose.leftLeg=[[13,25],[15,footY]];pose.rightLeg=[[23,25],[21,footY]];pose.leftArm=[[13,top+8],[12,top+10]];pose.rightArm=[[23,top+8],[24,top+10]];}
      person(bitmap,18,top,pose);
      frames.push(frame(bitmap,130));
    }
    return frames;
  }
  function stairFrames(){
    const frames=[];
    for(let index=0;index<28;index++){
      const bitmap=create();
      line(bitmap,1,31,10,31);line(bitmap,10,31,10,28);line(bitmap,10,28,16,28);
      line(bitmap,16,28,16,25);line(bitmap,16,25,22,25);line(bitmap,22,25,22,22);line(bitmap,22,22,30,22);
      const progress=Math.min(index,24)/24;
      const cx=Math.round(6+18*progress);
      const floor=31-Math.round(progress*9);
      const supportAt=x=>x<10?31:x<16?28:x<22?25:22;
      const gait=index%8;
      const lift=index<24?Math.round(Math.sin(gait/8*Math.PI)*2):0;
      const frontX=Math.min(cx+3,28),backX=Math.max(cx-(index>=24?1:3),2);
      const frontFoot=[frontX,supportAt(frontX)-1-lift];
      const backFoot=[backX,supportAt(backX)-1];
      person(bitmap,cx,floor-21,{
        leftArm:[[cx-3,floor-12],[cx-2,floor-10]],rightArm:[[cx+3,floor-13],[cx+4,floor-15]],
        leftLeg:[[cx-3,Math.round((floor-8+backFoot[1])/2)],backFoot],rightLeg:[[cx+3,Math.round((floor-8+frontFoot[1])/2)-lift],frontFoot],
      });
      frames.push(frame(bitmap,index>=24?220:140));
    }
    return frames;
  }
  function blind(bitmap,closed){
    const height=Math.round(size*closed);
    // La persiana tapa el LCD completo. También sustituye los píxeles claros
    // de cada lama para que no se vea al personaje a través de ella.
    for(let y=0;y<height;y++)bitmap[y].fill(y%3===0||y===height-1?'1':'0');
  }
  function blindFrames(){
    const frames=[];
    for(let index=0;index<24;index++){
      const bitmap=create(),closed=Math.max(0,Math.min(1,(index-3)/17));
      const pull=index<4?0:Math.sin(Math.min(index-4,16)*Math.PI/8);
      const handY=16+Math.round(3*pull);
      person(bitmap,22,10,{leftArm:[[16,18],[12,handY]],rightArm:[[26,19],[27,22]]});
      line(bitmap,12,0,12,handY);pixel(bitmap,11,handY);pixel(bitmap,13,handY);
      blind(bitmap,closed);
      frames.push(frame(bitmap,index>=21?240:150));
    }
    return frames;
  }
  function lamp(bitmap,on){
    line(bitmap,7,1,7,4);line(bitmap,5,4,9,4);line(bitmap,5,4,3,7);line(bitmap,9,4,11,7);line(bitmap,3,7,11,7);
    if(on){line(bitmap,7,9,7,11);line(bitmap,3,9,2,10);line(bitmap,11,9,12,10);}
    rect(bitmap,27,15,4,5);line(bitmap,28,on?16:18,29,on?17:17);
  }
  function lightFrames(){
    const frames=[];
    for(let index=0;index<18;index++){
      const bitmap=create();
      if(index<12){
        lamp(bitmap,true);
        const reach=Math.min(1,index/7),handX=Math.round(24+4*reach),handY=Math.round(22-5*reach);
        person(bitmap,18,10,{leftArm:[[13,19],[12,22]],rightArm:[[24,19],[handX,handY]]});
        frames.push(frame(bitmap,index<8?150:220));
      }else{
        // Tinta clara sobre fondo oscuro: apenas dos ojos; no queda una lámpara encendida.
        pixel(bitmap,18,12);pixel(bitmap,20,12);
        if(index===15||index===16){bitmap[12][18]='0';bitmap[12][20]='0';pixel(bitmap,18,13);pixel(bitmap,20,13);}
        frames.push(frame(bitmap,index===17?700:180,'dark'));
      }
    }
    return frames;
  }
  const closedBlinds=create();blind(closedBlinds,1);
  const darkRoom=create();pixel(darkRoom,18,12);pixel(darkRoom,20,12);
  root.CubeActivityData={schemaVersion:1,width:size,height:size,
    provenance:'Seis escenas propias en píxeles, basadas en las proporciones y la cabeza/torso del Stickman aportado. No son animaciones originales de Radica.',
    closedBlindsBitmap:finish(closedBlinds),darkRoomBitmap:finish(darkRoom),
    animations:{
      bike:sequence('Andar en bici',bicycleFrames()),
      juggle:sequence('Malabares',jugglingFrames()),
      bed_jump:sequence('Saltar en la cama',bedFrames()),
      stairs:sequence('Subir escaleras',stairFrames(),false),
      close_blinds:sequence('Cerrar persianas',blindFrames(),false),
      lights_off:sequence('Apagar la luz',lightFrames(),false),
    },
  };
})(globalThis);
