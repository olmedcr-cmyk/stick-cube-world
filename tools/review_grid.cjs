/* Comprobación focal de cuadrícula, aislada del guardado y del modelo del usuario. */
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.impeccable/review');
const url=process.env.STICK_TEST_URL||'http://127.0.0.1:8765/';
const report={date:new Date().toISOString(),ok:false,browser:'Chrome real',checks:[],failures:[],errors:[],networkErrors:[],httpErrors:[],layouts:[],captures:[]};
async function check(name,run){try{await run();report.checks.push(name);}catch(error){report.failures.push({name,message:error.message});}}
async function ready(page){await page.goto(url,{timeout:5000});await page.waitForFunction(()=>!!window.StickApp,{},{timeout:5000});}
async function pause(page){if(await page.locator('#pause-pet').getAttribute('aria-pressed')!=='true')await page.locator('#pause-pet').click();}
async function snapshot(page){return page.evaluate(()=>({bitmap:document.getElementById('single-canvas').toDataURL(),pet:StickApp.pet.snapshot(),memory:JSON.stringify(StickApp.pet.state.memory)}));}
async function capture(page,name,locator){const target=locator?page.locator(locator):page;await target.screenshot({path:path.join(out,name),timeout:5000});report.captures.push(name);}
(async()=>{
 fs.mkdirSync(out,{recursive:true});let browser;
 try{
  browser=await chromium.launch({headless:true,channel:'chrome',timeout:5000});
  const context=await browser.newContext({viewport:{width:1440,height:1000},timezoneId:'Europe/Madrid'});context.setDefaultTimeout(5000);context.setDefaultNavigationTimeout(5000);
  // Un guardado anterior sin showGrid permite comprobar la migración. La marca
  // es sólo del contexto temporal: no pisa el cambio al recargar la página.
  await context.addInitScript(()=>{if(!localStorage.getItem('grid-review-seeded')){localStorage.setItem('stick-daily-v1',JSON.stringify({version:1,enabled:true,settings:{useMind:false},pet:{version:1,state:{energy:73,mood:82,social:71,memory:{userName:'Prueba local',interactions:3,decisions:7,favoriteAction:'xylophone'}}}}));localStorage.setItem('grid-review-seeded','1');}});
  const page=await context.newPage();page.on('pageerror',error=>report.errors.push(error.message));page.on('requestfailed',request=>report.networkErrors.push({url:request.url(),error:request.failure()?.errorText}));page.on('response',response=>{if(response.status()>=400)report.httpErrors.push({url:response.url(),status:response.status()});});
  await ready(page);
  await check('un guardado previo sin showGrid migra a cuadrícula apagada y conserva sus preferencias y memoria',async()=>{
   assert.equal(await page.locator('#grid-toggle').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#single-world').getAttribute('data-grid'),'false');assert.equal(await page.locator('#grid-info').isVisible(),false);
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('stick-daily-v1')));assert.deepEqual(saved.settings,{useMind:false,showGrid:false});assert.equal(saved.pet.state.memory.userName,'Prueba local');assert.equal(saved.pet.state.memory.interactions,3);assert.equal(saved.pet.state.memory.favoriteAction,'xylophone');
   const content=await page.locator('#single-world').evaluate(el=>getComputedStyle(el,'::after').content);assert.equal(content,'none');
  });
  await pause(page);
  await check('activar la cuadrícula no altera ni un píxel del bitmap ni la memoria de la mascota pausada',async()=>{
   const before=await snapshot(page);await page.locator('#grid-toggle').click();const after=await snapshot(page);assert.deepEqual(after,before);
   assert.equal(await page.locator('#single-world').getAttribute('data-grid'),'true');assert.equal(await page.locator('#grid-toggle').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#grid-info').isVisible(),true);assert.equal(await page.locator('#grid-dimensions').textContent(),'48 × 48 · 2.304 píxeles');
   report.overlay=await page.locator('#single-world').evaluate(el=>{const style=getComputedStyle(el,'::after');return{content:style.content,pointerEvents:style.pointerEvents,backgroundImage:style.backgroundImage,backgroundSize:style.backgroundSize,columns:el.style.getPropertyValue('--grid-columns'),rows:el.style.getPropertyValue('--grid-rows')};});
   assert.equal(report.overlay.pointerEvents,'none');assert.equal(report.overlay.columns,'48');assert.equal(report.overlay.rows,'48');assert.match(report.overlay.backgroundImage,/linear-gradient/);
  });
  await check('Space apaga y vuelve a activar el control con foco sin cambiar el bitmap pausado',async()=>{
   const before=await snapshot(page);await page.locator('#grid-toggle').focus();await page.locator('#grid-toggle').press('Space');assert.equal(await page.locator('#grid-toggle').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#grid-info').isVisible(),false);assert.deepEqual(await snapshot(page),before);
   await page.locator('#grid-toggle').press('Space');assert.equal(await page.locator('#grid-toggle').getAttribute('aria-pressed'),'true');assert.deepEqual(await snapshot(page),before);
  });
  await check('la selección de cuadrícula persiste al recargar sin sustituir la memoria existente',async()=>{
   const memory=await page.evaluate(()=>JSON.stringify(StickApp.pet.state.memory));assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('stick-daily-v1')).settings.showGrid),true);
   await page.reload({timeout:5000});await page.waitForFunction(()=>!!window.StickApp,{},{timeout:5000});await pause(page);
   assert.equal(await page.locator('#grid-toggle').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#single-world').getAttribute('data-grid'),'true');assert.equal(await page.locator('#grid-info').isVisible(),true);assert.equal(await page.evaluate(()=>JSON.stringify(StickApp.pet.state.memory)),memory);
   report.persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('stick-daily-v1')).settings);
  });
  await check('la cuadrícula mantiene el cuadrado centrado y los tres botones de al menos 44px en 1440,390 y320',async()=>{
   for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:width===1440?1000:844});
    const layout=await page.evaluate(()=>{const canvas=document.getElementById('single-canvas'),r=canvas.getBoundingClientRect();return{width:innerWidth,height:innerHeight,native:[canvas.width,canvas.height],side:r.width,ratio:r.width/r.height,cx:r.x+r.width/2,cy:r.y+r.height/2,overflow:document.documentElement.scrollWidth>innerWidth,buttons:[...document.querySelectorAll('.pet-controls button')].map(el=>({id:el.id,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height}))};});
    report.layouts.push(layout);assert.deepEqual(layout.native,[48,48]);assert.equal(layout.ratio,1);assert.equal(layout.overflow,false);assert.ok(Math.abs(layout.cx-layout.width/2)<2&&Math.abs(layout.cy-layout.height/2)<10);assert.ok(layout.buttons.every(button=>button.width>=44&&button.height>=44));
    await capture(page,`grid-${width}.png`);
   }
   await page.setViewportSize({width:390,height:844});await capture(page,'grid-closeup.png','#single-world');
  });
  await check('durante el sueño el fondo oscuro usa una cuadrícula clara sin cambiar el bitmap al apagarla',async()=>{
   await page.evaluate(()=>{StickApp.brain.notifyUserAction();StickApp.pet.receive('duerme');for(let n=0;n<20;n++)StickApp.pet.update(.1);StickApp.pet.setPaused(true);StickApp.render();});
   assert.equal(await page.evaluate(()=>StickApp.pet.state.action),'sleep');assert.equal(await page.locator('#single-world').getAttribute('data-tone'),'dark');
   report.dark=await page.locator('#single-world').evaluate(el=>({tone:el.dataset.tone,rgb:getComputedStyle(el).getPropertyValue('--grid-rgb').trim(),image:getComputedStyle(el,'::after').backgroundImage}));assert.equal(report.dark.rgb,'203 215 184');
   await capture(page,'grid-dark.png');const before=await snapshot(page);await page.locator('#grid-toggle').click();assert.deepEqual(await snapshot(page),before);await page.locator('#grid-toggle').click();assert.deepEqual(await snapshot(page),before);
  });
  await check('la carga y recarga reciben los scripts completos sin errores de red ni JavaScript',async()=>{assert.deepEqual(report.networkErrors,[]);assert.deepEqual(report.errors,[]);assert.deepEqual(report.httpErrors.filter(error=>!error.url.endsWith('/favicon.ico')),[]);});
  await context.close();
 }catch(error){report.failures.push({name:'inicio o capturas',message:error.message});}
 finally{if(browser)await browser.close();report.ok=report.failures.length===0;fs.writeFileSync(path.join(out,'grid-review.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));if(!report.ok)process.exitCode=1;}
})().catch(error=>{console.error(error);process.exitCode=1;});
