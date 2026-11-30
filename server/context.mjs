/* Piezas sin dependencias de plataforma: las usan el servidor local (Node)
   y el Worker de Cloudflare. */
import ReactiveAgent from '../reactive-agent.js';

const idPattern=/^[a-z][a-z0-9_]{0,63}$/;
const INJECT='  <link rel="stylesheet" href="reactive.css">\n  <script src="reactive-agent.js" defer></script>\n  <script src="reactive-ui.js" defer></script>\n';
export const LIMITS=Object.freeze({json:64*1024,audio:2*1024*1024});

export function injectAgent(html){return html.includes('</head>')?html.replace('</head>',INJECT+'</head>'):html;}

// Solo se copian campos conocidos y con forma válida; lo demás no llega al modelo.
export function cleanContext(input){
  if(!input||typeof input!=='object')return null;
  if(typeof input.said!=='string'||!input.said.trim()||input.said.length>ReactiveAgent.limits.said)return null;
  if(!Array.isArray(input.allowedActions)||!input.allowedActions.length||input.allowedActions.length>ReactiveAgent.limits.catalog)return null;
  const allowedActions=[],seen=new Set();
  for(const entry of input.allowedActions){
    if(!entry||typeof entry.id!=='string'||!idPattern.test(entry.id)||seen.has(entry.id)||typeof entry.label!=='string')return null;
    seen.add(entry.id);allowedActions.push({id:entry.id,label:entry.label.slice(0,ReactiveAgent.limits.label)});
  }
  const source=Array.isArray(input.history)?input.history:[];
  if(source.length>ReactiveAgent.limits.history)return null;
  const history=[];
  for(const turn of source){
    if(!turn||typeof turn.said!=='string'||turn.said.length>ReactiveAgent.limits.said||!ReactiveAgent.EMOTIONS.includes(turn.emotion))return null;
    if(!Array.isArray(turn.actions)||turn.actions.length>ReactiveAgent.limits.actions||!turn.actions.every(id=>typeof id==='string'&&idPattern.test(id)))return null;
    history.push({said:turn.said,emotion:turn.emotion,actions:turn.actions.slice()});
  }
  const number=(value,low,high,fallback)=>Number.isFinite(value)?Math.round(Math.max(low,Math.min(high,value))):fallback;
  const needs={};
  for(const key of ['energy','mood','social','curiosity'])needs[key]=number(input.needs?.[key],0,100,50);
  return {
    said:input.said.trim(),hour:number(input.hour,0,23,12),minute:number(input.minute,0,59,0),
    period:['morning','day','evening','night'].includes(input.period)?input.period:'day',needs,
    currentAction:typeof input.currentAction==='string'&&idPattern.test(input.currentAction)?input.currentAction:'idle',
    asleep:input.asleep===true,lightsOn:input.lightsOn!==false,blindsClosed:input.blindsClosed===true,history,allowedActions
  };
}

