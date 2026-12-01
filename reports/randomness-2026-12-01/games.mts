import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const R=process.cwd().split(String.fromCharCode(92)).join('/') + '/';
const imp=(p:string)=>import(pathToFileURL(R+p).href);
const { listFingerprint } = await imp('src/engine/deck.ts');
export interface G{src:string;kind:string;sim:number;bot:string;la:string;lb:string;a:string;b:string;seed:number;first:number;w:any;match:string;round:string;table:number;gi:number;turns:number}
const rd=(f:string)=>JSON.parse(fs.readFileSync(R+f,'utf8'));
export const events:any[]=[]; export const runs:any[]=[];
for(const d of ['public/tournaments','data/events/archive']) for(const f of fs.readdirSync(R+d).filter(x=>/^event-\d+\.json$/.test(x))) events.push({...rd(d+'/'+f)});
for(const f of fs.readdirSync(R+'data/series')) runs.push(rd('data/series/'+f));
events.sort((a,b)=>a.id-b.id); runs.sort((a,b)=>+a.id.slice(4)-+b.id.slice(4));
export const games:G[]=[];
for(const e of [...events,...runs]){
  const isRun=typeof e.id==='string'; const fp:any={}; for(const [n,d] of Object.entries<any>(e.decks)) fp[n]=listFingerprint({legends:d.legends,main:d.main});
  const add=(ms:any[],round:string)=>ms.forEach((m:any,t:number)=>{ if(!m.b)return; m.games.forEach((g:any,gi:number)=>games.push({src:isRun?e.id:'event-'+e.id,kind:isRun?'run':'event',sim:e.simVersion,bot:e.bot,la:fp[m.a],lb:fp[m.b],a:m.a,b:m.b,seed:g.seed,first:g.first,w:g.winner,match:(isRun?e.id:'e'+e.id)+'|'+round+'|'+t,round,table:t,gi,turns:g.turns}));});
  e.rounds.forEach((r:any,i:number)=>add(r.matches,'r'+(r.round??i+1)));
  e.bracket.forEach((r:any,i:number)=>add(r.matches,'k'+i));
}
