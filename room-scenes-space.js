/* Escenas propias para el cuadrado compacto de 48×48. Las coordenadas lógicas
   x=8…55, y=16…63 se trasladan (-8,-16), conservando el tamaño del personaje.
   Cabeza y torso se copian mediante StickDrawing; no se modifican las fuentes.
   Los visitantes se rasterizan sólo dentro del cuadrado al cruzar un borde. */
(function(root){
  'use strict';
  const entries=[],TAU=Math.PI*2,BASE=63,TOP=43;
  const clamp=q=>Math.max(0,Math.min(1,q));
  const mix=(a,b,q)=>a+(b-a)*clamp(q);
  const wave=(t,speed=1)=>Math.sin(t*TAU*speed);
  const progress=(t,start,end)=>clamp((t-start)/(end-start));
  function add(id,label,category,description,command,keywords,duration,energy,draw){
    entries.push({id,label,category,description,command,keywords:[...new Set([label,command,...keywords])],duration,energy,draw});
  }
  function arms(cx,top,left,right){
    return {leftArm:[[cx-4,top+8],left],rightArm:[[cx+4,top+8],right]};
  }
  // Remapea píxeles enteros, sin transformar ni suavizar el Canvas. Permite
  // revelar una visita desde el borde y copiar el mismo cuerpo boca abajo.
  function boundedPainter(p,{inverted=false,variant}={}){
    const canvas={fillStyle:'',fillRect(x,y,width,height){
      for(let yy=y;yy<y+height;yy++)for(let xx=x;xx<x+width;xx++){
        const py=inverted?79-yy:yy;
        if(xx>=8&&xx<=55&&py>=16&&py<=63)p.pixel(xx,py);
      }
    }};
    return root.StickDrawing.painter(canvas,0,0,'#303b32',{variant});
  }
  function approach(p,from,to,t,start,end,pose){
    const q=progress(t,start,end),x=mix(from,to,q),distance=Math.abs(x-from);
    if(q>0&&q<1)p.walk(x,TOP,distance,to<from?-1:1,pose||{});
    else p.person(x,TOP,pose||{});
    return x;
  }
  function ball(p,x,y){p.circle(x,y,2);p.pixel(x,y);}
  function doorway(p,side,open){
    if(!open)return;
    const x=side==='left'?8:55;
    // El propio borde es la pared; sólo se ve el pequeño dintel al abrir.
    p.line(side==='left'?8:52,39,side==='left'?11:55,39);
    p.pixel(x,40);
  }

  add('wall_stretch','Estirarse contra la pared','ejercicio',
    'Apoya las manos en el borde derecho y estira una pierna sin separar el otro pie de la base.',
    'Estírate contra la pared',['stretching','ejercicio de stretching','ejercicio de estiramiento','estiramiento en la pared','stretching en la pared','estira contra la pared'],12,'calm',(p,t)=>{
      if(t<2.2){approach(p,31,45,t,0,2.2);return;}
      if(t>9.8){approach(p,45,31,t,9.8,12);return;}
      const stretch=progress(t,2.2,3.2)*(1-progress(t,8.8,9.8));
      const rear=mix(41,35,stretch),front=49;
      p.person(45,TOP,{
        leftArm:[[49,49],[54,47]],rightArm:[[50,52],[54,51]],
        leftLeg:[[40,58],[rear,BASE]],rightLeg:[[48,58],[front,BASE]]
      });
    });

  add('push_box','Llevar una caja hasta la pared','espacio',
    'Empuja una caja sobre la base hasta que toca el borde derecho, comprueba que ya no avanza y vuelve.',
    'Empuja la caja hasta la pared',['empuja la caja','mueve una caja','mover una caja','mueve la caja','empujar caja'],12,'active',(p,t)=>{
      const displacement=7*progress(t,.8,5.2),boxX=39+displacement;
      p.rect(Math.round(boxX),54,10,10);p.line(Math.round(boxX)+4,54,Math.round(boxX)+4,57);
      const cx=31+displacement;
      if(t<.8){
        p.person(31,TOP,arms(31,TOP,[27,55],[38,56]));
      }else if(t<5.2){
        p.walk(cx,TOP,displacement,1,{leftArm:[[cx+3,53],[boxX-1,58]],rightArm:[[cx+5,51],[boxX-1,55]]});
      }else if(t<8.4){
        const pressing=t<6.8;
        p.person(38,TOP,pressing?{leftArm:[[42,53],[45,58]],rightArm:[[43,51],[45,55]]}:{});
      }else approach(p,38,31,t,8.4,12);
    });

  add('clean_window','Limpiar todo el cristal','espacio',
    'Recorre el frente del cuadrado con una escobilla larga, limpiando arriba, en medio y junto a la base.',
    'Limpia los cristales',['limpia el cristal','limpia la ventana','limpiar cristales','limpia todo el cuadrado','limpia el vidrio'],13,'active',(p,t)=>{
      const active=progress(t,.75,11.25),pass=Math.min(2,Math.floor(active*3)),part=active===1?1:active*3-pass;
      const rightward=pass!==1,brushX=mix(rightward?14:49,rightward?49:14,part),brushY=[24,40,55][pass];
      // Pequeñas marcas en el propio cristal, nunca una ventana interior.
      for(let band=0;band<3;band++)for(let mark=0;mark<5;mark++){
        const x=12+mark*9,y=[24,40,55][band];
        const cleaned=band<pass||(band===pass&&(rightward?x<brushX+5:x>brushX-5));
        if(!cleaned&&t<11.25){p.line(x,y-2,x+2,y);p.pixel(x+3,y+2);}
      }
      if(t<.75){approach(p,31,17,t,0,.75);return;}
      if(t>=11.25){approach(p,47,31,t,11.25,13);return;}
      const cx=Math.max(17,Math.min(47,brushX));
      const distance=pass*30+Math.abs(cx-(rightward?17:47));
      const gripX=Math.min(52,cx+4),gripY=50;
      p.walk(cx,TOP,distance,rightward?1:-1,arms(cx,TOP,[cx-2,51],[gripX,gripY]));
      p.line(gripX,gripY,brushX,brushY+1);
      p.line(brushX-6,brushY,brushX+6,brushY);
      p.line(brushX-5,brushY+1,brushX+5,brushY+1);
    });

  add('wall_peek','Curiosear por el borde','espacio',
    'Se acerca a la pared izquierda, apoya una mano, mira al otro lado y regresa a su sitio.',
    'Mira por el borde',['asómate por el borde','asomate por la pared','mira la pared','curiosea por el borde'],10,'calm',(p,t)=>{
      if(t<2.5){approach(p,31,14,t,0,2.5);return;}
      if(t>7.5){approach(p,14,31,t,7.5,10);return;}
      const peek=progress(t,2.5,3.2)*(1-progress(t,6.8,7.5));
      p.person(mix(14,12,peek),TOP,{
        leftArm:[[9,49],[8,45]],rightArm:[[17,50],[18,53]],
        leftLeg:[[11,59],[10,BASE]],rightLeg:[[16,59],[17,BASE]]
      });
      if(t>4&&t<6.5){p.pixel(8,36);p.line(9,34,11,33);}
    });

  add('ceiling_tap','Tocar el techo','espacio',
    'Sube una escalera apoyada en la base, toca el límite superior con la mano y vuelve a bajar.',
    'Toca el techo',['sube a tocar el techo','sube la escalera del techo','comprueba el techo','tocar techo'],14,'active',(p,t)=>{
      p.line(24,16,24,63);p.line(39,16,39,63);
      for(let y=63;y>=16;y-=7)p.line(24,y,39,y);
      const ascent=progress(t,1,5.5)*(1-progress(t,8.5,13)),distance=21*ascent,top=TOP-distance;
      const leftFoot=63-7*Math.floor((distance+1e-7)/7),rightFoot=63-7*Math.floor((distance+3.5)/7);
      const leftHand=49-7*Math.floor((distance+1e-7)/7),rightHand=49-7*Math.floor((distance+3.5)/7);
      const tap=t>=5.5&&t<=8.5;
      p.person(31,top,{
        leftArm:[[26,top+8],[24,leftHand]],
        rightArm:tap?[[36,top+4],[38,t>6&&t<8?16:19]]:[[37,top+8],[38,rightHand]],
        leftLeg:[[28,top+16],[27,leftFoot]],rightLeg:[[35,top+16],[35,rightFoot]]
      });
    });

  add('ceiling_neighbor','Saludar al vecino de arriba','visitas',
    'Un vecino se asoma boca abajo desde el borde superior; se miran y se saludan antes de despedirse.',
    'Saluda al vecino de arriba',['mira al vecino de arriba','mírense arriba y abajo','mira arriba','vecino arriba','uno arriba y otro abajo'],12,'calm',(p,t)=>{
      const arriving=progress(t,.7,2.5),leaving=progress(t,9,11.3),reveal=arriving*(1-leaving);
      const greeting=t>2.5&&t<9;
      p.person(31,TOP,greeting?{
        leftArm:[[26,49],[25,53]],rightArm:[[37,45],[39,39+wave(t,1.2)*2]]
      }:{});
      if(reveal>0){
        p.line(24,16,40,16);
        const visitor=boundedPainter(p,{inverted:true,variant:'pip'}),top=TOP+27*(1-reveal);
        visitor.person(31,top,greeting?{
          leftArm:[[25,top+4],[23,top-3+wave(t+.2,1.2)*2]],
          rightArm:[[36,top+9],[37,top+11]]
        }:{});
      }
    });

  add('room_greeting','Una visita en su cuadrado','visitas',
    'Pip entra por el borde derecho, ambos se saludan y chocan una mano antes de que vuelva a su casa.',
    'Saluda a Pip en tu cuadrado',['salúdense juntos','saluda al vecino','dos juntos en el cubo','recibe una visita','que venga Pip'],12,'calm',(p,t)=>{
      const hostX=t<2?mix(31,21,t/2):t>10?mix(21,31,(t-10)/2):21;
      const guestX=t<3?mix(64,44,progress(t,.5,3)):t>9?mix(44,64,progress(t,9,11.5)):44;
      const visitor=boundedPainter(p,{variant:'pip'}),greeting=t>=3&&t<6.5,highFive=t>=6.5&&t<8.6;
      doorway(p,'right',t>.5&&t<11.5);
      if(t<2||t>10)p.walk(hostX,TOP,t<2?31-hostX:10+hostX-21,t<2?-1:1);
      else p.person(hostX,TOP,highFive?{rightArm:[[27,49],[32,44]]}:greeting?{rightArm:[[27,47],[30,40+wave(t,1.1)*2]]}:{});
      if(guestX<64){
        if(t<3||t>9)visitor.walk(guestX,TOP,t<3?64-guestX:20+guestX-44,t<3?-1:1);
        else visitor.person(guestX,TOP,highFive?{leftArm:[[38,49],[32,44]]}:greeting?{leftArm:[[38,47],[35,40-wave(t,1.1)*2]]}:{});
      }
    });

  add('room_ball_pair','Pasarse la pelota en casa','visitas',
    'Un vecino entra en su cuadrado y ambos se pasan una sola pelota de mano a mano; después se despiden.',
    'Pasa la pelota a Pip',['juega con Pip a la pelota','dos jugando con una pelota','pásense la pelota','pasarse la pelota','pelota con el vecino'],14,'active',(p,t)=>{
      const hostX=t<2.5?mix(31,14,t/2.5):t>11.5?mix(14,31,(t-11.5)/2.5):14;
      const guestX=t<3?mix(64,49,progress(t,.5,3)):t>11?mix(49,64,progress(t,11,13.5)):49;
      const visitor=boundedPainter(p,{variant:'pip'}),playing=t>=3&&t<11;
      doorway(p,'right',t>.5&&t<13.5);
      if(t<2.5||t>11.5)p.walk(hostX,TOP,t<2.5?31-hostX:17+hostX-14,t<2.5?-1:1);
      else p.person(hostX,TOP,playing?arms(hostX,TOP,[9,54],[22,48]):{});
      if(guestX<64){
        if(t<3||t>11)visitor.walk(guestX,TOP,t<3?64-guestX:15+guestX-49,t<3?-1:1);
        else visitor.person(guestX,TOP,arms(guestX,TOP,[41,48],[54,54]));
      }
      if(playing){
        const cycle=((t-3)/2)%2,part=cycle%1,rightward=cycle<1;
        ball(p,mix(rightward?22:41,rightward?41:22,part),48-14*4*part*(1-part));
      }
    });

  add('corner_rest','Descansar en la esquina','espacio',
    'Se sienta junto al borde izquierdo, apoya la espalda y estira las piernas sobre la base del cuadrado.',
    'Descansa en la esquina',['siéntate en la esquina','sientate contra la pared','apóyate en la esquina','descansar esquina'],12,'calm',(p,t)=>{
      if(t<2){approach(p,31,14,t,0,2);return;}
      if(t>10){approach(p,14,31,t,10,12);return;}
      const seated=progress(t,2,3)*(1-progress(t,9,10)),cx=mix(14,11,seated),top=mix(TOP,47,seated);
      p.person(cx,top,{
        leftArm:[[mix(9,8,seated),top+8],[mix(9,8,seated),top+11]],
        rightArm:[[18,top+9],[mix(19,21,seated),mix(54,60,seated)]],
        leftLeg:[[mix(11,17,seated),mix(59,60,seated)],[mix(10,21,seated),BASE]],
        rightLeg:[[mix(17,20,seated),mix(59,60,seated)],[mix(18,26,seated),BASE]]
      });
    });

  root.StickRoomPacks=root.StickRoomPacks||[];
  root.StickRoomPacks.push(entries);
})(globalThis);
