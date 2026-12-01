import fs from 'node:fs';
const R=JSON.parse(fs.readFileSync(new URL('botnoise-0.json',import.meta.url)));
let d=0,n=0,c=0,v=0;const all=R.flatMap(r=>r.slice(4));const m=all.reduce((a,b)=>a+b)/all.length;
// agreement between two replays with different bot seeds, and the variance share of the deal (ICC)
let wi=0,bt=0;for(const r of R){const x=r.slice(4);for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){n++;if(x[i]!==x[j])d++;c+=(x[i]-m)*(x[j]-m);} for(const y of x)v+=(y-m)**2;}
console.log('deals',R.length,'mean seat A',m.toFixed(3),'winner differs between two bot seeds',(100*d/n).toFixed(1)+'%','all four agree',(100*R.filter(r=>new Set(r.slice(4)).size===1).length/R.length).toFixed(1)+'%','share of outcome variance fixed by decks+deal+seat (ICC)',(c/n/(v/all.length)).toFixed(3));
