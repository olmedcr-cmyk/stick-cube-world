/* Caminar con apoyo: prueba focal del producto en Chrome real.
   PLAYWRIGHT_MODULE señala el paquete local; no añade dependencias al producto. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const review=path.join(root,'.impeccable/review');
const framesDir=path.join(review,'walk-frames');
const url=pathToFileURL(path.join(root,'neighbors.html')).href;
const results={ok:false,browser:'Chrome real',checks:[],failures:[],errors:[],captures:[],artifacts:[]};
fs.mkdirSync(framesDir,{recursive:true});
async function check(name,fn){try{await fn();results.checks.push(name);}catch(error){results.failures.push({name,message:error.message,stack:error.stack});console.error(name+': '+error.message);}}
async function ready(page){await page.goto(url);await page.waitForFunction(()=>!!window.PetApp?.duo);}
async function reset(page){await page.evaluate(()=>{PetApp.duo.reset();PetApp.duo.setAutonomous(false);PetApp.duo.setPaused(true);PetApp.setView('together');PetApp.selectPet(0);PetApp.render();});}
function writePNG(name,data){fs.writeFileSync(path.join(review,name),Buffer.from(data.split(',')[1],'base64'));return name;}

(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{
  const context=await browser.newContext({viewport:{width:1280,height:1000}}),page=await context.newPage();
  page.on('pageerror',error=>results.errors.push(error.message));await ready(page);
  let visiting=[];
  await check('visitas en ambas direcciones: pasos visibles, apoyo fijo y vuelta a casa',async()=>{
    await reset(page);
    visiting=await page.evaluate(()=>{
      const canvas=document.getElementById('duo-canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
      const all=[];
      for(const initiator of [0,1]){
        const duo=PetApp.duo;duo.reset();duo.setAutonomous(false);duo.interact('visit',initiator);duo.setPaused(false);
        const traces=[];let lastPhase='';
        for(let n=0;n<400&&duo.state.interaction;n++){
          const interaction=duo.state.interaction;
          const drawn=DuoRenderer.draw(ctx,duo.state,PetApp.pets);
          const pixels=ctx.getImageData(0,0,128,64).data;
          for(const actor of drawn.actors)if(actor.gait?.feet)for(const foot of actor.gait.feet){
            const px=Math.round(foot.x),py=Math.round(foot.y);let ink=false;
            for(let y=Math.max(0,py-1);y<=Math.min(63,py+1);y++)for(let x=Math.max(0,px-1);x<=Math.min(127,px+1);x++){
              const p=(y*128+x)*4;if(pixels[p]===48&&pixels[p+1]===59&&pixels[p+2]===50)ink=true;
            }foot.visible=ink;
          }
          traces.push({phase:interaction.phase,time:interaction.time,actors:drawn.actors});
          if(interaction.phase==='play'){
            // Un solo fotograma de juego; el objeto de la prueba es el desplazamiento.
            let remaining=interaction.playDuration;while(remaining>1e-8){const dt=Math.min(.1,remaining);duo.update(dt,{allowSocial:false});remaining-=dt;}
          }else duo.update(1/24,{allowSocial:false});
          lastPhase=interaction.phase;
        }
        duo.setPaused(true);PetApp.render();all.push({initiator,traces,final:duo.snapshot()});
      }return all;
    });
    for(const visit of visiting){
      const moving=visit.traces.filter(f=>f.phase!=='play');
      assert.ok(moving.some(f=>f.phase==='approach')&&moving.some(f=>f.phase==='return'));
      const byActor=[0,1].map(index=>moving.map(f=>({phase:f.phase,...f.actors[index]})));
      for(const [index,trace]of byActor.entries()){
        const walking=trace.filter(a=>a.walking);
        assert.ok(walking.length>5,`visita ${visit.initiator}, actor ${index}: desplazamiento suficiente`);
        assert.ok(walking.every(a=>a.gait?.feet?.length===2),'dos pies diagnosticados');
        assert.ok(walking.some(a=>a.gait.feet.some(foot=>!foot.planted)),'pie de recuperación en el aire');
        assert.ok(walking.every(a=>a.gait.feet.some(foot=>foot.planted)),'siempre hay apoyo');
        assert.ok(new Set(walking.map(a=>a.top)).size>1,'el cuerpo acompaña el paso');
        for(const actor of walking)for(const foot of actor.gait.feet)assert.equal(foot.visible,true,'el apoyo corresponde a píxeles dibujados');
        let fixedPairs=0;
        for(let n=1;n<trace.length;n++){
          const a=trace[n-1],b=trace[n];if(!a.walking||!b.walking||a.phase!==b.phase)continue;
          for(let foot=0;foot<2;foot++){
            const before=a.gait.feet[foot],after=b.gait.feet[foot];
            if(before.planted&&after.planted&&before.cycle===after.cycle){
              assert.ok(Math.abs(before.x-after.x)<=1,`pie arrastra: ${JSON.stringify({initiator:visit.initiator,index,phase:b.phase,before,after})}`);
              assert.equal(before.y,after.y,'altura de apoyo estable');fixedPairs++;
            }
          }
        }
        assert.ok(fixedPairs>8,'apoyo comprobado en varios fotogramas de avance');
        const approach=walking.find(a=>a.phase==='approach'),returning=walking.find(a=>a.phase==='return');
        assert.equal(approach.facing,-returning.facing,'mira hacia la marcha al regresar');
      }
      const play=visit.traces.find(f=>f.phase==='play');
      assert.ok(play.actors.every(a=>!a.walking),'al llegar dejan de mover las piernas');
      assert.equal(visit.final.interaction,null);assert.deepEqual(visit.final.actors.map(a=>a.x),[24,104]);
      assert.deepEqual(visit.final.actors.map(a=>a.id),['stick','pip']);
    }
    results.visits=visiting.map(({initiator,traces,final})=>({initiator,sampledFrames:traces.length,walkingFrames:traces.filter(t=>t.phase!=='play').length,returned:final.actors.map(a=>({id:a.id,x:a.x,room:a.room}))}));
  });
  await check('pausa conserva exactamente pose, posición y píxeles a mitad de paso',async()=>{
    await reset(page);await page.evaluate(()=>{PetApp.duo.interact('visit',0);PetApp.duo.setPaused(false);for(let i=0;i<11;i++)PetApp.duo.update(.1,{allowSocial:false});PetApp.duo.setPaused(true);PetApp.render();});
    const before=await page.evaluate(()=>({state:PetApp.duo.snapshot(),image:document.getElementById('duo-canvas').toDataURL()}));
    await page.waitForTimeout(200);const after=await page.evaluate(()=>({state:PetApp.duo.snapshot(),image:document.getElementById('duo-canvas').toDataURL()}));assert.deepEqual(after,before);
  });
  await check('paseo individual y puertas laterales siguen animados y llegan a destino',async()=>{
    await reset(page);
    results.individual=await page.evaluate(()=>{
      const rows=[],pet=PetApp.pets[0];PetApp.selectPet(0);PetApp.setView('solo');
      for(const action of ['motion','door_right','door_left']){
        pet.reset();pet.setAutonomous(false);pet.state.world.column=1;pet.state.world.row=1;
        if(action==='motion')PetApp.sendMessage('camina','stick');else PetApp.perform(action);
        PetApp.duo.setPaused(false);const hashes=[],duration=pet.state.actionDuration;
        for(let n=0;n<8;n++){
          pet.update(.14);PetApp.render();hashes.push(document.getElementById('pet-canvas').toDataURL());
        }
        let remaining=duration+1;while(remaining>1e-8){const dt=Math.min(.1,remaining);pet.update(dt);remaining-=dt;}
        PetApp.duo.setPaused(true);PetApp.render();rows.push({action,duration,frames:new Set(hashes).size,world:{...pet.state.world},finalAction:pet.state.action});
      }return rows;
    });
    for(const row of results.individual){assert.ok(row.duration>0,row.action+' reconocida');assert.ok(row.frames>=4,row.action+' animada');assert.equal(row.finalAction,'idle');}
    assert.equal(results.individual.find(r=>r.action==='door_right').world.column,2);assert.equal(results.individual.find(r=>r.action==='door_left').world.column,0);
  });
  await check('lienzo 2:1 nítido en escritorio y móvil, sin desbordamiento',async()=>{
    for(const [name,width,height]of[['desktop',1280,1000],['mobile',390,844]]){
      const c=await browser.newContext({viewport:{width,height}}),p=await c.newPage();try{
        p.on('pageerror',error=>results.errors.push(error.message));await ready(p);await reset(p);
        await p.evaluate(()=>{PetApp.duo.interact('visit',0);PetApp.duo.setPaused(false);for(let n=0;n<13;n++)PetApp.duo.update(.1,{allowSocial:false});PetApp.duo.setPaused(true);PetApp.render();});
        const layout=await p.evaluate(()=>{const canvas=document.getElementById('duo-canvas'),box=canvas.getBoundingClientRect();return {ratio:box.width/box.height,overflow:document.documentElement.scrollWidth>innerWidth,smoothing:canvas.getContext('2d').imageSmoothingEnabled};});
        assert.equal(layout.ratio,2);assert.equal(layout.overflow,false);assert.equal(layout.smoothing,false);
        const file=`walk-${name}.png`;await p.screenshot({path:path.join(review,file)});results.captures.push(file);
      }finally{await c.close();}
    }
  });
  await check('se generan película y ocho fases del paso desde el lienzo del producto',async()=>{
    await reset(page);
    const media=await page.evaluate(()=>{
      const canvas=document.getElementById('duo-canvas'),duo=PetApp.duo;
      const enlarged=document.createElement('canvas');enlarged.width=512;enlarged.height=256;const e=enlarged.getContext('2d');e.imageSmoothingEnabled=false;
      const film=[],stride=[];
      function png(){PetApp.render();e.clearRect(0,0,512,256);e.drawImage(canvas,0,0,512,256);return enlarged.toDataURL('image/png');}
      duo.reset();duo.setAutonomous(false);duo.interact('visit',0);duo.setPaused(false);
      for(let n=0;n<=72;n++){film.push(png());if(n<72)duo.update(1/24,{allowSocial:false});}
      for(let n=0;n<10;n++){film.push(png());duo.update(1/24,{allowSocial:false});}
      while(duo.state.interaction?.phase==='play')duo.update(Math.min(.1,duo.state.interaction.duration-duo.state.interaction.time+.00001),{allowSocial:false});
      for(let n=0;n<73;n++){film.push(png());duo.update(1/24,{allowSocial:false});}
      duo.reset();duo.setAutonomous(false);duo.interact('visit',0);duo.setPaused(false);
      for(let n=0;n<8;n++){
        if(n>0){let remaining=1.5/22;while(remaining>1e-8){const dt=Math.min(.04,remaining);duo.update(dt,{allowSocial:false});remaining-=dt;}}
        stride.push({png:png(),x:duo.state.actors[0].x,time:duo.state.interaction.time});
      }
      const sheet=document.createElement('canvas');sheet.width=1040;sheet.height=4*286+24;const s=sheet.getContext('2d');s.imageSmoothingEnabled=false;s.fillStyle='#f3f1e8';s.fillRect(0,0,sheet.width,sheet.height);
      // El filmstrip también usa los mismos píxeles del canvas nativo, escalados a entero.
      for(let n=0;n<8;n++){
        duo.reset();duo.setAutonomous(false);duo.interact('visit',0);duo.setPaused(false);
        let remaining=n*1.5/22;while(remaining>1e-8){const dt=Math.min(.04,remaining);duo.update(dt,{allowSocial:false});remaining-=dt;}PetApp.render();
        const x=8+(n%2)*520,y=8+Math.floor(n/2)*286;s.drawImage(canvas,x,y,512,256);s.fillStyle='#303b32';s.font='15px sans-serif';s.fillText(`Paso ${n+1} · ${duo.state.interaction.time.toFixed(2)} s`,x,y+277);
      }
      duo.setPaused(true);return {film,stride:stride.map(({png,...data})=>data),sheet:sheet.toDataURL('image/png')};
    });
    for(const [index,data]of media.film.entries())fs.writeFileSync(path.join(framesDir,String(index).padStart(3,'0')+'.png'),Buffer.from(data.split(',')[1],'base64'));
    results.artifacts.push(writePNG('walk-contact.png',media.sheet));results.strideSamples=media.stride;
    const python=process.env.CUBE_PYTHON||'python3';
    const encode=spawnSync(python,['-c',"from PIL import Image\nfrom pathlib import Path\nimport sys\nfiles=sorted(Path(sys.argv[1]).glob('*.png'))\nframes=[Image.open(p).convert('RGB') for p in files]\nframes[0].save(sys.argv[2],save_all=True,append_images=frames[1:],duration=[40 if n%3 else 50 for n in range(len(frames))],loop=0,optimize=False,disposal=2)\nprint(len(frames))",framesDir,path.join(review,'walk-visit.gif')],{encoding:'utf8',timeout:30000});
    assert.equal(encode.status,0,encode.stderr);assert.equal(Number(encode.stdout.trim()),media.film.length);results.artifacts.push('walk-visit.gif');results.filmFrames=media.film.length;
  });
  await check('Chrome no registra errores de JavaScript',()=>assert.deepEqual(results.errors,[]));await context.close();
 }catch(error){results.failures.push({name:'inicialización',message:error.message,stack:error.stack});}
 finally{await browser.close();results.ok=results.failures.length===0;fs.writeFileSync(path.join(review,'walk-browser-results.json'),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));}
 if(!results.ok)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
