/* Dos habitaciones planas y una escena compartida. Sólo renderiza: el motor
   mantiene las posiciones, las decisiones y la propiedad de cada objeto. */
(function(root){
  'use strict';
  const width=128,height=64,ground=59;
  const colors={rooms:['#cbd7b8','#dce4cc'],ink:'#303b32',floor:'#9bad88',night:'#303b32',light:'#e4e8d9'};
  const clamp=(value,low,high)=>Math.min(high,Math.max(low,value));
  const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback;
  const quantize=value=>Math.floor(Math.max(0,finite(value))*8)/8;
  const mix=(a,b,p)=>a+(b-a)*p;
  function capOnFrame(ctx,bitmap,x,y,facing,color){
    // Buscar la cabeza erguida en la matriz, sin alterar sus píxeles. Si una
    // pose gira la cabeza o la oculta, se omite el accesorio en ese fotograma.
    const shape=['0110','1111','1111','1111','0110'];
    for(let sy=2;sy<=27;sy++)for(let sx=0;sx<=28;sx++){
      if(!shape.every((row,dy)=>bitmap[sy+dy].slice(sx,sx+4)===row))continue;
      ctx.fillStyle=color;
      const px=facing<0?x+31-sx-3:x+sx;
      ctx.fillRect(Math.round(px),Math.round(y+sy-2),4,2);
      ctx.fillRect(Math.round(px+(facing<0?-2:-1)),Math.round(y+sy),7,1);
      return true;
    }
    return false;
  }
  function sourcePerson(ctx,name,time,x,color,pip=false,facing=1){
    const index=root.CubeSprites.frameAt(name,time,['idle','motion','sleep'].includes(name));
    const frame=root.CubeSprites.draw(ctx,name,index,Math.round(x)-15,28,facing,color);
    if(pip)capOnFrame(ctx,frame.bitmap,Math.round(x)-15,28,facing,color);
  }
  function decorateOriginal(ctx,frame,x,y,color=colors.ink,variant='pip',facing=1){
    if(variant!=='pip'||!Array.isArray(frame?.bitmap))return false;
    return capOnFrame(ctx,frame.bitmap,x,y,facing,color);
  }
  function roomState(pet){return pet?.state||pet||{};}
  function darkRoom(pet){
    const state=roomState(pet);
    if(state.room?.lightsOn===false)return true;
    return root.CubeSprites.getFrame(state.action||'idle',finite(state.actionTime),state.action==='sleep').background==='dark';
  }
  function person(ctx,cx,top,pose,pip,color){root.StickDrawing.painter(ctx,0,0,color,{variant:pip?'pip':'stick'}).person(cx,top,pose);}
  function arms(cx,top,lx,ly,rx,ry){return{leftArm:[[mix(cx-2,lx,.5),mix(top+6,ly,.5)],[lx,ly]],rightArm:[[mix(cx+2,rx,.5),mix(top+6,ry,.5)],[rx,ry]]};}
  function poseForHand(cx,top,handX,handY,side){
    const pose=arms(cx,top,cx-5,top+11,cx+5,top+11);
    pose[side==='left'?'leftArm':'rightArm']=[[mix(cx,handX,.55),top+7],[handX,handY]];return pose;
  }
  function bitmap(ctx,data,x,y,color){ctx.fillStyle=color;data.forEach((row,py)=>{for(let px=0;px<row.length;px++)if(row[px]==='1')ctx.fillRect(Math.round(x+px),Math.round(y+py),1,1);});}
  function blind(ctx,room,covered){
    const x=room*64,amount=clamp(Math.round(covered),0,64);
    ctx.fillStyle=colors.rooms[room];ctx.fillRect(x,0,64,amount);ctx.fillStyle=colors.ink;
    for(let y=0;y<amount;y+=3)ctx.fillRect(x,y,64,1);
    if(amount)ctx.fillRect(x,amount-1,64,1);
  }
  function draw(ctx,state,pets=[],options={}){
    const actors=(state?.actors||[{id:'stick',home:0,room:0,x:24},{id:'pip',home:1,room:1,x:104}]).slice(0,2);
    const interaction=state?.interaction;
    const phase=interaction?.phase||'independent',kind=interaction?.kind||null;
    const t=quantize(interaction?.time),progress=clamp(t/Math.max(.001,finite(interaction?.duration,1)),0,1);
    const positions=actors.map((actor,index)=>clamp(Math.round(finite(actor.x,index?104:24)),8,120));
    const darkness=[darkRoom(pets[0]),darkRoom(pets[1])];
    const report={actors:[],objects:[],kind,phase,width,height};
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();
    for(let room=0;room<2;room++){
      ctx.fillStyle=darkness[room]?colors.night:colors.rooms[room];ctx.fillRect(room*64,0,64,height);
      ctx.fillStyle=darkness[room]?'#66715f':colors.floor;ctx.fillRect(room*64+3,ground,58,1);
    }
    ctx.fillStyle=colors.floor;ctx.fillRect(63,0,1,state?.connected?34:64);
    if(state?.connected)ctx.fillRect(63,60,1,4);
    const drawActor=(index,cx=positions[index],top=38,pose={})=>{
      const room=cx>=64?1:0,color=darkness[room]?colors.light:colors.ink;
      person(ctx,cx,top,pose,actors[index]?.id==='pip'||index===1,color);
      report.actors.push({id:actors[index]?.id||String(index),x:Math.round(cx),top:Math.round(top),variant:index===1?'pip':'stick'});
    };
    const shared=root.StickDrawing.painter(ctx,0,0,colors.ink);
    function object(type,x,y,owner=null){report.objects.push({type,x:Math.round(x),y:Math.round(y),owner});}
    if(!interaction){
      actors.forEach((actor,index)=>{
        const pet=roomState(pets[index]),x=positions[index],room=clamp(Math.floor(finite(actor.room,index)),0,1);
        const extra=root.StickExtras?.byId[pet.action],pip=actor.id==='pip'||index===1,color=darkness[room]?colors.light:colors.ink;
        ctx.save();ctx.beginPath();ctx.rect(room*64,0,64,64);ctx.clip();
        let gait=null,walkX=x,facing=1,walking=false;
        if(pet.room?.blindsClosed){/* La persiana se compone al final. */}
        else if(pet.room?.lightsOn===false)bitmap(ctx,root.CubeActivityData.darkRoomBitmap,x-15,28,colors.light);
        else if(extra&&!extra.travel)root.StickExtras.draw(ctx,pet.action,finite(pet.actionTime),x-15,28,color,{variant:pip?'pip':'stick'});
        else if(pet.action==='close_blinds'){
          sourcePerson(ctx,'close_blinds',0,x,color,pip);
          ctx.fillStyle=color;ctx.fillRect(x-3,0,1,28);
        }else if(pet.action==='motion'||extra?.travel){
          const route=root.StickDrawing.patrol(finite(pet.actionTime),finite(pet.actionDuration,2.4),x,10);
          const p=root.StickDrawing.painter(ctx,0,0,color,{variant:pip?'pip':'stick'});
          walkX=route.x;facing=route.facing;walking=route.walking;
          if(walking)gait=p.walk(walkX,38,route.distance,facing);
          else p.person(walkX,38,{facing});
        }else sourcePerson(ctx,pet.action||'idle',finite(pet.actionTime),x,color,pip);
        ctx.restore();report.actors.push({id:actor.id,x:Math.round(walkX),top:gait?.top||38,variant:pip?'pip':'stick',walking,facing,gait});
      });
    }else if(phase!=='play'){
      actors.forEach((actor,index)=>{
        const home=index?104:24,goal=finite(interaction.goalPositions?.[index],positions[index]);
        const start=phase==='return'?goal:home,end=phase==='return'?home:goal;
        const cx=clamp(finite(actor.x,home),8,120),distance=Math.abs(cx-start);
        const facing=end<start?-1:1,walking=Math.abs(end-start)>.01&&Math.abs(end-cx)>.01;
        const color=darkness[cx>=64?1:0]?colors.light:colors.ink;
        const p=root.StickDrawing.painter(ctx,0,0,color,{variant:index===1?'pip':'stick'});
        const gait=walking?p.walk(cx,38,distance,facing):null;
        if(!walking)p.person(cx,38,{facing});
        report.actors.push({id:actor.id,x:Math.round(cx),top:gait?.top||38,variant:index===1?'pip':'stick',walking,facing,gait});
      });
    }else{
      const [a,b]=positions,beat=Math.sin(t*Math.PI*2),initiator=interaction.initiator===1?1:0;
      if(kind==='greet'||kind==='visit'){
        actors.forEach((actor,index)=>{
          const cx=positions[index],toward=positions[1-index]>cx?1:-1;
          const handX=cx+toward*7,handY=39+(Math.floor(t*4+index)%2)*3;
          drawActor(index,cx,38,poseForHand(cx,38,handX,handY,toward>0?'right':'left'));
        });
      }else if(kind==='high_five'){
        const lift=clamp(progress/.25,0,1),release=progress>.7?(progress-.7)/.3:0;
        const handY=mix(49,38,lift*(1-release));
        drawActor(0,a,38,poseForHand(a,38,64,handY,'right'));
        drawActor(1,b,38,poseForHand(b,38,64,handY,'left'));
      }else if(kind==='ball'){
        const cycle=(t/1.8+initiator)%2,forward=cycle<1,q=forward?cycle:2-cycle;
        const ballX=mix(a+7,b-7,q),ballY=47-Math.sin(q*Math.PI)*10;
        drawActor(0,a,38,poseForHand(a,38,a+7,cycle<.15||cycle>1.8?45:49,'right'));
        drawActor(1,b,38,poseForHand(b,38,b-7,cycle>.85&&cycle<1.15?45:49,'left'));
        shared.circle(ballX,ballY,2);shared.pixel(ballX,ballY);object('ball',ballX,ballY,q<.05?0:q>.95?1:null);
      }else if(kind==='tug'){
        const pull=Math.round(beat*2),left=a-pull,right=b-pull;
        drawActor(0,left,38,arms(left,38,left+6,49,left+8,48));
        drawActor(1,right,38,arms(right,38,right-8,48,right-6,49));
        shared.line(left+7,49,right-7,49);shared.line(64-pull,49,64-pull,53);object('rope',64-pull,49);
      }else if(kind==='help'){
        const shift=Math.round(Math.sin(progress*Math.PI)*4),boxX=64+shift,left=a+shift,right=b+shift;
        drawActor(0,left,38,arms(left,38,boxX-4,52,boxX-4,48));
        drawActor(1,right,38,arms(right,38,boxX+4,48,boxX+4,52));
        shared.rect(boxX-4,49,9,10);shared.line(boxX,50,boxX,57);object('box',boxX,54);
      }else if(kind==='gift'){
        const transfer=clamp((progress-.2)/.5,0,1),giver=positions[initiator],receiver=positions[1-initiator],direction=receiver>giver?1:-1;
        const giftX=mix(giver+direction*6,receiver-direction*6,transfer),giftY=47-Math.sin(transfer*Math.PI)*2;
        drawActor(0,a,38,poseForHand(a,38,Math.min(giftX-2,a+9),giftY+2,'right'));
        drawActor(1,b,38,poseForHand(b,38,Math.max(giftX+2,b-9),giftY+2,'left'));
        shared.rect(giftX-2,giftY-2,5,5);shared.line(giftX,giftY-2,giftX,giftY+2);shared.pixel(giftX-1,giftY-3);shared.pixel(giftX+1,giftY-3);object('gift',giftX,giftY,transfer>=1?1-initiator:transfer===0?initiator:null);
      }else if(kind==='dance'){
        actors.forEach((actor,index)=>{
          const cx=positions[index],opposite=index?-1:1,step=Math.round(beat*3),top=38-Math.max(0,Math.round(Math.sin(t*Math.PI*2+index*Math.PI)*2));
          drawActor(index,cx,top,{...arms(cx,top,cx-7,top+5+step*opposite,cx+7,top+5-step*opposite),leftLeg:[[cx-3,top+16],[cx-4-step,top+20]],rightLeg:[[cx+3,top+16],[cx+4-step,top+20]]});
        });
      }else{actors.forEach((actor,index)=>drawActor(index));}
    }
    // Cada persiana cubre su cuadrado completo, también durante una visita.
    for(let room=0;room<2;room++){
      const pet=roomState(pets[room]);
      if(pet.room?.blindsClosed)blind(ctx,room,64);
      else if(pet.action==='close_blinds'&&!interaction){
        const index=root.CubeSprites.frameAt('close_blinds',finite(pet.actionTime),false);
        blind(ctx,room,64*clamp((index-3)/17,0,1));
      }
    }
    // El control externo anuncia la selección. El lienzo no necesita rótulos.
    ctx.restore();return report;
  }
  root.DuoRenderer={draw,decorateOriginal,width,height,colors};
})(globalThis);
