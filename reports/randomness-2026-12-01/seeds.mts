import { games, events, runs } from './games.mts';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const R=process.cwd().split(String.fromCharCode(92)).join('/') + '/';
const imp=(p:string)=>import(pathToFileURL(R+p).href);
const {readLedger}=await imp('src/lib/changeLedger.ts').catch(()=>({} as any));
console.log('recorded games', games.length, 'events',events.length,'runs',runs.length);
// duplicates
const tri=new Map<string,any[]>(); const unord=new Map<string,any[]>(); const bySeed=new Map<number,any[]>();
const push=(m:any,k:any,g:any)=>{const x=m.get(k);x?x.push(g):m.set(k,[g]);};
for(const g of games){push(tri,[g.sim,g.bot,g.la,g.lb,g.seed,g.first].join('|'),g);push(tri&&unord,[g.sim,g.bot,[g.la,g.lb].sort().join(),g.seed].join('|'),g);push(bySeed,g.seed,g);}
const dup=(m:Map<any,any[]>)=>[...m.values()].filter(x=>x.length>1);
console.log('same (version,bot,list A,list B,seed,first) more than once:',dup(tri).length,' same pair any seat + seed:',dup(unord).length,' seed used by >1 recorded game:',dup(bySeed).length);
for(const x of dup(tri).slice(0,5))console.log(x.map((g:any)=>g.match+' '+g.seed));
const ds=dup(bySeed); const byKinds:Record<string,number>={}; for(const x of ds){const k=x.map((g:any)=>g.src).sort().join('+');byKinds[k]=(byKinds[k]??0)+1;} console.log('reused seeds by sources',byKinds);
// keep: pool v13
const pool=games.filter(g=>g.sim===13); const s13=new Set(pool.map(g=>g.seed)); console.log('pool v13',pool.length,'distinct seeds',s13.size);
// ranges
const rng:Record<string,[number,number,number]>={}; for(const g of games){const r=rng[g.src]??=[1e18,-1,0]; r[0]=Math.min(r[0],g.seed);r[1]=Math.max(r[1],g.seed);r[2]++;}
for(const [k,v] of Object.entries(rng))console.log(k.padEnd(10),v.join(' .. '));
// bot seed coincidence: seat B seed+7777 equals another game's seed (bot noise stream shared)
const all=[...bySeed.keys()]; let c=0; for(const s of all) if(bySeed.has(s+7777)) c++; console.log('game seed s with s+7777 also a game seed:',c);
// mulberry stream overlaps: position on the single 2^32 cycle
const INC=0x6d2b79f5; let inv=1n; {const M=1n<<32n; let x=BigInt(INC); for(let i=0;i<6;i++) inv=(inv*(2n-x*inv%M+M))%M; if((x*inv)%M!==1n) throw new Error('inv');}
const pos=all.map(s=>Number((BigInt(s)*inv)%(1n<<32n))); const order=pos.map((p,i)=>[p,all[i]] as [number,number]).sort((a,b)=>a[0]-b[0]);
let near=0, min=1e18, mp:any; for(const w of [100,400]){near=0; for(let i=0;i<order.length;i++){const a=order[i]!,b=order[(i+1)%order.length]!; const d=(b[0]-a[0]+2**32)%2**32; if(d<w&&d>0) near++; if(d>0&&d<min){min=d;mp=[a,b];}} console.log('adjacent seed pairs whose streams overlap within',w,'draws:',near);} console.log('closest',min,mp);
const exp=all.length*all.length/2*2*400/2**32; console.log('expected by chance (400 draws)',exp.toFixed(1));
for(const d of [1,7,10,7777,10000,100000,1000000]) {const k=Number((BigInt(d)*inv)%(1n<<32n)); console.log('seed step',d,'= stream shift',Math.min(k,2**32-k));}
