import fs from 'node:fs';
const R=process.cwd().split(String.fromCharCode(92)).join('/') + '/data/ledger/';
const L:any[]=[]; for(const f of fs.readdirSync(R)) for(const l of fs.readFileSync(R+f,'utf8').trim().split('\n')) L.push(JSON.parse(l));
console.log('batches',L.length,'runs',new Set(L.map(x=>x.run)).size);
const g:Record<string,any>={};
for(const x of L){const k=[x.run,x.bot,x.kind].join(' | ');(g[k]??=new Map());const key=x.s0+'+'+x.g.length; g[k].set(key,(g[k].get(key)??0)+1);}
for(const [k,m] of Object.entries(g)) console.log(k,[...m].map(([a,b]:any)=>a+' x'+b).join('  '));
// overlap: for the same base list + bot, do seed slots of one batch kind/generation meet another change's? for the SAME change: screen vs heldout slots
const by=new Map<string,any>(); let bad=0,tot=0,xb=0;
for(const x of L){const k=x.change+'|'+x.sim+'|'+x.bot+'|'+x.field;const e=by.get(k)??{screen:new Map(),held:new Map()};by.set(k,e);const m=x.kind==='screen'?e.screen:e.held; for(const r of x.g){const s=(x.s0+r[0])+'|'+x.opps[r[1]]+'|'+r[2]; if(m.has(s)) {if(m.get(s)!==r[3]+','+r[4])bad++; xb++;} m.set(s,r[3]+','+r[4]);}}
let leak=0; for(const [k,e] of by) for(const s of e.held.keys()) if(e.screen.has(s)) leak++;
console.log('changes',by.size,'slots repeated inside one entry+kind',xb,'(differing results',bad,') held-out slots that also screened the same change',leak);
// cross bot screen vs held for same change
const byC=new Map<string,any>(); for(const x of L){const k=x.change; const e=byC.get(k)??{s:new Set(),h:new Set()};byC.set(k,e); for(const r of x.g)(x.kind==='screen'?e.s:e.h).add((x.s0+r[0])+'|'+x.opps[r[1]]+'|'+r[2]);}
let lk=0; for(const e of byC.values()) for(const s of e.h) if(e.s.has(s)) lk++; console.log('same across bots/versions:',lk);
// paired vs unpaired SD per change
import('node:url');
const med=(a:number[])=>{a=[...a].sort((x,y)=>x-y);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:NaN};
const rows:any[]=[]; 
for(const bot of ['medium','hard']){ const pool=new Map<string,number[][]>(); for(const x of L) if(x.bot===bot&&x.kind!=='screen'){const a=pool.get(x.change)??[];pool.set(x.change,a);for(const r of x.g)a.push([r[3]/2,r[4]/2]);}
 for(const [k,a] of pool){ if(a.length<200)continue; const n=a.length; const mb=a.reduce((s,r)=>s+r[0],0)/n, mc=a.reduce((s,r)=>s+r[1],0)/n; let vb=0,vc=0,vd=0,dis=0; for(const [b,c] of a){vb+=(b-mb)**2;vc+=(c-mc)**2;vd+=(c-b-(mc-mb))**2; if(b!==c)dis++;} rows.push({bot,k,n,pairedSd:Math.sqrt(vd/(n-1)),unpairedSd:Math.sqrt((vb+vc)/(n-1)),dis:dis/n,ncut:(k.match(/-(main|legend):/g)||[]).length,gain:mc-mb});}}
for(const bot of ['medium','hard']){const r=rows.filter(x=>x.bot===bot&&x.ncut===1&&!/x\d|\*/.test('')); console.log(bot,'one-card swaps',r.length,'paired sd median',med(r.map(x=>x.pairedSd)).toFixed(3),'unpaired',med(r.map(x=>x.unpairedSd)).toFixed(3),'variance ratio',(med(r.map(x=>x.pairedSd**2/x.unpairedSd**2))).toFixed(3),'games that differ',med(r.map(x=>x.dis)).toFixed(3), 'range paired sd',Math.min(...r.map(x=>x.pairedSd)).toFixed(3),Math.max(...r.map(x=>x.pairedSd)).toFixed(3));}
fs.writeFileSync(new URL('./ledger-rows.json',import.meta.url),JSON.stringify(rows));
