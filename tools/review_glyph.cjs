'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.env.STICK_TEST_URL||'http://127.0.0.1:8765/';
const output=path.resolve(__dirname,'../.impeccable/review');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const errors=[],checks=[],captures=[];
 try{
  const context=await browser.newContext({viewport:{width:1280,height:1000},timezoneId:'Europe/Madrid'});
  const page=await context.newPage();page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url());});
  await page.goto(base+'glyph/');await page.waitForFunction(()=>window.StickGlyph);
  for(const action of ['idle','walk','sleep']){
   await page.locator(`[data-action="${action}"]`).click();
   assert.equal(await page.locator(`[data-action="${action}"]`).getAttribute('aria-pressed'),'true');
   if(action==='walk'){
    if(await page.locator('#pause').getAttribute('aria-pressed')==='true')await page.locator('#pause').click();
    const initial=await page.locator('canvas').evaluate(c=>c.toDataURL());
    await page.waitForFunction(previous=>document.querySelector('canvas').toDataURL()!==previous,initial,{timeout:3000});
   }
   if(await page.locator('#pause').getAttribute('aria-pressed')==='false')await page.locator('#pause').click();
   fs.mkdirSync(output,{recursive:true});const name=`glyph-${action}.png`;await page.locator('figure').screenshot({path:path.join(output,name)});captures.push(name);
   const still=await page.locator('canvas').evaluate(c=>c.toDataURL());await page.waitForTimeout(250);assert.equal(await page.locator('canvas').evaluate(c=>c.toDataURL()),still);
   await page.locator('#pause').click();
  }checks.push('tres acciones, movimiento real de Canvas y pausa estable');
  await page.locator('[data-action="idle"]').click();await page.locator('#pause').click();
  await page.locator('#grid').click();assert.equal(await page.locator('#grid').getAttribute('aria-pressed'),'true');checks.push('cuadrícula activable');
  for(const width of [1280,390,320]){
   await page.setViewportSize({width,height:1000});
   const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,buttons:[...document.querySelectorAll('.actions button,.tools button')].map(b=>b.getBoundingClientRect().height)}));assert.equal(layout.overflow,false);assert.ok(layout.buttons.every(x=>x>=48));
   const name=`glyph-${width}.png`;await page.screenshot({path:path.join(output,name)});captures.push(name);
  }checks.push('1280, 390 y 320 px sin desbordamientos; controles de 48 px');
  await page.locator('summary').click();await page.locator('#activate').click();assert.match(await page.locator('#native-status').innerText(),/no puede encender/);checks.push('la web distingue simulación de hardware');
  await page.locator('#automatic').check();assert.equal(await page.locator('#automatic').isChecked(),true);checks.push('rutina automática seleccionable');
  const reduced=await browser.newContext({reducedMotion:'reduce',viewport:{width:390,height:844}});const rp=await reduced.newPage();await rp.goto(base+'glyph/');await rp.waitForFunction(()=>window.StickGlyph);assert.equal(await rp.locator('#pause').getAttribute('aria-pressed'),'true');await reduced.close();checks.push('movimiento reducido empieza pausado');
  assert.deepEqual(errors,[]);checks.push('sin errores HTTP ni JavaScript');
  const report={ok:true,surface:'vista web; no demuestra funcionamiento del hardware Glyph',checks,captures};fs.writeFileSync(path.join(output,'glyph-review.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
