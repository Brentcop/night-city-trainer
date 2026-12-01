import fs from 'node:fs';
const [f,ch]=process.argv.slice(2); const R=JSON.parse(fs.readFileSync(f)); const C=JSON.parse(fs.readFileSync(ch));
const sc=(c)=>c==='0'?1:c==='1'?0:.5; const sds=[];
for(const l of R.lists.filter(l=>l.ci>=0)){const b=R.lists.find(x=>x.di===l.di&&x.ci<0); const d=[...l.w].map((c,i)=>sc(c)-sc(b.w[i])); const n=d.length,m=d.reduce((a,b)=>a+b)/n; const v=d.reduce((a,x)=>a+(x-m)**2,0)/(n-1); sds.push(Math.sqrt(v)); console.log(C.decks[l.di].name.slice(0,22).padEnd(22),C.decks[l.di].changes[l.ci].label.slice(0,90).padEnd(90),n,(100*m).toFixed(2),'sd',Math.sqrt(v).toFixed(3),'differ',(d.filter(x=>x).length/n).toFixed(3));}
sds.sort((a,b)=>a-b); console.log('median sd',sds[sds.length>>1].toFixed(3),'n',sds.length);
