/* Dos vecinos: integración y píxeles reales en Chrome, sin dependencias del producto.
   PLAYWRIGHT_MODULE apunta al runtime local de pruebas. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const url=pathToFileURL(path.join(root,'neighbors.html')).href;
const review=path.join(root,'.impeccable/review');
const viewports=[320,390,793,1280,1440];
const migrationOnly=process.argv.includes('--migration-only');
const capturesOnly=process.argv.includes('--captures-only');
const focused=migrationOnly||capturesOnly;
const resultPath=path.join(review,'duo-browser-results.json');
const results=focused&&fs.existsSync(resultPath)?JSON.parse(fs.readFileSync(resultPath,'utf8')):{ok:false,browser:'Chrome real',viewports,checks:[],failures:[],errors:[],captures:[]};
fs.mkdirSync(review,{recursive:true});
const state=page=>page.evaluate(()=>PetApp.duo.snapshot());
async function check(name,fn){try{await fn();if(!results.checks.includes(name))results.checks.push(name);}catch(error){results.failures.push({name,message:error.message,stack:error.stack});console.error(name+': '+error.message);}}
async function ready(page){await page.goto(url);await page.waitForFunction(()=>!!window.PetApp?.duo);}
async function manual(page){await page.evaluate(()=>{PetApp.duo.reset();PetApp.duo.setAutonomous(false);PetApp.duo.setPaused(true);PetApp.setView('together');PetApp.selectPet(0);PetApp.render();});}
async function advance(page,seconds){return page.evaluate(seconds=>{const duo=PetApp.duo;duo.setPaused(false);for(let rest=seconds;rest>1e-8;){const dt=Math.min(.1,rest);duo.update(dt,{allowSocial:PetApp.view==='together'});rest-=dt;}duo.setPaused(true);PetApp.render();return duo.snapshot();},seconds);}
async function send(page,text,target='selected'){await page.locator('#message-target').selectOption(target);await page.locator('#message-input').fill(text);await page.locator('#send-message').click();return state(page);}
async function report(page){return page.evaluate(()=>DuoRenderer.draw(document.getElementById('duo-canvas').getContext('2d'),PetApp.duo.state,PetApp.pets,{selected:PetApp.duo.state.selected}));}
async function joint(page,kind){await page.locator(`[data-interaction="${kind}"]`).click();await page.evaluate(()=>{PetApp.duo.setPaused(true);PetApp.render();});return state(page);}

(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1100}}),page=await context.newPage();
  page.on('pageerror',error=>results.errors.push(error.message));await ready(page);
  if(!focused){
  await check('dos cuadrados planos, ocho juegos y dos identidades desde el inicio',async()=>{
    assert.equal(await page.locator('#duo-area').isVisible(),true);assert.equal(await page.locator('#solo-area').isVisible(),false);
    assert.equal(await page.locator('[data-interaction]').count(),8);
    const initial=await state(page);assert.deepEqual(initial.actors.map(a=>a.id),['stick','pip']);assert.deepEqual(initial.petStates.map(p=>p.name),['Stick','Pip']);
    const render=await report(page);assert.deepEqual(render.actors.map(a=>a.variant),['stick','pip']);assert.equal(new Set(render.actors.map(a=>a.id)).size,2);
    const pixels=await page.evaluate(()=>{const c=document.getElementById('duo-canvas'),ctx=c.getContext('2d'),data=ctx.getImageData(0,0,128,64).data,colors=new Set();for(let i=0;i<data.length;i+=4)colors.add([...data.slice(i,i+4)].join(','));return {native:[c.width,c.height],colors:[...colors],smoothing:ctx.imageSmoothingEnabled};});
    assert.deepEqual(pixels.native,[128,64]);assert.equal(pixels.smoothing,false);assert.ok(pixels.colors.length<12,'paleta mínima sin antialias');results.initialColors=pixels.colors;
  });
  await check('selección y necesidades independientes, mensajes dirigidos y nombres explícitos',async()=>{
    await manual(page);await page.evaluate(()=>{PetApp.pets[0].state.energy=27;PetApp.pets[1].state.energy=81;PetApp.render();});
    await page.locator('#select-pip').click();assert.match(await page.locator('#selected-name').textContent(),/Pip/);assert.equal(await page.locator('#need-energy').getAttribute('value'),'81');assert.match(await page.locator('#library-target').textContent(),/Pip/);
    let s=await send(page,'haz malabares');assert.equal(s.petStates[1].action,'juggle');assert.equal(s.petStates[0].action,'idle');
    s=await send(page,'Stick, anda en bici','pip');assert.equal(s.petStates[0].action,'bike');assert.equal(s.petStates[1].action,'juggle');
    await page.locator('#select-stick').click();assert.match(await page.locator('#selected-name').textContent(),/Stick/);assert.ok(Number(await page.locator('#need-energy').getAttribute('value'))<=27);
  });
  await check('un mensaje para ambos produce una respuesta por personaje, sin duplicación',async()=>{
    await manual(page);const before=await page.locator('#chat-log > *').count();await send(page,'me llamo Clara','both');
    const appended=await page.locator('#chat-log > *').evaluateAll((nodes,before)=>nodes.slice(before).map(n=>n.textContent),before);
    assert.equal(appended.length,3,JSON.stringify(appended));assert.equal(appended.filter(t=>/Yo soy Stick/.test(t)).length,1);assert.equal(appended.filter(t=>/Yo soy Pip/.test(t)).length,1);
    const s=await state(page);assert.equal(s.petStates[0].memory.userName,'Clara');assert.equal(s.petStates[1].memory.userName,'Clara');
  });
  await check('ocho juegos recorren acercamiento, actividad y regreso, con un único objeto compartido',async()=>{
    const sampled=[];
    for(const kind of ['greet','visit','ball','high_five','tug','help','gift','dance']){
      await manual(page);let s=await joint(page,kind);assert.equal(s.interaction.kind,kind);assert.equal(s.interaction.phase,'approach');
      const travel=s.interaction.travelDuration,play=s.interaction.playDuration;
      s=await advance(page,travel+.2);assert.equal(s.interaction.phase,'play',kind);
      const drawn=await report(page);assert.equal(drawn.actors.length,2,kind);assert.equal(new Set(drawn.actors.map(a=>a.id)).size,2,kind);
      if(['ball','tug','help','gift'].includes(kind))assert.equal(drawn.objects.length,1,kind+' tiene un solo objeto compartido');
      if(kind==='visit'){assert.equal(s.actors[0].room,1);assert.equal(s.actors[1].room,1);assert.ok(s.actors[0].x>64);}
      sampled.push({kind,playActors:drawn.actors,objects:drawn.objects});
      s=await advance(page,play);assert.equal(s.interaction.phase,'return',kind);
      s=await advance(page,travel);assert.equal(s.interaction,null,kind);assert.deepEqual(s.actors.map(a=>a.x),[24,104]);assert.deepEqual(s.actors.map(a=>a.room),[0,1]);
      assert.equal(s.relationship.sharedCount,1);assert.equal(s.relationship.affinity,24);
      s=await advance(page,1);assert.equal(s.relationship.sharedCount,1);assert.equal(s.relationship.affinity,24);
    }results.sharedScenes=sampled;
  });
  await check('Pip también cruza a la casa de Stick y conserva su identidad',async()=>{
    await manual(page);await page.locator('#select-pip').click();let s=await joint(page,'visit');assert.equal(s.interaction.initiator,1);s=await advance(page,3.3);
    assert.deepEqual(s.actors.map(a=>a.room),[0,0]);assert.deepEqual(s.actors.map(a=>a.id),['stick','pip']);assert.deepEqual((await report(page)).actors.map(a=>a.variant),['stick','pip']);
  });
  await check('pausa conjunta congela acciones, posiciones y necesidades; separar cancela sin recompensas',async()=>{
    await manual(page);await joint(page,'ball');await advance(page,3);const before=await state(page);await page.waitForTimeout(250);assert.deepEqual(await state(page),before);
    await page.locator('#duo-connection').click();let s=await state(page);assert.equal(s.connected,false);assert.equal(s.interaction,null);assert.deepEqual(s.actors.map(a=>a.x),[24,104]);assert.equal(s.relationship.sharedCount,0);
    await send(page,'pásense la pelota','both');s=await state(page);assert.equal(s.interaction,null);assert.match(await page.locator('#chat-log').textContent(),/separados/);
    await page.locator('#duo-connection').click();s=await joint(page,'ball');assert.equal(s.connected,true);assert.equal(s.interaction.kind,'ball');
    await page.locator('#duo-home').click();s=await state(page);assert.equal(s.interaction,null);assert.deepEqual(s.actors.map(a=>a.x),[24,104]);
  });
  await check('una orden individual interrumpe el juego; dormir, oscuridad y negación bloquean lo compartido',async()=>{
    await manual(page);await joint(page,'tug');let s=await send(page,'Pip, haz malabares','both');assert.equal(s.interaction,null);assert.equal(s.petStates[1].action,'juggle');assert.deepEqual(s.actors.map(a=>a.x),[24,104]);
    await manual(page);await send(page,'Pip, duérmete');await advance(page,15);s=await joint(page,'ball');assert.equal(s.interaction,null);assert.equal(s.petStates[1].action,'sleep');
    await manual(page);await send(page,'Pip, apaga la luz');await advance(page,15);s=await joint(page,'greet');assert.equal(s.interaction,null);assert.equal(s.petStates[1].room.lightsOn,false);
    await manual(page);s=await send(page,'no se pasen la pelota','both');assert.equal(s.interaction,null);
  });
  await check('las cien aventuras siguen disponibles para Pip y mantienen separado el estado de Stick',async()=>{
    await manual(page);await page.locator('#select-pip').click();
    const bad=await page.evaluate(()=>{const bad=[];PetApp.duo.setAutonomous(false);for(const entry of StickExtras.entries){PetApp.pets[1].reset();PetApp.pets[1].state.world.column=1;PetApp.pets[1].state.world.row=1;const result=PetApp.perform(entry.id);if(PetApp.pets[1].state.action!==entry.id||PetApp.pets[0].state.action!=='idle')bad.push({id:entry.id,result,actions:PetApp.pets.map(p=>p.state.action)});}PetApp.duo.setPaused(true);PetApp.render();return bad;});assert.deepEqual(bad,[]);
    await page.locator('#animation-search').fill('cristales');assert.equal(await page.locator('[data-animation]').count(),1);await page.locator('[data-animation="clean_window"]').click();assert.equal((await state(page)).petStates[1].action,'clean_window');await page.locator('#animation-search').fill('');
  });
  await check('Su mundo conserva el mapa individual y no oculta un juego compartido activo',async()=>{
    await manual(page);await joint(page,'ball');await page.locator('#view-solo').click();assert.equal(await page.locator('#solo-area').isVisible(),true);assert.equal(await page.locator('#duo-area').isVisible(),false);assert.equal((await state(page)).interaction,null);
    await page.evaluate(()=>{PetApp.pet.state.world.row=2;PetApp.pet.state.world.column=1;PetApp.perform('ladder_up');});await advance(page,7);assert.equal((await state(page)).petStates[0].world.row,1);
    const native=await page.locator('#pet-canvas').evaluate(c=>[c.width,c.height]);assert.deepEqual(native,[96,96]);
    await page.locator('#view-together').click();assert.equal(await page.locator('#duo-area').isVisible(),true);
  });
  await check('estados propios y relación persisten; el diálogo no se guarda ni se restaura',async()=>{
    await manual(page);await send(page,'me llamo Lía','stick');await send(page,'me llamo Teo','pip');await joint(page,'gift');await advance(page,12);
    await page.evaluate(()=>{PetApp.pets[0].state.energy=31;PetApp.pets[1].state.energy=77;PetApp.selectPet('pip');PetApp.saveState();});
    const before=await state(page);const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem(PetApp.storageKey)));assert.equal(saved.version,1);assert.equal(saved.pets.length,2);assert.ok(saved.duo);assert.equal(saved.chat,undefined);
    await page.reload();await page.waitForFunction(()=>!!window.PetApp?.duo);const after=await state(page);assert.equal(after.petStates[0].memory.userName,'Lía');assert.equal(after.petStates[1].memory.userName,'Teo');assert.equal(Math.round(after.petStates[0].energy),31);assert.equal(Math.round(after.petStates[1].energy),77);assert.equal(after.selected,1);assert.deepEqual(after.relationship,before.relationship);assert.equal(after.interaction,null);assert.equal(await page.locator('#chat-log').getByText('me llamo Teo',{exact:true}).count(),0);
  });
  await check('migración de Stick conserva memoria, necesidades, mapa, persiana y autonomía',async()=>{
    const c=await browser.newContext(),p=await c.newPage();try{await ready(p);
      const legacy=await p.evaluate(()=>{const pet=PetEngine.createPet({seed:4});pet.state.energy=39;pet.state.mood=67;pet.state.memory.userName='Nora';pet.state.world.column=2;pet.state.world.row=0;pet.state.room.blindsClosed=true;pet.setAutonomous(false);return pet.serialize();});
      // pagehide guarda el estado actual; inyectamos el legado al inicio siguiente.
      await p.addInitScript(legacy=>{localStorage.removeItem('stick-pair-v1');localStorage.setItem('stick-pet-v1',JSON.stringify(legacy));},legacy);await p.reload();await p.waitForFunction(()=>!!window.PetApp?.duo);const migrated=await state(p);assert.equal(Math.round(migrated.petStates[0].energy),39);assert.equal(Math.round(migrated.petStates[0].mood),67);assert.equal(migrated.petStates[0].memory.userName,'Nora');assert.deepEqual(migrated.petStates[0].world,{column:2,row:0,columns:3,rows:3});assert.equal(migrated.petStates[0].room.blindsClosed,true);assert.equal(migrated.autonomous,false);assert.equal(migrated.petStates[1].name,'Pip');assert.equal(await p.evaluate(()=>!!localStorage.getItem('stick-pet-v1')),true);
    }finally{await c.close();}
  });
  await check('almacenamiento dañado y valores inválidos no impiden arrancar',async()=>{
    for(const raw of ['{invalido',JSON.stringify({version:1,pets:[null,{}],duo:{version:1,state:{selected:99,connected:'sí',relationship:{affinity:900,sharedCount:-4}}},view:'mala'})]){
      const c=await browser.newContext(),p=await c.newPage();try{await p.addInitScript(raw=>localStorage.setItem('stick-pair-v1',raw),raw);await ready(p);const s=await state(p);assert.equal(s.actors.length,2);assert.deepEqual(s.actors.map(a=>a.id),['stick','pip']);assert.ok(s.selected===0||s.selected===1);assert.ok(s.relationship.affinity>=0&&s.relationship.affinity<=100);assert.ok(s.relationship.sharedCount>=0);assert.ok(s.petStates.every(p=>Number.isFinite(p.energy)));}finally{await c.close();}
    }
  });
  await check('dos cuadrados sin deformación ni desbordamiento en cinco anchuras',async()=>{
    await manual(page);for(const width of viewports){await page.setViewportSize({width,height:900});const layout=await page.evaluate(()=>{const c=document.getElementById('duo-canvas'),box=c.getBoundingClientRect();return {native:[c.width,c.height],ratio:box.width/box.height,overflow:document.documentElement.scrollWidth>innerWidth,width:box.width,smoothing:c.getContext('2d').imageSmoothingEnabled};});assert.deepEqual(layout.native,[128,64]);assert.ok(Math.abs(layout.ratio-2)<.01,width+' px');assert.equal(layout.overflow,false,width+' px');assert.ok(layout.width>0);assert.equal(layout.smoothing,false);}
  });
  await check('movimiento reducido pausa los dos personajes y la escena común',async()=>{
    const c=await browser.newContext({reducedMotion:'reduce'}),p=await c.newPage();try{await ready(p);const s=await state(p);assert.equal(s.paused,true);assert.ok(s.petStates.every(p=>p.paused));await p.waitForTimeout(200);assert.deepEqual(await state(p),s);}finally{await c.close();}
  });
  }
  if(!capturesOnly){
    await check('un guardado de pareja corrupto recupera el legado válido de Stick',async()=>{
      const c=await browser.newContext(),p=await c.newPage();try{
        p.on('pageerror',error=>results.errors.push(error.message));await ready(p);
        const legacy=await p.evaluate(()=>{const pet=PetEngine.createPet({seed:7});pet.state.energy=43;pet.state.mood=61;pet.state.memory.userName='Cora';pet.state.world.column=0;pet.state.world.row=1;pet.state.room.blindsClosed=true;pet.setAutonomous(false);return pet.serialize();});
        await p.addInitScript(legacy=>{localStorage.setItem('stick-pair-v1','{json corrupto');localStorage.setItem('stick-pet-v1',JSON.stringify(legacy));},legacy);
        await p.reload();await p.waitForFunction(()=>!!window.PetApp?.duo);
        const migrated=await state(p);assert.equal(Math.round(migrated.petStates[0].energy),43);assert.equal(Math.round(migrated.petStates[0].mood),61);assert.equal(migrated.petStates[0].memory.userName,'Cora');assert.deepEqual(migrated.petStates[0].world,{column:0,row:1,columns:3,rows:3});assert.equal(migrated.petStates[0].room.blindsClosed,true);assert.equal(migrated.autonomous,false);assert.equal(migrated.petStates[1].name,'Pip');
        assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('stick-pet-v1'))),legacy,'el original legado se conserva');
        assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem(PetApp.storageKey)).pets.length),2,'se guarda una pareja válida recuperada');
      }finally{await c.close();}
    });
    if(migrationOnly){results.focal=results.focal||{};results.focal.migration={date:'2026-10-27',scope:'JSON de pareja corrupto + legado válido: memoria, necesidades, mapa, persiana, autonomía y conservación del original',ok:results.failures.length===0};}
  }
  if(!migrationOnly){
  // Una tanda de capturas con contextos nuevos, para evitar teselas al redimensionar Chrome.
  for(const [name,width,height]of[['desktop',1440,1100],['mobile',390,844],['user',793,887]]){
    const c=await browser.newContext({viewport:{width,height}}),p=await c.newPage();try{await ready(p);await manual(p);await joint(p,'ball');await advance(p,4.2);await p.evaluate(()=>scrollTo(0,0));
      for(const fullPage of capturesOnly?[false]:[false,true]){const file=`duo-${name}${fullPage?'-full':''}.png`;await p.screenshot({path:path.join(review,file),fullPage});if(!results.captures.includes(file))results.captures.push(file);}
    }finally{await c.close();}
  }
  if(capturesOnly){results.focal=results.focal||{};results.focal.captures={date:'2026-10-27',scope:'Confirmación visible tras ajuste de contraste',files:['duo-desktop.png','duo-mobile.png','duo-user.png'],ok:results.failures.length===0};}
  }
  await check('Chrome no registra errores de JavaScript',()=>assert.deepEqual(results.errors,[]));await context.close();
 }catch(error){results.failures.push({name:'inicialización o capturas',message:error.message,stack:error.stack});}
 finally{await browser.close();results.ok=results.failures.length===0;fs.writeFileSync(path.join(review,'duo-browser-results.json'),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));}
 if(!results.ok)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
