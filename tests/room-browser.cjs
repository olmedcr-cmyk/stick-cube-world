/* Escenas ligadas a los bordes: render real y recorrido de órdenes en Chrome.
   Usa rutinas locales; no necesita llamadas al modelo ni instala paquetes. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),review=path.join(root,'.impeccable/review'),url=process.env.STICK_TEST_URL||'http://127.0.0.1:8765/';
const results={date:'2026-11-06',ok:false,browser:'Chrome real',checks:[],failures:[],errors:[],captures:[],sampleCount:0};
fs.mkdirSync(review,{recursive:true});
async function check(name,run){try{await run();results.checks.push(name);}catch(error){results.failures.push({name,message:error.message});console.error(name+': '+error.message);}}
async function ready(page){await page.goto(url);await page.waitForFunction(()=>!!window.StickApp?.brain&&!!window.StickRoomScenes);}
async function send(page,text){if(!await page.locator('#talk-panel').isVisible())await page.locator('#talk-toggle').click();await page.locator('#talk-input').fill(text);await page.locator('#talk-send').click();return page.evaluate(()=>StickApp.pet.snapshot());}
async function show(page,id,time=0){await page.evaluate(({id,time})=>{StickApp.brain.notifyUserAction();StickApp.pet.perform(id);StickApp.pet.state.actionTime=time;StickApp.pet.setPaused(true);StickApp.render();},{id,time});}
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},timezoneId:'Europe/Madrid'});
  await context.addInitScript(()=>localStorage.setItem('stick-daily-v1',JSON.stringify({version:1,enabled:true,settings:{useMind:false}})));
  const page=await context.newPage();page.on('pageerror',error=>results.errors.push(error.message));await ready(page);
  await check('las diecinueve escenas se ejecutan escribiendo y el catálogo anterior sigue intacto',async()=>{
    const entries=await page.evaluate(()=>StickRoomScenes.entries.map(({id,command,duration})=>({id,command,duration})));
    assert.equal(entries.length,19);results.sceneIds=entries.map(entry=>entry.id);
    for(const entry of entries){const state=await send(page,entry.command);assert.equal(state.action,entry.id,entry.command);assert.equal(state.actionDuration,entry.duration);}
    assert.equal(await page.evaluate(()=>StickExtras.entries.length),100);await page.locator('#talk-input').press('Escape');
  });
  await check('Su día permite elegir cualquiera de las diecinueve escenas sin desplegar otro cuadrado',async()=>{
    await page.locator('#day-details > summary').click();assert.equal(await page.locator('#room-choice option').count(),19);
    await page.locator('#room-choice').selectOption('ceiling_neighbor');assert.ok((await page.locator('#room-description').textContent()).length>10);
    await page.locator('#room-play').click();assert.equal(await page.evaluate(()=>StickApp.pet.state.action),'ceiling_neighbor');assert.equal(await page.locator('canvas').count(),1);
    await page.setViewportSize({width:320,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.locator('#day-details > summary').click();await page.setViewportSize({width:1440,height:1000});
  });
  await check('todas las fases se dibujan en Canvas real con dos colores y ninguna coordenada fuera del cuadrado',async()=>{
    const audit=await page.evaluate(()=>{
      const out=document.createElement('canvas');out.width=out.height=48;const ctx=out.getContext('2d');const fill=ctx.fillRect.bind(ctx);let sampleCount=0,bad=[];
      ctx.fillRect=(x,y,w,h)=>{if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||x+w>48||y+h>48)bad.push([x,y,w,h]);fill(x,y,w,h);};
      const sequences=[];
      for(const entry of StickRoomScenes.entries){const signatures=[];for(let frame=0;frame<=Math.ceil(entry.duration*8);frame++){
        const time=Math.min(entry.duration,frame/8);SingleRenderer.draw(ctx,{action:entry.id,actionTime:time,actionDuration:entry.duration,room:{lightsOn:true,blindsClosed:false}});sampleCount++;
        const data=ctx.getImageData(0,0,48,48).data,colors=new Set();let hash=2166136261;for(let i=0;i<data.length;i+=4){colors.add(`${data[i]},${data[i+1]},${data[i+2]},${data[i+3]}`);hash=Math.imul(hash^data[i],16777619)>>>0;}if(colors.size!==2)bad.push({id:entry.id,time,colors:[...colors]});signatures.push(hash);
      }sequences.push({id:entry.id,distinct:new Set(signatures).size});}
      return{sampleCount,bad,sequences};
    });
    assert.deepEqual(audit.bad,[]);assert.ok(audit.sequences.every(scene=>scene.distinct>=6));results.sampleCount=audit.sampleCount;results.motionSamples=audit.sequences;
  });
  await check('el borde inferior es la base y no queda la antigua raya de suelo',async()=>{
    await show(page,'motion',.35);const data=await page.evaluate(()=>{const ctx=document.getElementById('single-canvas').getContext('2d'),image=ctx.getImageData(0,0,48,48).data;let floor=0,lastRow=0;for(let y=0;y<48;y++)for(let x=0;x<48;x++){const i=(y*48+x)*4;if(image[i]===155&&image[i+1]===173&&image[i+2]===136)floor++;if(y===47&&image[i]===48&&image[i+1]===59&&image[i+2]===50)lastRow++;}return{floor,lastRow};});
    assert.equal(data.floor,0);assert.ok(data.lastRow>0&&data.lastRow<20);
  });
  await check('pausa congela una visita y una orden posterior retira al visitante sin restos',async()=>{
    await show(page,'room_ball_pair',5);const before=await page.locator('#single-canvas').evaluate(canvas=>canvas.toDataURL());await page.waitForTimeout(150);assert.equal(await page.locator('#single-canvas').evaluate(canvas=>canvas.toDataURL()),before);
    const state=await send(page,'rascate la cabeza');assert.equal(state.action,'scratch_head');
    const equal=await page.evaluate(()=>{StickApp.pet.setPaused(true);StickApp.render();const canvas=document.createElement('canvas');canvas.width=canvas.height=48;SingleRenderer.draw(canvas.getContext('2d'),StickApp.pet.state);return canvas.toDataURL()===document.getElementById('single-canvas').toDataURL();});assert.equal(equal,true);await page.locator('#talk-input').press('Escape');
  });
  await check('el cerebro ofrece las nuevas escenas y conserva autonomía tras una petición',async()=>{
    const state=await page.evaluate(()=>{StickApp.pet.state.energy=82;StickApp.pet.perform('scratch_head');StickApp.brain.notifyUserAction();for(let t=0;t<20;t+=.1){StickApp.pet.update(.1);StickApp.brain.update(.1);}StickApp.pet.setPaused(true);StickApp.render();return{decisions:StickApp.brain.snapshot().decisions,allowed:StickApp.brain.getContext().allowedActions.map(entry=>entry.id),ids:StickRoomScenes.entries.filter(entry=>StickApp.brain.snapshot().period!=='night'||entry.energy==='calm').map(entry=>entry.id),source:StickApp.brain.snapshot().lastSource};});
    assert.ok(state.decisions>0);assert.equal(state.source,'routine');for(const id of state.ids)assert.ok(state.allowed.includes(id),id);
  });
  await check('escritorio y móvil conservan un único cuadrado centrado sin desbordamiento',async()=>{
    const layouts=[];for(const width of [320,390,793,1440]){await page.setViewportSize({width,height:width<600?844:1000});const r=await page.locator('#single-canvas').evaluate(canvas=>{const box=canvas.getBoundingClientRect();return{width:innerWidth,height:innerHeight,native:[canvas.width,canvas.height],side:box.width,cx:box.x+box.width/2,cy:box.y+box.height/2,ratio:box.width/box.height,overflow:document.documentElement.scrollWidth>innerWidth};});assert.deepEqual(r.native,[48,48]);assert.equal(r.ratio,1);assert.equal(r.overflow,false);assert.ok(Math.abs(r.cx-r.width/2)<2&&Math.abs(r.cy-r.height/2)<10);layouts.push(r);}results.layouts=layouts;
  });
  // Contactos de cuatro fases por escena, derivados directamente del renderer.
  const sheets=await page.evaluate(()=>{
    return [StickRoomScenes.entries.slice(0,9),StickRoomScenes.entries.slice(9)].map(entries=>{
      const out=document.createElement('canvas');out.width=1176;out.height=Math.ceil(entries.length/3)*144;const ctx=out.getContext('2d');ctx.fillStyle='#f3f1e8';ctx.fillRect(0,0,out.width,out.height);ctx.imageSmoothingEnabled=false;
      const cell=document.createElement('canvas');cell.width=cell.height=48;const painter=cell.getContext('2d');
      entries.forEach((entry,index)=>{const x=8+(index%3)*392,y=8+Math.floor(index/3)*144;ctx.fillStyle='#303b32';ctx.font='14px Arial';ctx.fillText(entry.label,x,y+17);[.12,.34,.58,.82].forEach((q,frame)=>{SingleRenderer.draw(painter,{action:entry.id,actionTime:q*entry.duration,actionDuration:entry.duration,room:{lightsOn:true,blindsClosed:false}});ctx.drawImage(cell,x+frame*96,y+30,96,96);});});return out.toDataURL();
    });
  });
  for(let i=0;i<sheets.length;i++){const name=`room-contact-${i+1}.png`;fs.writeFileSync(path.join(review,name),Buffer.from(sheets[i].split(',')[1],'base64'));results.captures.push(name);}
  await page.setViewportSize({width:1440,height:1000});await show(page,'jump_rope',3.5);await page.screenshot({path:path.join(review,'room-desktop.png')});results.captures.push('room-desktop.png');
  await page.setViewportSize({width:390,height:844});await show(page,'drum_kit',4.5);await page.screenshot({path:path.join(review,'room-mobile.png')});results.captures.push('room-mobile.png');
  await check('Chrome no presenta errores JavaScript',()=>assert.deepEqual(results.errors,[]));await context.close();
 }catch(error){results.failures.push({name:'inicio o capturas',message:error.message});}
 finally{await browser.close();results.ok=results.failures.length===0;fs.writeFileSync(path.join(review,'room-browser-results.json'),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));}
 if(!results.ok)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
