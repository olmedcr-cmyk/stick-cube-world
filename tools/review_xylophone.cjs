/* Compara el xilófono del archivo y su escena nueva en Chrome real.
   Contexto aislado, sin LLM ni cambios en los archivos de animación. */
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),review=path.join(root,'.impeccable/review');
const url=process.env.STICK_TEST_URL||'http://127.0.0.1:8765/';
const expected={
 'room-scenes-play.js':'cc7a2a8109949acdb9f1ac43411c9c28bd96ab30f44f37595629f2a37ee8a7bd',
 'extra-scenes-a.js':'44ba54f31e18eb9505a19acb8de5238a38e0fe18aa150adf8322519ffd1ea3d1'
};
const report={date:new Date().toISOString(),ok:false,browser:'Chrome real',checks:[],errors:[],failures:[],layouts:[],hashes:{},artifacts:[],frames:64,fps:8,seconds:8,loopNote:'Cada secuencia se repite al terminar su duración propia durante los ocho segundos de comparación.'};
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
function checkHashes(phase){for(const [file,wanted]of Object.entries(expected)){const actual=hash(file);report.hashes[file]||={expected:wanted};report.hashes[file][phase]=actual;assert.equal(actual,wanted,`${file}: debe conservarse intacto`);}}
function savePng(name,uri){const file=path.join(review,name);fs.writeFileSync(file,Buffer.from(uri.split(',')[1],'base64'));report.artifacts.push({file:name,bytes:fs.statSync(file).size});}
function encodeGif(temp,name,frames){
 const dir=path.join(temp,name);fs.mkdirSync(dir);frames.forEach((uri,index)=>fs.writeFileSync(path.join(dir,String(index).padStart(3,'0')+'.png'),Buffer.from(uri.split(',')[1],'base64')));
 const output=path.join(review,name+'.gif');
 const result=spawnSync(process.env.FFMPEG_PATH||'/opt/homebrew/bin/ffmpeg',['-v','error','-framerate','8','-i',path.join(dir,'%03d.png'),'-filter_complex','split[a][b];[a]palettegen=max_colors=16[p];[b][p]paletteuse=dither=none','-loop','0','-y',output],{timeout:30000,encoding:'utf8'});
 if(result.status!==0)throw new Error(result.stderr||result.error?.message||'FFmpeg no produjo el GIF.');
 report.artifacts.push({file:name+'.gif',bytes:fs.statSync(output).size});
}
(async()=>{
 fs.mkdirSync(review,{recursive:true});let browser,temp;
 try{
  checkHashes('before');report.checks.push('batería y catálogo de archivo conservan sus SHA-256 antes de la revisión');
  browser=await chromium.launch({headless:true,channel:'chrome'});
  const context=await browser.newContext({viewport:{width:1440,height:1000},timezoneId:'Europe/Madrid'});
  await context.addInitScript(()=>localStorage.setItem('stick-daily-v1',JSON.stringify({version:1,enabled:true,settings:{useMind:false}})));
  const page=await context.newPage();page.on('pageerror',error=>report.errors.push(error.message));
  await page.goto(url);await page.waitForFunction(()=>!!window.StickApp&&!!window.StickRoomScenes?.byId.xylophone,{},{timeout:10000});
  report.duration=await page.evaluate(()=>({before:StickExtras.byId.xylophone.duration,after:StickRoomScenes.byId.xylophone.duration}));
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:width===390?844:1000});
   if(!await page.locator('#talk-panel').isVisible())await page.locator('#talk-toggle').click();
   await page.locator('#talk-input').fill('Toca el xilófono');await page.locator('#talk-send').click();
   let state=await page.evaluate(()=>({action:StickApp.pet.state.action,duration:StickApp.pet.state.actionDuration}));assert.equal(state.action,'xylophone');assert.equal(state.duration,report.duration.after);
   await page.locator('#talk-input').press('Escape');
   await page.locator('#day-details > summary').click();assert.equal(await page.locator('#room-choice option[value="xylophone"]').count(),1);
   await page.locator('#room-choice').selectOption('xylophone');assert.ok((await page.locator('#room-description').textContent()).length>10);
   await page.locator('#room-play').click();state=await page.evaluate(()=>({action:StickApp.pet.state.action,duration:StickApp.pet.state.actionDuration}));assert.equal(state.action,'xylophone');assert.equal(state.duration,report.duration.after);
   await page.locator('#day-details > summary').click();
   const layout=await page.locator('#single-canvas').evaluate(canvas=>{const box=canvas.getBoundingClientRect();return{width:innerWidth,height:innerHeight,native:[canvas.width,canvas.height],side:box.width,cx:box.x+box.width/2,cy:box.y+box.height/2,ratio:box.width/box.height,overflow:document.documentElement.scrollWidth>innerWidth,canvasCount:document.querySelectorAll('canvas').length};});
   assert.deepEqual(layout.native,[48,48]);assert.equal(layout.ratio,1);assert.equal(layout.overflow,false);assert.equal(layout.canvasCount,1);assert.ok(Math.abs(layout.cx-layout.width/2)<2&&Math.abs(layout.cy-layout.height/2)<10);report.layouts.push(layout);
   // Una fase de ejecución conocida, conservando el estado de actividad visible.
   await page.evaluate(()=>{StickApp.pet.state.actionTime=2.75;StickApp.render();});
   const name=`xylophone-${width===390?'mobile':'desktop'}.png`;await page.screenshot({path:path.join(review,name)});report.artifacts.push({file:name,bytes:fs.statSync(path.join(review,name)).size});
  }
  report.checks.push('Toca el xilófono y el selector ejecutan la escena nueva en 390 y 1440 px, sin desbordamiento');
  const media=await page.evaluate(()=>{
   const paper='#cbd7b8',ink='#303b32',outer='#f3f1e8';
   const before=document.createElement('canvas'),after=document.createElement('canvas');before.width=before.height=after.width=after.height=48;
   const old=before.getContext('2d'),fresh=after.getContext('2d');old.imageSmoothingEnabled=fresh.imageSmoothingEnabled=false;
   const bad=[],fill=fresh.fillRect.bind(fresh);
   fresh.fillRect=(x,y,w,h)=>{if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||x+w>48||y+h>48)bad.push([x,y,w,h]);fill(x,y,w,h);};
   const make=(width,height)=>{const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;return{canvas,ctx};};
   const single=make(312,334),pair=make(620,334),contact=make(912,648);
   const frames={before:[],after:[],comparison:[]},signatures=new Set();let nativeDifferences=0;
   const drawNew=time=>SingleRenderer.draw(fresh,{action:'xylophone',actionTime:time,actionDuration:StickRoomScenes.byId.xylophone.duration,room:{lightsOn:true,blindsClosed:false}});
   function frame(canvas,label){single.ctx.fillStyle=outer;single.ctx.fillRect(0,0,312,334);single.ctx.fillStyle=ink;single.ctx.font='16px Arial';single.ctx.fillText(label,12,25);single.ctx.drawImage(canvas,12,38,288,288);return single.canvas.toDataURL();}
   for(let n=0;n<64;n++){
    const time=n/8;old.fillStyle=paper;old.fillRect(0,0,48,48);StickExtras.draw(old,'xylophone',time%StickExtras.byId.xylophone.duration,8,17,ink);
    drawNew(time%StickRoomScenes.byId.xylophone.duration);signatures.add(after.toDataURL());if(before.toDataURL()!==after.toDataURL())nativeDifferences++;
    frames.before.push(frame(before,'Antes'));frames.after.push(frame(after,'Después'));
    pair.ctx.fillStyle=outer;pair.ctx.fillRect(0,0,620,334);pair.ctx.fillStyle=ink;pair.ctx.font='16px Arial';pair.ctx.fillText('Antes',12,25);pair.ctx.fillText('Después',320,25);pair.ctx.drawImage(before,12,38,288,288);pair.ctx.drawImage(after,320,38,288,288);frames.comparison.push(pair.canvas.toDataURL());
   }
   contact.ctx.fillStyle=outer;contact.ctx.fillRect(0,0,912,648);contact.ctx.fillStyle=ink;contact.ctx.font='14px Arial';
   const times=[2.125,2.25,2.375,2.625,2.75,2.875];
   times.forEach((time,index)=>{const x=8+index%3*304,y=8+Math.floor(index/3)*324;drawNew(time%StickRoomScenes.byId.xylophone.duration);contact.ctx.fillStyle=ink;contact.ctx.fillText(time.toFixed(3)+' s',x,y+17);contact.ctx.drawImage(after,x,y+28,288,288);});
   return{frames,contact:contact.canvas.toDataURL(),contactTimes:times,distinct:signatures.size,nativeDifferences,bad};
  });
  assert.deepEqual(media.bad,[]);assert.ok(media.distinct>8,'la secuencia nueva cambia de pose');report.distinctFrames=media.distinct;report.contactTimes=media.contactTimes;
  assert.ok(media.nativeDifferences>0,'antes y después representan dibujos distintos, sin contar sus etiquetas');report.nativeDifferences=media.nativeDifferences;
  report.checks.push('64 fases nuevas dibujadas con píxeles enteros dentro de 48×48 y movimiento visible');
  savePng('xylophone-contact.png',media.contact);
  await context.close();await browser.close();browser=null;
  temp=fs.mkdtempSync(path.join(os.tmpdir(),'stick-xylophone-review-'));
  encodeGif(temp,'xylophone-before',media.frames.before);encodeGif(temp,'xylophone-after',media.frames.after);encodeGif(temp,'xylophone-comparison',media.frames.comparison);
  checkHashes('after');assert.deepEqual(report.errors,[]);report.checks.push('sin errores JavaScript y con batería y archivo intactos después de generar los derivados');report.ok=true;
 }catch(error){report.failures.push(error.message);process.exitCode=1;}
 finally{
  if(browser)await browser.close();if(temp)fs.rmSync(temp,{recursive:true,force:true});
  fs.writeFileSync(path.join(review,'xylophone-review.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
