/* Verificación en Chrome de las cien escenas, el mapa y el catálogo visibles.
   PLAYWRIGHT_MODULE puede apuntar al runtime de Codex; no es una dependencia del producto. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const url=pathToFileURL(path.join(root,'neighbors.html')).href;
const review=path.join(root,'.impeccable/review');
const viewports=[320,390,793,1280,1440];
const focused=process.argv.includes('--thumbnails-only');
const resultPath=path.join(review,'extras-browser-results.json');
const results=focused&&fs.existsSync(resultPath)?JSON.parse(fs.readFileSync(resultPath,'utf8')):{ok:false,browser:'Chrome real',viewports,checks:[],failures:[],errors:[],captures:[],contacts:[]};
if(focused)results.focal={date:'2026-10-27',scope:'Miniaturas nativas de viajes y recaptura de las seis vistas',previousChecks:results.checks.length};
fs.mkdirSync(review,{recursive:true});
const snapshot=page=>page.evaluate(()=>PetApp.pet.snapshot());
async function advance(page,seconds){return page.evaluate(seconds=>{
  const pet=PetApp.pet;PetApp.duo.setPaused(false);
  for(let remaining=seconds;remaining>1e-8;){const dt=Math.min(.1,remaining);pet.update(dt);remaining-=dt;}
  PetApp.duo.setPaused(true);PetApp.render();return pet.snapshot();
},seconds);}
async function manual(page,column=1,row=2){await page.evaluate(({column,row})=>{
  const pet=PetApp.pet;pet.reset();PetApp.duo.setAutonomous(false);PetApp.duo.setPaused(true);
  pet.state.world.column=column;pet.state.world.row=row;PetApp.render();
},{column,row});}
async function check(name,fn){try{await fn();if(!results.checks.includes(name))results.checks.push(name);}catch(error){results.failures.push({name,message:error.message,stack:error.stack});console.error(name+': '+error.message);}}
async function perform(page,id){return page.evaluate(id=>{const result=PetApp.perform(id);PetApp.duo.setPaused(true);return {result,state:PetApp.pet.snapshot()};},id);}
async function send(page,text){await page.locator('#message-input').fill(text);await page.locator('#message-input').press('Enter');return snapshot(page);}

(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1100}}),page=await context.newPage();
  page.on('pageerror',e=>results.errors.push(e.message));
  await page.goto(url);await page.waitForFunction(()=>!!window.PetApp&&!!window.StickExtras);await page.locator('#view-solo').click();await manual(page);
  const metadata=await page.evaluate(()=>StickExtras.entries.map(({id,label,category,command,duration,travel})=>({id,label,category,command,duration,travel})));
  if(!focused){
  await check('100 escenas, identificadores y órdenes únicos, diez familias de diez',()=>{
    assert.equal(metadata.length,100);assert.equal(new Set(metadata.map(e=>e.id)).size,100);
    assert.equal(new Set(metadata.map(e=>e.command)).size,100);
    const families=Object.values(metadata.reduce((counts,e)=>(counts[e.category]=(counts[e.category]||0)+1,counts),{}));
    assert.equal(families.length,10);assert.ok(families.every(count=>count===10));
    assert.ok(metadata.every(e=>e.duration>0&&e.duration<=30));
  });
  await check('202 fotogramas originales intactos y cinco archivos fuente conservados',async()=>{
    const sources=await page.evaluate(()=>{
      const names=CubeSprites.names.filter(name=>CubeSprites.sequences[name].kind!=='authored');
      const originals={...CubeSheetData.animations,...CubeGifData.animations};
      return {count:names.reduce((sum,name)=>sum+CubeSprites.animations[name].length,0),changed:names.filter(name=>JSON.stringify(CubeSprites.animations[name])!==JSON.stringify(originals[name].frames))};
    });assert.equal(sources.count,202);assert.deepEqual(sources.changed,[]);
    const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/reference/manifest.json')));
    for(const file of manifest){
      const bytes=fs.readFileSync(path.join(root,'assets/reference',file.file));
      assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),file.sha256,file.file);
      // Comparación opcional con los archivos aportados: CUBE_ORIGINALS=carpeta.
      const original=process.env.CUBE_ORIGINALS?path.join(process.env.CUBE_ORIGINALS,file.sourceName):null;
      if(original&&fs.existsSync(original))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(original)).digest('hex'),file.sha256,file.sourceName);
    }
    results.sourceFrames=sources.count;results.sourceFiles=manifest.length;
  });
  await check('las cien órdenes del catálogo ejecutan su escena correspondiente',async()=>{
    const bad=await page.evaluate(()=>{
      const pet=PetApp.pet,failures=[];
      for(const entry of StickExtras.entries){
        pet.reset();pet.setAutonomous(false);pet.state.world.column=1;pet.state.world.row=1;
        const result=pet.receive(entry.command);
        if(result.action!==entry.id||pet.state.action!==entry.id)failures.push({id:entry.id,command:entry.command,result,action:pet.state.action});
      }
      pet.setPaused(true);PetApp.render();return failures;
    });assert.deepEqual(bad,[]);
  });
  await check('render a ocho fps: cien secuencias distintas, animadas y con coordenadas finitas',async()=>{
    const sampled=await page.evaluate(()=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
      const real=canvas.getContext('2d',{willReadFrequently:true});real.imageSmoothingEnabled=false;
      const ctx=new Proxy(real,{get(target,key){const value=Reflect.get(target,key,target);if(typeof value!=='function')return value;return(...args)=>{if(args.some(arg=>typeof arg==='number'&&!Number.isFinite(arg)))throw Error('Argumento no finito en '+String(key));return value.apply(target,args);};},set(target,key,value){return Reflect.set(target,key,value,target);}});
      function hash(){let value=2166136261;for(const byte of real.getImageData(0,0,96,96).data)value=Math.imul(value^byte,16777619)>>>0;return value.toString(16);}
      const report=[];
      for(const entry of StickExtras.entries){const hashes=[];
        for(let n=0;n<=Math.ceil(entry.duration*8);n++){
          real.clearRect(0,0,96,96);StickExtras.draw(ctx,entry.id,Math.min(n/8,entry.duration),32,32);hashes.push(hash());
        }
        report.push({id:entry.id,frames:hashes.length,unique:new Set(hashes).size,signature:hashes.join(',')});
      }return report;
    });
    assert.deepEqual(sampled.filter(e=>e.unique<2).map(e=>e.id),[],'escenas sin movimiento');
    assert.equal(new Set(sampled.map(e=>e.signature)).size,100,'secuencias repetidas');
    results.sampledFrames=sampled.reduce((sum,e)=>sum+e.frames,0);
    results.animationFrames=sampled.map(({id,frames,unique})=>({id,frames,unique}));
  });
  await manual(page);
  await check('catálogo paginado, diez filtros, búsquedas, vacíos y botones funcionales',async()=>{
    assert.equal(await page.locator('#animation-category option').count(),11);
    assert.equal(await page.locator('[data-animation]').count(),12);
    assert.equal((await page.locator('#animation-page').textContent()).trim(),'1 / 9');
    await page.locator('#animation-next').click();assert.equal((await page.locator('#animation-page').textContent()).trim(),'2 / 9');
    await page.locator('#animation-category').selectOption('casa');assert.equal(await page.locator('[data-animation]').count(),10);
    await page.locator('#animation-search').fill('cristáles');assert.equal(await page.locator('[data-animation]').count(),1);
    await page.locator('[data-animation="clean_window"]').click();assert.equal((await snapshot(page)).action,'clean_window');
    assert.equal((await page.locator('#pet-action').textContent()).trim(),'Limpiar los cristales');
    await page.locator('#animation-category').selectOption('');await page.locator('#animation-search').fill('pelota');
    assert.ok(await page.locator('[data-animation="ball_bounce"]').count());
    await page.locator('[data-animation="ball_bounce"]').click();assert.equal((await snapshot(page)).action,'ball_bounce');
    assert.equal((await page.locator('#pet-action').textContent()).trim(),'Botar una pelota');
    await page.locator('#animation-search').fill('zz-no-existe-zz');assert.equal(await page.locator('[data-animation]').count(),0);
    assert.equal(await page.locator('#animation-empty').isVisible(),true);
    await page.locator('#animation-search').fill('');assert.equal(await page.locator('[data-animation]').count(),12);
  });
  await check('escalera 2→1→0 y límites superior e inferior',async()=>{
    await manual(page);let state=(await perform(page,'ladder_up')).state;assert.equal(state.world.row,2);assert.equal(state.journey.to.row,1);
    const duration=metadata.find(e=>e.id==='ladder_up').duration;
    state=await advance(page,duration/2);assert.equal(state.world.row,2);
    state=await advance(page,duration/2+.2);assert.equal(state.world.row,1);assert.equal(state.journey,null);
    await perform(page,'ladder_up');state=await advance(page,duration+.2);assert.equal(state.world.row,0);
    let blocked=await perform(page,'ladder_up');assert.match(blocked.result.reply,/borde del mundo/);assert.equal(blocked.state.journey,null);
    await manual(page,1,2);blocked=await perform(page,'ladder_down');assert.match(blocked.result.reply,/borde del mundo/);assert.equal(blocked.state.world.row,2);
  });
  await check('puertas laterales, bordes y cancelación sin traslado residual',async()=>{
    await manual(page,1,1);const duration=metadata.find(e=>e.id==='door_right').duration;
    await perform(page,'door_right');let state=await advance(page,duration+.2);assert.equal(state.world.column,2);
    assert.match((await perform(page,'door_right')).result.reply,/borde del mundo/);
    await perform(page,'door_left');state=await advance(page,duration+.2);assert.equal(state.world.column,1);
    await perform(page,'door_left');state=await advance(page,duration+.2);assert.equal(state.world.column,0);
    assert.match((await perform(page,'door_left')).result.reply,/borde del mundo/);
    await manual(page,1,2);await perform(page,'ladder_up');await advance(page,2);
    await perform(page,'clean_window');state=await advance(page,9);assert.equal(state.world.row,2);assert.equal(state.journey,null);
  });
  await check('Sorpréndeme respeta todos los bordes del mapa',async()=>{
    const failures=await page.evaluate(()=>{const failures=[],pet=PetApp.pet;
      for(const [column,row]of[[0,0],[2,0],[0,2],[2,2]])for(let n=0;n<20;n++){
        pet.reset();pet.setAutonomous(false);pet.state.world.column=column;pet.state.world.row=row;
        document.getElementById('surprise-animation').click();const journey=pet.state.journey;
        if(!StickExtras.byId[pet.state.action]||(journey&&(journey.to.column<0||journey.to.column>2||journey.to.row<0||journey.to.row>2)))failures.push(pet.snapshot());
      }pet.setPaused(true);return failures;});assert.deepEqual(failures,[]);
  });
  await check('la posición alcanzada permanece al recargar',async()=>{
    await manual(page);await perform(page,'ladder_up');await advance(page,7);await perform(page,'door_left');await advance(page,6);
    const before=await snapshot(page);assert.equal(before.world.column,0);assert.equal(before.world.row,1);
    await page.evaluate(()=>PetApp.saveState());await page.reload();await page.waitForFunction(()=>!!window.PetApp);
    assert.deepEqual((await snapshot(page)).world,before.world);
  });
  await check('dormir y despertar conservan el comportamiento anterior',async()=>{
    await manual(page);assert.equal((await send(page,'duérmete')).action,'ready_sleep');
    assert.equal((await advance(page,15)).action,'sleep');assert.equal((await perform(page,'ball_bounce')).state.action,'sleep');
    assert.equal((await send(page,'despierta')).action,'wake_up');assert.equal((await advance(page,15)).action,'idle');
  });
  await check('la persiana cubre las 96×96 celdas de píxeles',async()=>{
    await manual(page);await send(page,'cierra la persiana');const closed=await advance(page,15);assert.equal(closed.room.blindsClosed,true);
    const pixels=await page.evaluate(()=>{const c=document.getElementById('pet-canvas'),data=c.getContext('2d').getImageData(0,0,96,96).data;const bad=[];
      for(let y=0;y<96;y++){const expected=y%3===0||y===95?[48,59,50,255]:[203,215,184,255];for(let x=0;x<96;x++){const offset=(y*96+x)*4;if(expected.some((value,i)=>data[offset+i]!==value)){bad.push([x,y]);break;}}}return bad;});assert.deepEqual(pixels,[]);
    assert.equal((await send(page,'abre la persiana')).room.blindsClosed,false);
  });
  await check('lienzo cuadrado sin desbordamiento en cinco anchuras',async()=>{
    for(const width of viewports){await page.setViewportSize({width,height:900});const layout=await page.evaluate(()=>{const c=document.getElementById('pet-canvas'),b=c.getBoundingClientRect();return {native:[c.width,c.height],ratio:b.width/b.height,overflow:document.documentElement.scrollWidth>innerWidth,smoothing:c.getContext('2d').imageSmoothingEnabled};});assert.deepEqual(layout.native,[96,96]);assert.ok(Math.abs(layout.ratio-1)<.01,width+' px');assert.equal(layout.overflow,false,width+' px');assert.equal(layout.smoothing,false);}
  });
  await check('movimiento reducido inicia en pausa',async()=>{
    const reducedContext=await browser.newContext({reducedMotion:'reduce'});try{const reduced=await reducedContext.newPage();reduced.on('pageerror',e=>results.errors.push(e.message));await reduced.goto(url);await reduced.waitForFunction(()=>!!window.PetApp);assert.equal((await snapshot(reduced)).paused,true);}finally{await reducedContext.close();}
  });
  }
  await check('diez miniaturas de viaje con dos colores exactos y puertas visibles separadas del personaje',async()=>{
    await page.locator('#animation-category').selectOption('viajes');
    await page.locator('#animation-search').fill('');
    const thumbnails=await page.evaluate(()=>[...document.querySelectorAll('[data-animation]')].map(button=>{
      const canvas=button.querySelector('canvas'),ctx=canvas.getContext('2d'),data=ctx.getImageData(0,0,canvas.width,canvas.height).data,colors=new Set();
      for(let offset=0;offset<data.length;offset+=4)colors.add([...data.slice(offset,offset+4)].join(','));
      const ink=(x,y)=>{const offset=(y*canvas.width+x)*4;return data[offset]===48&&data[offset+1]===59&&data[offset+2]===50;};
      const visited=new Set(),components=[];
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){const start=y*canvas.width+x;if(visited.has(start)||!ink(x,y))continue;const queue=[[x,y]],points=[];visited.add(start);
        while(queue.length){const [px,py]=queue.pop();points.push([px,py]);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=px+dx,ny=py+dy,key=ny*canvas.width+nx;if(nx>=0&&nx<canvas.width&&ny>=0&&ny<canvas.height&&!visited.has(key)&&ink(nx,ny)){visited.add(key);queue.push([nx,ny]);}}}
        if(points.length>=15)components.push({pixels:points.length,minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0]))});
      }
      return {id:button.dataset.animation,width:canvas.width,height:canvas.height,colors:[...colors].sort(),components,png:canvas.toDataURL()};
    }));
    assert.equal(thumbnails.length,10);
    for(const thumbnail of thumbnails){assert.equal(thumbnail.width,96,thumbnail.id);assert.equal(thumbnail.height,72,thumbnail.id);assert.deepEqual(thumbnail.colors,['228,232,217,255','48,59,50,255'],thumbnail.id+' sin antialias');}
    const right=thumbnails.find(t=>t.id==='door_right'),left=thumbnails.find(t=>t.id==='door_left');
    assert.notEqual(right.png,left.png,'las puertas izquierda y derecha tienen imágenes distintas');
    for(const door of [right,left]){assert.equal(door.components.length,2,door.id+' tiene marco y personaje separados');const sorted=door.components.sort((a,b)=>a.minX-b.minX);assert.ok(sorted[0].maxX<sorted[1].minX,door.id+' conserva una separación horizontal visible');}
    if(focused)results.focal.thumbnails=thumbnails.map(({png,...thumbnail})=>thumbnail);
    await page.locator('#animation-category').selectOption('');
  });
  // Una única tanda de capturas: vista y catálogo. Contextos nuevos evitan teselas al cambiar de ancho.
  for(const [name,width,height]of[['desktop',1440,1100],['mobile',390,844],['user',793,887]]){
    const captureContext=await browser.newContext({viewport:{width,height}});try{
      const p=await captureContext.newPage();p.on('pageerror',e=>results.errors.push(e.message));await p.goto(url);await p.waitForFunction(()=>!!window.PetApp);await p.locator('#view-solo').click();
      await p.evaluate(()=>{const pet=PetApp.pet;pet.setAutonomous(false);PetApp.perform('clean_window');pet.state.actionTime=2.1;PetApp.render();});
      await p.screenshot({path:path.join(review,`extras-${name}.png`)});if(!results.captures.includes(`extras-${name}.png`))results.captures.push(`extras-${name}.png`);
      await p.screenshot({path:path.join(review,`extras-${name}-full.png`),fullPage:true});if(!results.captures.includes(`extras-${name}-full.png`))results.captures.push(`extras-${name}-full.png`);
    }finally{await captureContext.close();}
  }
  // Contactos de las cien escenas: render del mismo código que usa el producto.
  if(!focused){
  const contacts=await page.evaluate(()=>Object.entries(StickExtras.categories).map(([category,title])=>{
    const entries=StickExtras.entries.filter(e=>e.category===category),travel=category==='viajes',size=travel?96:32,scale=travel?2:3;
    const frameWidth=size*scale,rowHeight=frameWidth+24,labelWidth=200,gap=16;
    const sheet=document.createElement('canvas');sheet.width=labelWidth+4*(frameWidth+gap)+16;sheet.height=64+entries.length*rowHeight;
    const ctx=sheet.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.fillStyle='#f3f1e8';ctx.fillRect(0,0,sheet.width,sheet.height);
    ctx.fillStyle='#303b32';ctx.font='bold 22px Arial';ctx.fillText(title+' · 10 escenas',16,32);
    for(let row=0;row<entries.length;row++){
      const entry=entries[row],y=64+row*rowHeight;ctx.fillStyle='#303b32';ctx.font='14px Arial';
      let line='',lineNo=0;for(const word of `${entry.number}. ${entry.label}`.split(' ')){const next=line?line+' '+word:word;if(ctx.measureText(next).width>labelWidth-24){ctx.fillText(line,16,y+20+lineNo++*20);line=word;}else line=next;}ctx.fillText(line,16,y+20+lineNo*20);
      ctx.font='12px Arial';ctx.fillStyle='#656c5e';ctx.fillText(entry.duration+' s · '+entry.id,16,y+30+(lineNo+1)*20,180);
      for(const [index,ratio]of[0,.24,.51,.85].entries()){
        const frame=document.createElement('canvas');frame.width=frame.height=size;const f=frame.getContext('2d');f.imageSmoothingEnabled=false;f.fillStyle='#cbd7b8';f.fillRect(0,0,size,size);
        if(travel){f.fillStyle='#9bad88';for(let edge=31;edge<96;edge+=32){f.fillRect(0,edge,96,1);f.fillRect(edge,0,1,96);}}
        StickExtras.draw(f,entry.id,entry.duration*ratio,travel?32:0,travel?32:0);
        const x=labelWidth+index*(frameWidth+gap);ctx.drawImage(frame,x,y,frameWidth,frameWidth);ctx.font='12px Arial';ctx.fillStyle='#656c5e';ctx.fillText((entry.duration*ratio).toFixed(2)+' s',x,y+frameWidth+16);
      }
    }return {category,data:sheet.toDataURL('image/png').split(',')[1]};
  }));
  for(const {category,data}of contacts){const name=`extras-contact-${category}.png`;fs.writeFileSync(path.join(review,name),Buffer.from(data,'base64'));results.contacts.push(name);}
  }
  await check('ningún error de JavaScript en Chrome',()=>assert.deepEqual(results.errors,[]));
  await context.close();
 }catch(error){results.failures.push({name:'inicialización o generación de artefactos',message:error.message,stack:error.stack});}
 finally{await browser.close();results.ok=results.failures.length===0;if(focused)results.focal.ok=results.ok;fs.writeFileSync(path.join(review,'extras-browser-results.json'),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify({...results,animationFrames:undefined},null,2));}
 if(!results.ok)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
