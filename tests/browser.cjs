/* Verificación real de navegador; requiere Playwright, no es una dependencia del juego. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const activities=['bike','juggle','bed_jump','stairs','close_blinds','lights_off'];

// Avanza el motor dentro de una sola tarea para evitar carreras con requestAnimationFrame.
async function advancePaused(page,seconds){
  await page.evaluate(seconds=>{
    const world=CubeApp.world;world.setPaused(false);
    let remaining=seconds;
    while(remaining>1e-10){const dt=Math.min(1/60,remaining);world.update(dt);remaining-=dt;}
    world.setPaused(true);
    for(let index=0;index<2;index++)CubeApp.drawScreen(document.getElementById(`screen-${index}`).getContext('2d'),index);
  },seconds);
}

(async()=>{
  const browser=await chromium.launch({headless:true,channel:'chrome'});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.join(root,'cube.html')).href);
    await page.waitForFunction(()=>!!window.CubeApp&&!!window.CubeActivityData);
    const review=path.join(root,'.impeccable/review');fs.mkdirSync(review,{recursive:true});
    const catalog=await page.evaluate(()=>({
      names:CubeSprites.names,
      authored:CubeSprites.names.filter(name=>CubeSprites.sequences[name].kind==='authored'),
      extractedFrames:CubeSprites.names.filter(name=>CubeSprites.sequences[name].kind!=='authored').reduce((sum,name)=>sum+CubeSprites.animations[name].length,0),
      frameCount:CubeSprites.names.reduce((sum,name)=>sum+CubeSprites.animations[name].length,0),
    }));
    assert.equal(catalog.names.length,18);
    assert.deepEqual(catalog.authored,activities);
    assert.equal(catalog.extractedFrames,202);
    await page.locator('#auto').uncheck();
    await page.locator('[data-action="scratch_head"]').click();
    assert.equal(await page.evaluate(()=>CubeApp.world.actors[0].action),'scratch_head');
    await page.locator('#pause').click();
    const before=await page.evaluate(()=>CubeApp.world.snapshot());
    await page.waitForTimeout(200);
    assert.deepEqual(await page.evaluate(()=>CubeApp.world.snapshot()),before);

    await page.locator('#reset').click();
    await page.locator('.activity-controls [data-action="bike"]').click();
    await page.locator('#pause').click();
    await advancePaused(page,0.45);
    await page.screenshot({path:path.join(review,'desktop.png'),fullPage:true});
    await page.screenshot({path:path.join(review,'activities.png'),fullPage:true});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:path.join(review,'mobile.png'),fullPage:true});
    for(const width of [320,390,768,1280,1440]){
      await page.setViewportSize({width,height:900});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`desbordamiento a ${width}px`);
    }
    for(const action of activities){
      await page.locator(`.activity-controls [data-action="${action}"]`).click();
      await page.locator('#pause').click();
      const snapshot=await page.evaluate(()=>CubeApp.world.snapshot());
      assert.ok(snapshot.actors.every(actor=>actor.action===action),action);
      assert.deepEqual(snapshot.actors.map(actor=>actor.x),[32,96],action);
      assert.equal(await page.locator('#source-kind').textContent(),'ANIMACIÓN NUEVA');
      assert.equal(await page.locator('#source-link').isHidden(),true);
      await page.waitForTimeout(100);
      assert.deepEqual(await page.evaluate(()=>CubeApp.world.snapshot()),snapshot,`pausa de ${action}`);
    }

    // La persiana cubre todo el LCD y oculta el actor, también al terminar.
    await page.locator('.activity-controls [data-action="close_blinds"]').click();
    await page.locator('#pause').click();
    await advancePaused(page,await page.evaluate(()=>CubeSprites.durations.close_blinds+.1));
    const blinds=await page.evaluate(()=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=32;const ctx=canvas.getContext('2d');
      const world=CubeApp.world,errors=[];
      for(let room=0;room<2;room++){
        CubeApp.drawScreen(ctx,room);const pixels=ctx.getImageData(0,0,32,32).data;
        for(let y=0;y<32;y++)for(let x=0;x<32;x++){
          const ink=CubeActivityData.closedBlindsBitmap[y][x]==='1';
          const expected=ink?[48,59,50,255]:[0,0,0,0],p=(y*32+x)*4;
          if(expected.some((value,index)=>pixels[p+index]!==value))errors.push(`${room}:${x},${y}`);
        }
      }
      return{rooms:world.snapshot().rooms,actions:world.actors.map(actor=>actor.action),errors};
    });
    assert.deepEqual(blinds.rooms,[{blindsClosed:true,lightsOn:true},{blindsClosed:true,lightsOn:true}]);
    assert.deepEqual(blinds.actions,['idle','idle']);assert.deepEqual(blinds.errors,[]);
    await page.waitForFunction(()=>document.getElementById('room-blinds').textContent==='Abrir persiana');
    await page.locator('#auto').check();
    await advancePaused(page,60);
    assert.deepEqual(await page.evaluate(()=>CubeApp.world.snapshot().rooms),blinds.rooms);
    assert.ok(await page.evaluate(()=>CubeApp.world.actors.every(actor=>actor.action==='idle')));
    await page.locator('.playground').screenshot({path:path.join(review,'blinds.png')});
    await page.locator('#auto').uncheck();
    await page.locator('#room-blinds').click();
    await page.locator('#pause').click();
    const openRooms=[{blindsClosed:false,lightsOn:true},{blindsClosed:false,lightsOn:true}];
    assert.deepEqual(await page.evaluate(()=>CubeApp.world.snapshot().rooms),openRooms);
    assert.equal(await page.locator('#room-blinds').textContent(),'Cerrar persiana');

    await page.locator('#room-light').click();
    await page.locator('#pause').click();
    await advancePaused(page,await page.evaluate(()=>CubeSprites.durations.lights_off+.1));
    await page.waitForFunction(()=>document.getElementById('room-light').textContent==='Encender la luz');
    assert.equal(await page.locator('#room-light').getAttribute('data-action'),'lights_on');
    const darkness=await page.evaluate(()=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=32;const ctx=canvas.getContext('2d'),errors=[];
      for(let room=0;room<2;room++){
        CubeApp.drawScreen(ctx,room);const pixels=ctx.getImageData(0,0,32,32).data;
        for(let y=0;y<32;y++)for(let x=0;x<32;x++){
          const ink=CubeActivityData.darkRoomBitmap[y][x]==='1',expected=ink?[203,215,184,255]:[48,59,50,255],p=(y*32+x)*4;
          if(expected.some((value,index)=>pixels[p+index]!==value))errors.push(`${room}:${x},${y}`);
        }
      }
      return{rooms:CubeApp.world.snapshot().rooms,errors};
    });
    assert.deepEqual(darkness.rooms,[{blindsClosed:false,lightsOn:false},{blindsClosed:false,lightsOn:false}]);
    assert.deepEqual(darkness.errors,[]);
    await page.locator('#auto').check();
    await advancePaused(page,120);
    assert.deepEqual(await page.evaluate(()=>CubeApp.world.snapshot().rooms),darkness.rooms);
    assert.ok(await page.evaluate(()=>CubeApp.world.actors.every(actor=>actor.action==='idle')));
    assert.equal(await page.locator('#room-light').textContent(),'Encender la luz');
    await page.locator('#auto').uncheck();
    await page.locator('#room-light').click();
    await page.locator('#pause').click();
    assert.deepEqual(await page.evaluate(()=>CubeApp.world.snapshot().rooms),openRooms);
    assert.equal(await page.locator('#room-light').textContent(),'Apagar la luz');
    await page.locator('#reset').click();
    assert.deepEqual(await page.evaluate(()=>CubeApp.world.snapshot().rooms),[{blindsClosed:false,lightsOn:true},{blindsClosed:false,lightsOn:true}]);

    await page.locator('#connect').click();
    assert.equal(await page.locator('#visit').isDisabled(),true);
    assert.equal(await page.evaluate(()=>CubeApp.world.connected),false);
    await page.locator('#connect').click();
    await page.locator('#visit').click();
    assert.equal(await page.evaluate(()=>CubeApp.world.actors[0].action),'walk');
    await advancePaused(page,5);
    const visiting=await page.evaluate(()=>CubeApp.world.snapshot());
    assert.ok(visiting.actors.every(actor=>actor.x>64));
    await page.screenshot({path:path.join(review,'visit.png'),fullPage:true});
    await page.locator('[data-sprite="scratch_head"]').click();
    assert.match(await page.locator('#sprite-info').textContent(),/19 fotogramas/);
    await page.locator('#play-selected').click();
    assert.equal(await page.evaluate(()=>CubeApp.world.actors[0].action),'scratch_head');
    await page.locator('#pause').click();

    const fidelity=await page.evaluate(()=>{
      const errors=[],canvas=document.createElement('canvas');canvas.width=canvas.height=32;const ctx=canvas.getContext('2d');let count=0,extractedCount=0;
      const world=CubeApp.world,saved=world.snapshot();
      world.actors[0].x=32;world.actors[1].x=96;
      world.rooms.forEach(room=>{room.blindsClosed=false;room.lightsOn=true;});
      const originalSequences={...CubeSheetData.animations,...CubeGifData.animations};
      for(const name of CubeSprites.names){let elapsed=0;const frames=CubeSprites.animations[name];
        if(CubeSprites.sequences[name].kind!=='authored'){
          extractedCount+=frames.length;
          if(JSON.stringify(frames)!==JSON.stringify(originalSequences[name].frames))errors.push(`fuente alterada ${name}`);
        }
        for(let index=0;index<frames.length;index++){
          const frame=frames[index];CubeApp.drawOriginal(ctx,name,index);const rgba=ctx.getImageData(0,0,32,32).data;
          for(let y=0;y<32;y++)for(let x=0;x<32;x++){
            const ink=frame.bitmap[y][x]==='1';const expected=frame.background==='dark'?(ink?255:0):(ink?0:255);const p=(y*32+x)*4;
            if(rgba[p]!==expected||rgba[p+1]!==expected||rgba[p+2]!==expected||rgba[p+3]!==255)errors.push(`${name}:${index}:${x},${y}`);
          }
          if(CubeSprites.frameAt(name,(elapsed+0.01)/1000,false)!==index)errors.push(`tiempo ${name}:${index}`);
          world.actors[0].action=name;world.actors[0].actionTime=(elapsed+0.01)/1000;
          CubeApp.drawScreen(ctx,0);const lcd=ctx.getImageData(0,0,32,32).data;
          for(let y=0;y<32;y++)for(let x=0;x<32;x++){
            const ink=frame.bitmap[y][x]==='1',dark=frame.background==='dark',p=(y*32+x)*4;
            const expected=dark?(ink?[203,215,184,255]:[48,59,50,255]):(ink?[48,59,50,255]:[0,0,0,0]);
            if(expected.some((channel,c)=>lcd[p+c]!==channel))errors.push(`LCD ${name}:${index}:${x},${y}`);
          }
          elapsed+=frame.durationMs;count++;
        }
        if(CubeSprites.frameAt(name,elapsed/1000+.01,false)!==frames.length-1)errors.push(`fin ${name}`);
      }
      saved.actors.forEach((actor,index)=>Object.assign(world.actors[index],actor));
      saved.rooms.forEach((room,index)=>Object.assign(world.rooms[index],room));
      return {count,extractedCount,errors};
    });
    assert.equal(fidelity.count,catalog.frameCount);assert.equal(fidelity.extractedCount,202);assert.deepEqual(fidelity.errors,[]);

    // Mosaico legible: seis filas, cuatro fotogramas por escena, píxeles a 5×.
    const contactSheet=await page.evaluate(activities=>{
      const world=CubeApp.world,saved=world.snapshot(),scale=5,cell=32*scale,pad=24,gap=18,rowHeight=cell+74;
      const canvas=document.createElement('canvas');canvas.width=pad*2+cell*4+gap*3;canvas.height=pad*2+rowHeight*activities.length;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#f5f2e8';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
      const lcd=document.createElement('canvas');lcd.width=lcd.height=32;const lcdContext=lcd.getContext('2d');
      // Las actividades cíclicas repiten varias vueltas: elegimos fases distintas.
      const phases={bike:[0,2,4,6],juggle:[0,3,6,9],bed_jump:[0,3,7,11],lights_off:[0,7,12,17]};
      world.actors[0].x=32;world.actors[1].x=96;world.rooms.forEach(room=>{room.blindsClosed=false;room.lightsOn=true;});
      activities.forEach((name,row)=>{
        const top=pad+row*rowHeight,frames=CubeSprites.animations[name];
        ctx.fillStyle='#24342d';ctx.font='bold 21px sans-serif';ctx.fillText(CubeSprites.labels[name],pad,top+20);
        for(let column=0;column<4;column++){
          const index=Math.min(frames.length-1,phases[name]?.[column]??Math.round((frames.length-1)*column/3)),left=pad+column*(cell+gap),y=top+36;
          const elapsed=frames.slice(0,index).reduce((sum,frame)=>sum+frame.durationMs,0);
          world.actors[0].action=name;world.actors[0].actionTime=(elapsed+.01)/1000;
          CubeApp.drawScreen(lcdContext,0);
          ctx.fillStyle='#cbd7b8';ctx.fillRect(left,y,cell,cell);ctx.drawImage(lcd,left,y,cell,cell);
          ctx.fillStyle='#536459';ctx.font='14px monospace';ctx.fillText(`F${String(index+1).padStart(2,'0')} · ${elapsed} ms`,left,y+cell+21);
        }
      });
      saved.actors.forEach((actor,index)=>Object.assign(world.actors[index],actor));saved.rooms.forEach((room,index)=>Object.assign(world.rooms[index],room));
      return canvas.toDataURL('image/png');
    },activities);
    fs.writeFileSync(path.join(review,'activity-frames.png'),Buffer.from(contactSheet.split(',')[1],'base64'));

    await page.locator('[data-action="sleep"]').click();
    await page.locator('#pause').click();
    await page.screenshot({path:path.join(review,'sleep.png'),fullPage:true});
    assert.equal(await page.evaluate(()=>CubeSprites.getFrame('sleep',0).background),'dark');
    const output=path.join(root,'assets/generated');fs.mkdirSync(output,{recursive:true});
    for(const [id,name] of [['download-png','stickman.png'],['download-json','stickman.json']]){
      const downloadEvent=page.waitForEvent('download');await page.locator(`#${id}`).click();const download=await downloadEvent;await download.saveAs(path.join(output,name));
    }
    const png=fs.readFileSync(path.join(output,'stickman.png'));
    assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),Math.ceil(catalog.frameCount/8)*32);
    const metadata=JSON.parse(fs.readFileSync(path.join(output,'stickman.json'),'utf8'));
    assert.deepEqual(Object.keys(metadata.animations),catalog.names);
    assert.equal(Object.keys(metadata.animations).length,18);
    assert.deepEqual(Object.keys(metadata.animations).filter(name=>metadata.animations[name].kind==='authored'),activities);
    const frameCount=Object.values(metadata.animations).reduce((count,animation)=>count+animation.frames.length,0);
    assert.equal(frameCount,catalog.frameCount);assert.equal(metadata.frameCount,frameCount);
    assert.equal(metadata.atlasHeight,Math.ceil(frameCount/8)*32);
    assert.equal(Object.values(metadata.animations).filter(animation=>animation.kind==='extracted').reduce((sum,animation)=>sum+animation.frames.length,0),202);
    for(const animation of Object.values(metadata.animations))for(const frame of animation.frames){assert.equal(frame.bitmap.length,32);assert.ok(frame.bitmap.every(row=>row.length===32&&/^[01]+$/.test(row)));assert.ok(frame.durationMs>0);}
    const reduced=await browser.newPage({reducedMotion:'reduce'});await reduced.goto(pathToFileURL(path.join(root,'cube.html')).href);assert.equal(await reduced.evaluate(()=>CubeApp.world.paused),true);await reduced.close();
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({ok:true,browser:'Chrome real',viewports:[320,390,768,1280,1440],sequences:catalog.names.length,frames:frameCount,extractedFrames:fidelity.extractedCount,pixelsVerified:fidelity.count*32*32,checks:['carga file://','seis actividades y pausa','persianas persistentes en Canvas','apagar y encender luz','automático detenido en oscuridad','conectar/separar','visita','selección y reproducción','PNG y JSON descargados','todos los frames pixel exacto en Canvas','202 frames extraídos sin cambios','duraciones variables','mosaico de seis actividades a 5×','fondo nocturno','movimiento reducido'],errors},null,2));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
