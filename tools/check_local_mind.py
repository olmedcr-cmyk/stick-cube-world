#!/usr/bin/env python3
"""Comprueba el proveedor real de Ollama, sin instalar paquetes ni llamar a la nube.

Ejecutar: python3 prototypes/cube-world/tools/check_local_mind.py
Necesita Node y Ollama en ejecución con un modelo pequeño ya descargado.
No cambia la configuración, modelos o estado de la mascota. Usa datos sintéticos.
"""
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = r"""
const {performance}=require('node:perf_hooks');
const path=require('node:path');
const mind=require(path.join(process.argv[1],'local-mind.js'));
(async()=>{
  const started=new Date().toISOString();
  const probe=await mind.probe();
  if(!probe.available)throw new Error('No hay un modelo local pequeño disponible: '+probe.reason);
  const provider=mind.createProvider({model:probe.model});
  const samples=[];
  for(const [hour,period,energy]of[[9,'morning',85],[15,'day',80],[23,'night',30]]){
    const allowedActions=period==='night'?[{id:'sleep',label:'Dormir'},{id:'sit',label:'Descansar sentado'}]:[{id:'stretch',label:'Estirarse'},{id:'motion',label:'Pasear'},{id:'juggle',label:'Hacer malabares'},{id:'read_book',label:'Leer un libro'}];
    const start=performance.now();
    const decision=await provider.decide({hour,minute:10,period,needs:{energy,mood:75,social:65,curiosity:80},recentActions:['motion'],currentAction:'idle',allowedActions});
    if(!allowedActions.some(action=>action.id===decision.action))throw new Error('Acción fuera del catálogo');
    samples.push({hour,period,latencyMs:Math.round(performance.now()-start),decision});
  }
  const cors=await fetch(mind.endpoint+'/api/tags',{headers:{Origin:'http://127.0.0.1:8765'}});
  const allowedOrigin=cors.headers.get('access-control-allow-origin');
  if(allowedOrigin!=='http://127.0.0.1:8765')throw new Error('El servidor local no permite el origen del prototipo');
  console.log(JSON.stringify({ok:true,checkedAt:started,provider:'Ollama local real',model:probe.model,endpoint:mind.endpoint,corsAllowedOrigin:allowedOrigin,samples,limitations:'Comprueba la API y su cabecera CORS; no sustituye la integración en un navegador.'},null,2));
})().catch(error=>{console.error(error.code||error.message);process.exitCode=1;});
"""


def main():
    completed = subprocess.run(
        ["node", "-e", SCRIPT, str(ROOT)],
        cwd=ROOT,
        capture_output=True,
        text=True,
        timeout=30,
        check=True,
    )
    result = json.loads(completed.stdout)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
