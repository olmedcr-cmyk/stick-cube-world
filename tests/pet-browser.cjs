/* Prueba real de la mascota plana. Playwright solo se usa para validar, nunca en el producto. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const url=pathToFileURL(path.join(root,'neighbors.html')).href;
const viewports=[320,390,768,1280,1440];

async function snapshot(page){return page.evaluate(()=>PetApp.pet.snapshot());}

// Los pasos pequeños respetan el límite del motor; una sola tarea evita carreras con RAF.
async function advance(page,seconds){
  return page.evaluate(seconds=>{
    const pet=PetApp.pet,actions=new Set(),events=[];
    PetApp.duo.setPaused(false);
    for(let remaining=seconds;remaining>1e-9;){
      const dt=Math.min(.1,remaining);pet.update(dt);remaining-=dt;
      actions.add(pet.snapshot().action);events.push(...pet.takeEvents());
    }
    PetApp.duo.setPaused(true);PetApp.render();
    return {state:pet.snapshot(),actions:[...actions],events};
  },seconds);
}

async function send(page,text,enter=false){
  await page.locator('#message-input').fill(text);
  if(enter)await page.locator('#message-input').press('Enter');
  else await page.locator('#send-message').click();
  return snapshot(page);
}

async function setAutonomy(page,enabled){
  const current=(await snapshot(page)).autonomous;
  if(current!==enabled)await page.locator('#pet-auto').click();
  assert.equal((await snapshot(page)).autonomous,enabled);
}

async function freeze(page){
  await page.evaluate(()=>{PetApp.duo.setPaused(true);PetApp.render();});
}

(async()=>{
  const browser=await chromium.launch({headless:true,channel:'chrome'});
  try{
    const context=await browser.newContext({viewport:{width:1440,height:1000}});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(url);await page.waitForFunction(()=>!!window.PetApp);await page.locator('#view-solo').click();
    const review=path.join(root,'.impeccable/review');fs.mkdirSync(review,{recursive:true});

    const initial=await page.evaluate(()=>({
      width:document.getElementById('pet-canvas').width,
      height:document.getElementById('pet-canvas').height,
      oldCubeCount:document.querySelectorAll('.cube,.cube-3d,#screen-0,#screen-1').length,
      logRole:document.getElementById('chat-log').getAttribute('role'),
      maxLength:document.getElementById('message-input').maxLength,
      sourceFrames:CubeSprites.names.filter(name=>CubeSprites.sequences[name].kind!=='authored').reduce((count,name)=>count+CubeSprites.animations[name].length,0),
      sourceChanged:CubeSprites.names.filter(name=>CubeSprites.sequences[name].kind!=='authored').filter(name=>JSON.stringify(CubeSprites.animations[name])!==JSON.stringify(({...CubeSheetData.animations,...CubeGifData.animations})[name].frames)),
    }));
    assert.equal(initial.width,96);assert.equal(initial.height,96);
    assert.equal(initial.oldCubeCount,0);assert.equal(initial.logRole,'log');
    assert.equal(initial.maxLength,500);assert.equal(initial.sourceFrames,202);
    assert.deepEqual(initial.sourceChanged,[]);
    for(const selector of ['#pet-touch','#pet-thought','#pet-action','#pet-origin','#chat-form','#pet-auto','#pet-pause','#pet-reset','#need-energy','#need-mood','#need-social','#memory-note']){
      assert.equal(await page.locator(selector).count(),1,selector);
    }
    await setAutonomy(page,false);

    const requests=[['hola','idle2'],['haz malabares','juggle'],['anda en bici','bike'],['salta en la cama','bed_jump'],['sube las escaleras','stairs']];
    for(const [text,action] of requests){
      const state=await send(page,text,text==='hola');
      assert.equal(state.action,action,text);
      assert.equal(await page.locator('#message-input').inputValue(),'');
      assert.ok((await page.locator('#pet-thought').textContent()).trim());
      assert.ok((await page.locator('#pet-action').textContent()).trim());
      await freeze(page);
      if(action==='bike'){
        await advance(page,.35);
        await page.screenshot({path:path.join(review,'pet-desktop.png'),fullPage:true});
        // Un contexto ya móvil evita artefactos de mosaico al redimensionar Chrome
        // con el input enfocado justo antes de una captura de página completa.
        const mobileContext=await browser.newContext({viewport:{width:390,height:844}});
        const mobile=await mobileContext.newPage();mobile.on('pageerror',error=>errors.push(error.message));
        await mobile.goto(url);await mobile.waitForFunction(()=>!!window.PetApp);await mobile.locator('#view-solo').click();
        await setAutonomy(mobile,false);await send(mobile,'anda en bici');await advance(mobile,.35);
        await mobile.screenshot({path:path.join(review,'pet-mobile.png'),fullPage:true});
        await mobileContext.close();
      }
      const finished=await advance(page,15);
      assert.equal(finished.state.action,'idle',`${action}: vuelve a reposo`);
    }

    assert.equal((await send(page,'cierra la persiana')).action,'close_blinds');
    const closed=await advance(page,15);assert.equal(closed.state.room.blindsClosed,true);
    await page.screenshot({path:path.join(review,'pet-blinds.png'),fullPage:true});
    assert.equal((await send(page,'abre la persiana')).room.blindsClosed,false);
    assert.equal((await send(page,'apaga la luz')).action,'lights_off');
    assert.equal((await advance(page,15)).state.room.lightsOn,false);
    assert.equal((await send(page,'enciende la luz')).room.lightsOn,true);

    assert.equal((await send(page,'duérmete')).action,'ready_sleep');
    assert.equal((await advance(page,15)).state.action,'sleep');
    assert.equal((await send(page,'despierta')).action,'wake_up');
    assert.equal((await advance(page,15)).state.action,'idle');

    await send(page,'hola');await advance(page,15);
    assert.notEqual((await send(page,'no hagas malabares')).action,'juggle');
    const oldLog=await page.locator('#chat-log').textContent();
    await send(page,'¿qué piensas de las nubes con forma de tostada?');
    const newLog=await page.locator('#chat-log').textContent();
    assert.ok(newLog.length>oldLog.length);assert.ok(newLog.includes('tostada'));
    const payload='<img src=x onerror="window.__petXss=true">';
    await send(page,payload);
    assert.equal(await page.evaluate(()=>window.__petXss===true),false);
    assert.equal(await page.locator('#chat-log img').count(),0);
    assert.ok((await page.locator('#chat-log').textContent()).includes(payload));

    await send(page,'me llamo Ana');await freeze(page);
    await page.evaluate(()=>PetApp.saveState());
    const saved=await page.evaluate(()=>({key:PetApp.storageKey,value:localStorage.getItem(PetApp.storageKey)}));
    assert.ok(saved.key);assert.ok(saved.value);assert.ok(saved.value.includes('Ana'));
    assert.ok(!saved.value.includes(payload));assert.ok(!saved.value.includes('tostada'));
    await page.screenshot({path:path.join(review,'pet-conversation.png'),fullPage:true});
    await page.reload();await page.waitForFunction(()=>!!window.PetApp);
    assert.ok((await page.locator('#memory-note').textContent()).includes('Ana'));
    assert.ok(!(await page.locator('#chat-log').textContent()).includes('tostada'));

    // Pausar congela tanto la animación como las necesidades y las decisiones.
    if((await snapshot(page)).paused)await page.locator('#pet-pause').click();
    await page.locator('#pet-pause').click();
    const paused=await snapshot(page);assert.equal(paused.paused,true);
    await page.waitForTimeout(250);assert.deepEqual(await snapshot(page),paused);
    await page.evaluate(()=>PetApp.pet.update(.1));assert.deepEqual(await snapshot(page),paused);
    await page.locator('#pet-pause').click();assert.equal((await snapshot(page)).paused,false);

    await page.locator('#pet-reset').click();await setAutonomy(page,true);
    const autonomous=await advance(page,20);
    assert.ok(autonomous.actions.some(action=>action!=='idle'),'la mascota toma una decisión autónoma');
    assert.ok(autonomous.events.length>0,'la decisión produce una reacción observable');
    await setAutonomy(page,false);
    const beforeTouch=await page.locator('#chat-log').textContent();
    await page.locator('#pet-touch').click();
    assert.ok((await page.locator('#pet-thought').textContent()).trim());
    assert.ok((await page.locator('#chat-log').textContent()).length>=beforeTouch.length);

    for(const width of viewports){
      await page.setViewportSize({width,height:900});
      const layout=await page.evaluate(()=>{
        const canvas=document.getElementById('pet-canvas'),box=canvas.getBoundingClientRect();
        return {overflow:document.documentElement.scrollWidth>innerWidth,ratio:box.width/box.height,width:box.width,smoothing:canvas.getContext('2d').imageSmoothingEnabled};
      });
      assert.equal(layout.overflow,false,`desbordamiento a ${width}px`);
      assert.ok(Math.abs(layout.ratio-1)<.02,`proporción del lienzo a ${width}px`);
      assert.ok(layout.width>0);assert.equal(layout.smoothing,false);
    }

    // Datos dañados no deben impedir que vuelva a arrancar la mascota.
    await page.addInitScript(key=>localStorage.setItem(key,'{json inválido'),saved.key);
    await page.reload();await page.waitForFunction(()=>!!window.PetApp);
    assert.ok((await snapshot(page)).room);assert.equal((await snapshot(page)).action,'idle');

    const reducedContext=await browser.newContext({reducedMotion:'reduce'});
    const reduced=await reducedContext.newPage();await reduced.goto(url);await reduced.waitForFunction(()=>!!window.PetApp);
    assert.equal((await snapshot(reduced)).paused,true);
    await reducedContext.close();assert.deepEqual(errors,[]);
    console.log(JSON.stringify({ok:true,browser:'Chrome real',viewports,sourceFrames:202,checks:['lienzo plano 96×96','escritura y Enter','cinco gestos y finalización','persiana y luz persistentes','dormir y despertar','negación y respuesta desconocida','mensajes como texto, sin HTML ejecutable','límite de 500 caracteres','recuerda el nombre sin guardar conversación','pausa estable','decisiones autónomas','recuperación de almacenamiento corrupto','movimiento reducido','202 fotogramas originales intactos'],errors},null,2));
    await context.close();
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
