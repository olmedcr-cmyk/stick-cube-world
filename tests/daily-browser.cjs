/* Portada de un compañero: integración real de Chrome y Ollama local.
   No instala dependencias ni consume APIs de pago. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),review=path.join(root,'.impeccable/review');
const url=process.env.STICK_TEST_URL||'http://127.0.0.1:8765/';
const results={date:'2026-11-05',ok:false,browser:'Chrome real',checks:[],failures:[],errors:[],captures:[],localModel:null};
fs.mkdirSync(review,{recursive:true});
async function check(name,fn){try{await fn();results.checks.push(name);}catch(error){results.failures.push({name,message:error.message});console.error(name+': '+error.message);}}
async function ready(page){await page.goto(url);await page.waitForFunction(()=>!!window.StickApp?.brain);}
async function snapshot(page){return page.evaluate(()=>({pet:StickApp.pet.snapshot(),brain:StickApp.brain.snapshot()}));}
async function advance(page,seconds){return page.evaluate(seconds=>{const {pet,brain}=StickApp;pet.setPaused(false);for(let left=seconds;left>1e-8;){const dt=Math.min(.1,left);pet.update(dt);brain.update(dt);left-=dt;}pet.setPaused(true);StickApp.render();return {pet:pet.snapshot(),brain:brain.snapshot()};},seconds);}
async function send(page,text){if(!await page.locator('#talk-panel').isVisible())await page.locator('#talk-toggle').click();await page.locator('#talk-input').fill(text);await page.locator('#talk-send').click();return snapshot(page);}

(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},timezoneId:'Europe/Madrid'}),page=await context.newPage();
  page.on('pageerror',error=>results.errors.push(error.message));
  const localRequests=[];
  page.on('request',request=>{if(request.url()==='http://127.0.0.1:11434/api/chat'){
    const body=request.postDataJSON(),offered=JSON.parse(body.messages[1].content);localRequests.push({model:body.model,stream:body.stream,format:body.format?.type,fields:Object.keys(offered),offeredActions:offered.allowedActions.length,offeredIds:offered.allowedActions.map(action=>action.id)});
  }});
  await ready(page);
  await check('un solo cuadrado centrado, conversación y detalle cerrados al abrir',async()=>{
    assert.equal(await page.locator('canvas').count(),1);assert.equal(await page.locator('#talk-panel').isVisible(),false);assert.equal(await page.locator('#day-details').getAttribute('open'),null);
    const layout=await page.evaluate(()=>{const c=document.getElementById('single-canvas'),r=c.getBoundingClientRect();return {native:[c.width,c.height],ratio:r.width/r.height,cx:r.x+r.width/2,cy:r.y+r.height/2,width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth};});
    assert.deepEqual(layout.native,[48,48]);assert.equal(layout.ratio,1);assert.ok(Math.abs(layout.cx-layout.width/2)<2);assert.ok(Math.abs(layout.cy-layout.height/2)<2,JSON.stringify(layout));assert.equal(layout.overflow,false);
  });
  await check('la primera decisión usa el modelo local real por CORS, sin simular respuestas',async()=>{
    await page.waitForFunction(()=>StickApp.brain.snapshot().lastSuccess!==null,{},{timeout:12000});
    const state=await snapshot(page);assert.equal(state.brain.lastSource,'local-llm');assert.equal(await page.evaluate(()=>StickApp.model),'qwen3:0.6b');assert.ok(localRequests.length>=1);assert.equal(localRequests[0].format,'object');assert.equal(localRequests[0].stream,false);assert.ok(localRequests[0].offeredActions<=24);
    if(state.brain.period!=='night'&&state.pet.energy>=50)assert.notEqual(state.brain.lastSuccess.action,'sleep','con energía alta, el día invita a hacer actividades');
    assert.deepEqual(localRequests[0].fields.sort(),['allowedActions','currentAction','hour','minute','needs','period','recentActions'].sort());
    const roomIds=await page.evaluate(()=>StickRoomScenes.entries.map(entry=>entry.id)),roomOffered=localRequests[0].offeredIds.filter(id=>roomIds.includes(id)).length;if(state.brain.period!=='night'&&state.pet.energy>=50)assert.ok(roomOffered>0,'el modelo recibe las escenas del cuarto');
    results.localModel={model:localRequests[0].model,source:state.brain.lastSource,decision:state.brain.lastSuccess,requests:localRequests.length,realHttp:true,roomOffered};
    await page.screenshot({path:path.join(review,'daily-desktop.png')});results.captures.push('daily-desktop.png');
  });
  await check('Háblale abre el campo con foco, ejecuta una petición y Escape lo cierra',async()=>{
    await page.locator('#talk-toggle').click();assert.equal(await page.locator('#talk-input').evaluate(el=>el===document.activeElement),true);
    if(['sleep','ready_sleep'].includes((await snapshot(page)).pet.action)){await send(page,'despierta');await advance(page,4);}
    const state=await send(page,'haz malabares');assert.equal(state.pet.action,'juggle');assert.match(await page.locator('#talk-reply').textContent(),/malabares/i);
    await page.locator('#talk-input').press('Escape');assert.equal(await page.locator('#talk-panel').isVisible(),false);assert.equal(await page.locator('#talk-toggle').getAttribute('aria-expanded'),'false');assert.equal(await page.locator('#talk-toggle').evaluate(el=>el===document.activeElement),true);
  });
  await check('el paseo mueve al personaje y alterna pies apoyados; pausa congela píxeles',async()=>{
    await send(page,'camina');
    const frames=await page.evaluate(()=>{const {pet,brain}=StickApp;brain.setProvider(null);pet.setPaused(false);const ctx=document.getElementById('single-canvas').getContext('2d'),frames=[];for(let n=0;n<20;n++){pet.update(.05);const report=SingleRenderer.draw(ctx,pet.state);frames.push({time:pet.state.actionTime,feet:report.gait?.feet,top:report.gait?.top,facing:report.gait?.pose?.facing,png:document.getElementById('single-canvas').toDataURL()});}pet.setPaused(true);StickApp.render();return frames;});
    assert.ok(new Set(frames.map(f=>f.png)).size>8);assert.ok(frames.some(f=>f.feet?.some(foot=>foot.y<46)));assert.ok(frames.filter(f=>f.feet).every(f=>f.feet.some(foot=>foot.planted)));assert.ok(frames.filter(f=>f.feet).length>8);
    const contacts=new Map();for(const frame of frames.filter(f=>f.feet))for(const [index,foot]of frame.feet.entries())if(foot.planted){const key=frame.facing+':'+index+':'+foot.cycle;if(contacts.has(key))assert.ok(Math.abs(contacts.get(key)-foot.x)<1e-6);else contacts.set(key,foot.x);}
    const before=await page.evaluate(()=>({state:StickApp.pet.snapshot(),png:document.getElementById('single-canvas').toDataURL()}));await page.waitForTimeout(200);assert.deepEqual(await page.evaluate(()=>({state:StickApp.pet.snapshot(),png:document.getElementById('single-canvas').toDataURL()})),before);
    const film=await page.evaluate(pngs=>new Promise(resolve=>{const out=document.createElement('canvas');out.width=768;out.height=192;const ctx=out.getContext('2d');ctx.imageSmoothingEnabled=false;let ready=0;pngs.forEach((src,index)=>{const image=new Image();image.onload=()=>{ctx.drawImage(image,index*192,0,192,192);if(++ready===pngs.length)resolve(out.toDataURL());};image.src=src;});}),[frames[1].png,frames[5].png,frames[10].png,frames[16].png]);
    fs.writeFileSync(path.join(review,'daily-walk.png'),Buffer.from(film.split(',')[1],'base64'));results.captures.push('daily-walk.png');
  });
  await check('sin IA local sigue eligiendo actividades y respeta la orden manual durante doce segundos',async()=>{
    await page.locator('#day-details > summary').click();await page.locator('#use-mind').uncheck();assert.match(await page.locator('#mind-status').textContent(),/Rutinas según la hora/);
    await send(page,'haz malabares');let state=await advance(page,7);assert.equal(state.brain.manualHoldIn>0,true);const before=state.brain.decisions;state=await advance(page,14);assert.ok(state.brain.decisions>before);assert.equal(state.brain.lastSource,'routine');assert.equal(state.brain.provider,'routine');
    await page.locator('#day-details > summary').click();await page.locator('#talk-input').press('Escape');
  });
  await check('la persiana tapa los cuarenta y ocho píxeles del cuadrado y se puede abrir',async()=>{
    await send(page,'cierra la persiana');await advance(page,5);
    const curtain=await page.evaluate(()=>{const ctx=document.getElementById('single-canvas').getContext('2d'),data=ctx.getImageData(0,0,48,48).data;let bad=0;for(let y=0;y<48;y++)for(let x=0;x<48;x++){const expected=y%3===0||y===47?[48,59,50]:[203,215,184],offset=(y*48+x)*4;if(expected.some((v,i)=>data[offset+i]!==v))bad++;}return {bad,closed:StickApp.pet.state.room.blindsClosed};});
    assert.equal(curtain.closed,true);assert.equal(curtain.bad,0);await send(page,'abre la persiana');assert.equal((await snapshot(page)).pet.room.blindsClosed,false);
  });
  await check('una petición de parar detiene la autonomía y Reanudar vuelve a activarla',async()=>{
    let state=await send(page,'no hagas nada');assert.equal(state.pet.paused,true);assert.equal(state.brain.enabled,false);
    const before=await snapshot(page);await page.waitForTimeout(150);assert.deepEqual(await snapshot(page),before);
    await page.locator('#pause-pet').click();state=await snapshot(page);assert.equal(state.pet.paused,false);assert.equal(state.brain.enabled,true);
    const decisions=state.brain.decisions;state=await advance(page,3);assert.ok(state.brain.decisions>decisions);
  });
  await check('la portada permanece cuadrada y centrada en cuatro anchos, con controles utilizables',async()=>{
    await page.locator('#talk-input').press('Escape');if(await page.locator('#day-details').getAttribute('open')!==null)await page.locator('#day-details > summary').click();
    const rows=[];for(const width of [320,390,793,1440]){await page.setViewportSize({width,height:width<600?844:1000});const r=await page.evaluate(()=>{const c=document.getElementById('single-canvas').getBoundingClientRect();return {width:innerWidth,height:innerHeight,side:c.width,ratio:c.width/c.height,cx:c.x+c.width/2,cy:c.y+c.height/2,overflow:document.documentElement.scrollWidth>innerWidth};});assert.equal(r.ratio,1);assert.equal(r.overflow,false);assert.ok(Math.abs(r.cx-r.width/2)<2);assert.ok(Math.abs(r.cy-r.height/2)<(width<600?10:2),JSON.stringify(r));rows.push(r);}results.layouts=rows;
  });
  await check('el estado propio persiste sin guardar mensajes y el respaldo antiguo queda intacto',async()=>{
    await send(page,'me llamo Ana');await send(page,'haz malabares');await page.evaluate(()=>{StickApp.pet.state.energy=48;StickApp.save();});const raw=await page.evaluate(()=>localStorage.getItem(StickApp.storageKey));const stored=JSON.parse(raw);assert.equal(stored.version,1);assert.equal(stored.pet.state.memory.userName,'Ana');assert.equal(stored.chat,undefined);assert.ok(!raw.includes('haz malabares'));
    await page.reload();await page.waitForFunction(()=>!!window.StickApp);assert.equal((await snapshot(page)).pet.memory.userName,'Ana');assert.equal(Math.round((await snapshot(page)).pet.energy),48);assert.equal(await page.locator('#talk-reply').textContent(),'');
  });
  await check('volver del archivo de vecinos deja el cerebro activo, también si el navegador restaura la página',async()=>{
    await page.evaluate(()=>{addEventListener('pageshow',event=>{window.__dailyRestored=event.persisted;});});
    await page.goto(new URL('neighbors.html',url).href);await page.waitForFunction(()=>!!window.PetApp);
    await page.goBack();await page.waitForFunction(()=>!!window.StickApp);
    const before=await page.evaluate(()=>{StickApp.brain.setProvider(null);StickApp.brain.setEnabled(true);StickApp.pet.setPaused(false);return StickApp.brain.snapshot().time;});
    const state=await advance(page,1);assert.ok(state.brain.time>before,'el controlador sigue avanzando tras volver');
    results.backNavigation={restoredFromCache:await page.evaluate(()=>window.__dailyRestored===true),active:true};
  });
  await check('migra a Stick desde la pareja y recupera el legado si el nuevo JSON está dañado',async()=>{
    for(const pair of [true,false]){
      const c=await browser.newContext(),p=await c.newPage();try{
        const legacy={version:1,state:{energy:39,mood:68,social:57,curiosity:71,memory:{userName:'Nora'},room:{lightsOn:true,blindsClosed:false},world:{column:2,row:0},autonomous:false}};
        const backup=pair?{version:1,pets:[legacy,{version:1,state:{memory:{userName:'Pip'}}}],duo:{}}:legacy,key=pair?'stick-pair-v1':'stick-pet-v1';
        await p.addInitScript(({key,backup})=>{localStorage.setItem('stick-daily-v1','{corrupto');localStorage.setItem(key,JSON.stringify(backup));},{key,backup});await ready(p);
        const s=await snapshot(p);assert.equal(s.pet.name,'Stick');assert.equal(s.pet.memory.userName,'Nora');assert.equal(Math.round(s.pet.energy),39);assert.equal(s.brain.enabled,true,'la petición nueva activa autonomía propia');assert.deepEqual(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key),backup);
      }finally{await c.close();}
    }
  });
  await check('movimiento reducido inicia en pausa y no cambia los píxeles por sí solo',async()=>{
    const c=await browser.newContext({reducedMotion:'reduce'}),p=await c.newPage();try{await ready(p);assert.equal((await snapshot(p)).pet.paused,true);const before=await p.locator('#single-canvas').evaluate(c=>c.toDataURL());await p.waitForTimeout(200);assert.equal(await p.locator('#single-canvas').evaluate(c=>c.toDataURL()),before);}finally{await c.close();}
  });
  await check('los fotogramas originales y las cien escenas conservan sus fuentes',async()=>{
    const sources=await page.evaluate(()=>({count:CubeSprites.names.filter(n=>CubeSprites.sequences[n].kind!=='authored').reduce((sum,n)=>sum+CubeSprites.animations[n].length,0),changed:CubeSprites.names.filter(n=>CubeSprites.sequences[n].kind!=='authored').filter(n=>JSON.stringify(CubeSprites.animations[n])!==JSON.stringify(({...CubeSheetData.animations,...CubeGifData.animations})[n].frames)),extras:StickExtras.entries.length}));assert.equal(sources.count,202);assert.deepEqual(sources.changed,[]);assert.equal(sources.extras,100);
  });
  // Móvil con un contexto limpio, sin estados de prueba ni mensajes ficticios.
  const mobileContext=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Europe/Madrid'}),mobile=await mobileContext.newPage();try{await ready(mobile);await mobile.waitForFunction(()=>StickApp.brain.snapshot().decisions>0,{},{timeout:12000});await mobile.screenshot({path:path.join(review,'daily-mobile.png')});results.captures.push('daily-mobile.png');}finally{await mobileContext.close();}
  await check('Chrome no presenta errores JavaScript',()=>assert.deepEqual(results.errors,[]));await context.close();
 }catch(error){results.failures.push({name:'inicio o capturas',message:error.message});}
 finally{await browser.close();results.ok=results.failures.length===0;fs.writeFileSync(path.join(review,'daily-browser-results.json'),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));}
 if(!results.ok)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
