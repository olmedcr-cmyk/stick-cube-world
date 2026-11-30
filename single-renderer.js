/* Un cuadrado plano; las matrices originales sólo se leen. */
(function(root){
  'use strict';
  const colors={paper:'#cbd7b8',ink:'#303b32'};
  function draw(ctx,state,options={}){
    const action=state.action||'idle',time=state.actionTime||0;
    const index=root.CubeSprites.frameAt(action,time,['idle','motion','sleep'].includes(action));
    const frame=root.CubeSprites.animations[root.CubeSprites.resolve(action)][index];
    const extra=root.StickExtras.byId[action];
    const roomScene=root.StickRoomScenes?.byId[action];
    const dark=state.room.lightsOn===false||frame.background==='dark';
    const ink=dark?colors.paper:colors.ink;
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.beginPath();ctx.rect(0,0,48,48);ctx.clip();
    ctx.fillStyle=dark?colors.ink:colors.paper;ctx.fillRect(0,0,48,48);
    function bitmap(rows,x,y,color){ctx.fillStyle=color;rows.forEach((row,py)=>{for(let px=0;px<row.length;px++)if(row[px]==='1')ctx.fillRect(x+px,y+py,1,1);});}
    function blind(height){
      ctx.fillStyle=colors.paper;ctx.fillRect(0,0,48,height);ctx.fillStyle=colors.ink;
      for(let y=0;y<height;y+=3)ctx.fillRect(0,y,48,1);
      if(height)ctx.fillRect(0,height-1,48,1);
    }
    let gait=null;
    const mark=Array.isArray(options.emote)&&options.emote.length===5&&options.emote.every(row=>typeof row==='string'&&/^[01]{5}$/.test(row))?options.emote:null;
    if(state.room.blindsClosed)blind(48);
    else if(!state.room.lightsOn)bitmap(root.CubeActivityData.darkRoomBitmap,8,17,colors.paper);
    else{
      if(action==='motion'){
        const route=root.StickDrawing.patrol(time,state.actionDuration||2.4,23,16);
        if((state.memory?.decisions||0)%2){route.x=46-route.x;route.facing*=-1;}
        const p=root.StickDrawing.painter(ctx,0,0,ink);
        if(route.walking)gait=p.walk(route.x,27,route.distance,route.facing);
        else p.person(route.x,27,{facing:route.facing});
      }else if(roomScene)root.StickRoomScenes.draw(ctx,action,time,ink);
      else if(extra&&!extra.travel)root.StickExtras.draw(ctx,action,time,8,17,ink);
      else if(action==='close_blinds'){
        root.CubeSprites.draw(ctx,action,0,8,16,1,ink);ctx.fillStyle=ink;ctx.fillRect(20,0,1,16);
        blind(Math.round(48*Math.max(0,Math.min(1,(index-3)/17))));
      }else root.CubeSprites.draw(ctx,extra?.travel?'idle':action,index,8,['bike','juggle','lights_off'].includes(action)?17:16,1,ink);
      if(!dark&&options.touched&&!mark)bitmap(['01010','11111','11111','01110','00100'],34,22,ink);
    }
    // Símbolo de la reacción: visible también a oscuras, nunca sobre la persiana.
    if(mark&&!state.room.blindsClosed)bitmap(mark,34,22,ink);
    ctx.restore();return {action,dark,gait,width:48,height:48};
  }
  root.SingleRenderer={draw,colors};
})(globalThis);
