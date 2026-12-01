// The "Best matchup / Worst" sentence on deck pages and guides: shown figure against the ratings' prediction and the recorded games
import fs from 'node:fs';
import { games } from './games.mts';
import { pathToFileURL } from 'node:url';
const R=process.cwd().split(String.fromCharCode(92)).join('/') + '/'; const imp=(p)=>import(pathToFileURL(R+p).href);
const { fitRatings, predictPair, seededRandom } = await imp('src/lib/ratingModel.ts');
const P=games.filter(g=>g.sim===13); const fit=fitRatings(P.map(g=>({a:g.a,b:g.b,first:g.first,s:g.w===0?1:0})));
const ix=new Map(fit.names.map((x,i)=>[x,i]));
const rec=new Map(); for(const g of P){const k=[g.a,g.b];for(const s of [0,1]){const key=k[s]+'|'+k[1-s];const e=rec.get(key)??[0,0];e[0]+=(g.w===s)?1:0;e[1]++;rec.set(key,e);}}
let sb=0,pb=0,sw=0,pw=0,n=0,trueBest=0,trueWorst=0,rb=0,rbn=0,rw=0,rwn=0;const ex=[];
for(const f of fs.readdirSync(R+'src/data/analysis/decks')){const d=JSON.parse(fs.readFileSync(R+'src/data/analysis/decks/'+f,'utf8'));const t=d.insights.find(x=>/Best matchup/.test(x));const m=t.match(/\*\*Best matchup:\*\* (.*) \((\d+)% over (\d+) games\)\. \*\*Worst:\*\* (.*) \((\d+)% over (\d+) games\)/);if(!m||!ix.has(d.deck)||!ix.has(m[1])||!ix.has(m[4]))continue;
 const i=ix.get(d.deck),b=ix.get(m[1]),w=ix.get(m[4]);const pB=predictPair(fit,i,b),pW=predictPair(fit,i,w);const all=fit.names.map((_,j)=>j).filter(j=>j!==i).map(j=>predictPair(fit,i,j));
 sb+=+m[2];pb+=100*pB;sw+=+m[5];pw+=100*pW;n++;if(pB===Math.max(...all))trueBest++;if(pW===Math.min(...all))trueWorst++;
 const eb=rec.get(d.deck+'|'+m[1]),ew=rec.get(d.deck+'|'+m[4]);if(eb){rb+=eb[0];rbn+=eb[1];}if(ew){rw+=ew[0];rwn+=ew[1];}
 ex.push([d.deck,m[1],m[2],(100*pB).toFixed(0),m[4],m[5],(100*pW).toFixed(0),ew]);}
console.log('decks',n,'best shown',(sb/n).toFixed(1),'ratings predict',(pb/n).toFixed(1),'recorded games of those pairs',(100*rb/rbn).toFixed(1),'n',rbn,'| worst shown',(sw/n).toFixed(1),'predict',(pw/n).toFixed(1),'recorded',(100*rw/rwn).toFixed(1),'n',rwn,'| is the predicted best',trueBest,'is the predicted worst',trueWorst);
ex.sort((a,b)=>(+b[6]-+b[5])-(+a[6]-+a[5]));for(const e of ex.slice(0,4))console.log(JSON.stringify(e));console.log('worst matchups the ratings favour',ex.filter(e=>+e[6]>50).length);console.log(JSON.stringify(ex.find(e=>/Dexter Midrange/.test(e[0]))));
// what 8 games per pairing give by chance alone
const r=seededRandom(3);let mb=0,mw=0,T=40;for(let t=0;t<T;t++)for(const i of fit.names.keys()){let hi=0,lo=1;for(const j of fit.names.keys())if(j!==i){const p=predictPair(fit,i,j);let w=0;for(let k=0;k<8;k++)if(r()<p)w++;hi=Math.max(hi,w/8);lo=Math.min(lo,w/8);}mb+=hi;mw+=lo;}
console.log('simulated from the ratings alone: best',(100*mb/T/71).toFixed(1),'worst',(100*mw/T/71).toFixed(1));
