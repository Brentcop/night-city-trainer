// Design effect of the Matchup Lab's reused seeds: residual correlation inside (deck, seed, first)
import fs from 'node:fs';
const dir=new URL('.',import.meta.url);
const rows=[...JSON.parse(fs.readFileSync(new URL('lab-0.json',dir))),...(fs.existsSync(new URL('lab-20.json',dir))?JSON.parse(fs.readFileSync(new URL('lab-20.json',dir))):[])];
const D=[...new Set(rows.map(r=>r[0]))];
let num=0,pairs=0,v=0,n=0,totalDeff=[];
for(const d of D){const R=rows.filter(r=>r[0]===d);
 // remove opponent x seat means (n=10 each): use leave-in mean, corrected by n/(n-1)
 const m=new Map();for(const r of R){const k=r[1]+'|'+r[3];const e=m.get(k)??[0,0];e[0]+=r[4];e[1]++;m.set(k,e);}
 const cl=new Map();for(const r of R){const e=m.get(r[1]+'|'+r[3]);const x=(r[4]-e[0]/e[1])*Math.sqrt(e[1]/(e[1]-1));const k=r[2]+'|'+r[3];(cl.get(k)??cl.set(k,[]).get(k)).push(x);}
 let S=0,V=0;for(const xs of cl.values()){const s=xs.reduce((a,b)=>a+b,0);const q=xs.reduce((a,b)=>a+b*b,0);num+=(s*s-q)/2;pairs+=xs.length*(xs.length-1)/2;v+=q;n+=xs.length;S+=s*s;V+=q;}
 totalDeff.push(S/V);
}
const icc=(num/pairs)/(v/n);console.log('decks',D.length,'games',n,'pairs of games on one seed and seat',pairs,'correlation',icc.toFixed(4),'SE about',(1/Math.sqrt(pairs)).toFixed(4),'design effect per deck',totalDeff.map(x=>x.toFixed(2)).join(' '),'mean',(totalDeff.reduce((a,b)=>a+b,0)/D.length).toFixed(2));
