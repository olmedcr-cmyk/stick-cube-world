/* Vista previa derivada de seis escenas reales, sin modificar fuentes ni estado del usuario. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.impeccable/review/room-preview.gif');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});let frames,button;
 try{
  const context=await browser.newContext({viewport:{width:390,height:844}});
  await context.addInitScript(()=>localStorage.setItem('stick-daily-v1',JSON.stringify({version:1,enabled:true,settings:{useMind:false}})));
  const page=await context.newPage();await page.goto(process.env.STICK_TEST_URL||'http://127.0.0.1:8765/');await page.waitForFunction(()=>!!window.StickRoomScenes&&!!window.StickApp);
  await page.locator('#day-details > summary').click();await page.locator('#room-play').hover();
  button=await page.locator('#room-play').evaluate(el=>({color:getComputedStyle(el).color,background:getComputedStyle(el).backgroundColor}));
  if(button.color!=='rgb(48, 59, 50)')throw new Error('El texto de Vamos no usa tinta al pasar el puntero: '+JSON.stringify(button));
  frames=await page.evaluate(()=>{
    const ids=['jump_rope','ball_bounce','boxing','dj_set','drum_kit','room_ball_pair'];
    const canvas=document.createElement('canvas');canvas.width=312;canvas.height=334;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    const room=document.createElement('canvas');room.width=room.height=48;const pixel=room.getContext('2d'),result=[];
    for(const id of ids){const entry=StickRoomScenes.byId[id];for(let n=0;n<16;n++){
      const time=entry.duration*.25+n/8;
      ctx.fillStyle='#f3f1e8';ctx.fillRect(0,0,312,334);ctx.fillStyle='#303b32';ctx.font='16px Arial';ctx.fillText(entry.label,12,25);
      SingleRenderer.draw(pixel,{action:id,actionTime:time,actionDuration:entry.duration,room:{lightsOn:true,blindsClosed:false}});ctx.drawImage(room,12,38,288,288);result.push(canvas.toDataURL());
    }}return result;
  });
  await context.close();
 }finally{await browser.close();}
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'stick-room-preview-'));
 try{
  frames.forEach((frame,index)=>fs.writeFileSync(path.join(temp,String(index).padStart(3,'0')+'.png'),Buffer.from(frame.split(',')[1],'base64')));
  const result=spawnSync(process.env.FFMPEG_PATH||'/opt/homebrew/bin/ffmpeg',['-v','error','-framerate','8','-i',path.join(temp,'%03d.png'),'-filter_complex','split[a][b];[a]palettegen=max_colors=16[p];[b][p]paletteuse=dither=none','-loop','0','-y',out],{timeout:30000,encoding:'utf8'});
  if(result.status!==0)throw new Error(result.stderr||result.error?.message||'No se pudo producir la vista previa.');
  console.log(JSON.stringify({output:out,frames:frames.length,seconds:frames.length/8,bytes:fs.statSync(out).size,buttonHover:button}));
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
