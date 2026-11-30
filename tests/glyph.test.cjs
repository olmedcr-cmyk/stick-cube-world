'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const glyph=require('../glyph/stick13.js'),{generate}=require('../tools/export_glyph.cjs');
const root=path.resolve(__dirname,'..');
test('máscara circular simétrica de exactamente 137 luces',()=>{
  assert.equal(glyph.mask.length,169);assert.equal(glyph.mask.filter(Boolean).length,137);
  for(let y=0;y<13;y++)for(let x=0;x<13;x++){assert.equal(glyph.mask[y*13+x],glyph.mask[y*13+12-x]);assert.equal(glyph.mask[y*13+x],glyph.mask[(12-y)*13+x]);}
});
test('32 fotogramas completos, binarios, no vacíos y dentro del área física',()=>{
  assert.equal(Object.values(glyph.animations).flat().length,32);
  for(const [name,frames] of Object.entries(glyph.animations)){
    assert.ok(new Set(frames).size>=2,name);
    for(const frame of frames){assert.match(frame,/^[01]{169}$/);assert.ok(frame.includes('1'));for(let i=0;i<169;i++)if(frame[i]==='1')assert.equal(glyph.mask[i],true);}
  }
});
test('pisada: apoyo fijo, dos piernas separadas, elevación y giro sin salto',()=>{
  const frames=glyph.animations.walk;
  for(let n=0;n<4;n++)assert.equal(frames[n][11*13+3],'1');
  for(let n=3;n<8;n++)assert.equal(frames[n][11*13+9],'1');
  // Durante el vuelo solo queda el pie de apoyo en el suelo.
  for(const n of [1,2])assert.equal(frames[n].slice(11*13,12*13),'0011000000000');
  for(const n of [4,5,6])assert.equal(frames[n].slice(11*13,12*13),'0000000001100');
  // La punta llega dos filas por encima del suelo en cada zancada.
  assert.equal(frames[2][9*13+9],'1');assert.equal(frames[5][9*13+3],'1');
  for(const frame of frames){
    const remaining=new Set();
    for(let y=8;y<=11;y++)for(let x=0;x<13;x++)if(frame[y*13+x]==='1')remaining.add(y*13+x);
    let legs=0;
    while(remaining.size){
      legs++;const stack=[remaining.values().next().value];remaining.delete(stack[0]);
      while(stack.length){const index=stack.pop(),x=index%13,y=Math.floor(index/13);
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
          if(x+dx<0||x+dx>=13)continue;
          const adjacent=(y+dy)*13+x+dx;
          if(remaining.delete(adjacent))stack.push(adjacent);
        }
      }
    }
    assert.equal(legs,2,'Las dos piernas deben seguir distinguiéndose por debajo de la cadera');
  }
  assert.equal(frames[7],frames[8]);assert.equal(frames[15],frames[0]);
});
test('tiempos, bucles y entradas inválidas',()=>{
  assert.equal(glyph.at('walk',124),glyph.animations.walk[0]);assert.equal(glyph.at('walk',125),glyph.animations.walk[1]);assert.equal(glyph.at('walk',2000),glyph.animations.walk[0]);
  for(const action of ['unknown','constructor','__proto__'])assert.throws(()=>glyph.at(action,0));
  for(const time of [-1,NaN,Infinity])assert.throws(()=>glyph.at('idle',time));
});
test('rutina local en los límites de día y noche',()=>{
  assert.equal(glyph.chooseAction(21,59),'idle');assert.equal(glyph.chooseAction(22,0),'sleep');assert.equal(glyph.chooseAction(6,59),'sleep');assert.equal(glyph.chooseAction(7,0),'walk');assert.throws(()=>glyph.chooseAction(24,0));
});
test('Java real reproduce todos los bits y verifica ráfagas, duplicados y reconexión',()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'stick-glyph-test-'));
  try{
    generate(temp);
    const javaHome=process.env.JAVA_HOME||'/opt/homebrew/opt/openjdk@21';
    const compile=spawnSync(path.join(javaHome,'bin/javac'),['-d',temp,path.join(temp,'GlyphFrames.java'),path.join(root,'android/app/src/main/java/com/stick/pet/glyph/GlyphPlayback.java'),path.join(root,'android/tests/GlyphPlaybackTest.java')],{encoding:'utf8',timeout:20000});
    assert.equal(compile.status,0,compile.stderr||compile.error?.message);
    const run=spawnSync(path.join(javaHome,'bin/java'),['-cp',temp,'GlyphPlaybackTest'],{encoding:'utf8',timeout:10000});assert.equal(run.status,0,run.stderr);
    const expected=Object.entries(glyph.animations).flatMap(([name,frames])=>frames.map((frame,i)=>`${name}:${i}:${frame}`));assert.deepEqual(run.stdout.trim().split('\n'),expected);
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
