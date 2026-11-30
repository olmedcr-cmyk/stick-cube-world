/* La web y Android consumen exactamente los mismos bits y tiempos. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const glyph=require('../glyph/stick13.js');
const root=path.resolve(__dirname,'..');
const destination=path.join(root,'android/app/build/generated/glyph/java/com/stick/pet/glyph');
const resourceDestination=path.join(root,'android/app/build/generated/glyph/res');
function generate(output=destination,resourceOutput=output===destination?resourceDestination:path.join(output,'res')){
  for(const frames of Object.values(glyph.animations))for(const frame of frames){
    if(!/^[01]{169}$/.test(frame)||[...frame].some((bit,i)=>bit==='1'&&!glyph.mask[i]))throw new Error('Frame no válido');
  }
  const arrays=Object.entries(glyph.animations).map(([key,frames])=>`    private static final String[] ${key.toUpperCase()} = {\n${frames.map(f=>'        "'+f+'"').join(',\n')}\n    };`).join('\n');
  const java=`// Generado desde glyph/stick13.js. No editar a mano.\npackage com.stick.pet.glyph;\n\npublic final class GlyphFrames {\n    public static final int SIZE = 13;\n    public static final int FPS = ${glyph.fps};\n${arrays}\n    private GlyphFrames() {}\n    public static int[] render(String action, long elapsedMs) {\n        if (elapsedMs < 0) throw new IllegalArgumentException("Tiempo negativo");\n        String[] frames = switch (action) {\n            case "idle" -> IDLE; case "walk" -> WALK; case "sleep" -> SLEEP;\n            default -> throw new IllegalArgumentException("Acción desconocida");\n        };\n        String frame = frames[(int) ((elapsedMs / (1000 / FPS)) % frames.length)];\n        int[] result = new int[SIZE * SIZE];\n        for (int i = 0; i < result.length; i++) result[i] = frame.charAt(i) == '1' ? 180 : 0;\n        return result;\n    }\n}\n`;
  fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'GlyphFrames.java'),java);
  // El icono de selección de Nothing conserva la misma silueta que los frames.
  const bits=glyph.animations.idle[0];let vectorPath='';
  for(let y=0;y<glyph.size;y++)for(let x=0;x<glyph.size;x++)if(bits[y*glyph.size+x]==='1'){
    const start=x;while(x+1<glyph.size&&bits[y*glyph.size+x+1]==='1')x++;
    vectorPath+=`M${start},${y}h${x-start+1}v1h-${x-start+1}z`;
  }
  const drawable=path.join(resourceOutput,'drawable');fs.mkdirSync(drawable,{recursive:true});
  fs.writeFileSync(path.join(drawable,'glyph_preview.xml'),`<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="48dp" android:height="48dp" android:viewportWidth="13" android:viewportHeight="13">\n    <path android:fillColor="#FFFFFFFF" android:pathData="${vectorPath}"/>\n</vector>\n`);
  return {frames:Object.values(glyph.animations).reduce((n,f)=>n+f.length,0),size:glyph.size,output};
}
if(require.main===module)console.log(JSON.stringify(generate()));
module.exports={generate};
