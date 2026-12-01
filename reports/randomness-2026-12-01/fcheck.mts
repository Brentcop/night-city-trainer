// Second method for the finish simulation: the site's own forecast engine on the same field (71 decks, each once)
import { games } from './games.mts';
import { pathToFileURL } from 'node:url';
const R=process.cwd().split(String.fromCharCode(92)).join('/') + '/'; const imp=(p)=>import(pathToFileURL(R+p).href);
const F=await imp('src/lib/forecast.ts');
const P=games.filter(g=>g.sim===13&&g.kind==='run').map(g=>({a:g.a,b:g.b,first:g.first,s:g.w===0?1:0}));
const m=F.modelFromGames(P,{events:[],simVersion:13,bot:'hard'});
const t=F.tournamentOf({players:71,rounds:9,cut:8,bestOf:3});
console.log(JSON.stringify(t));
const r=F.runForecast(m,{entrants:m.names.map((_,i)=>i)},t,{...F.FORECAST_DEFAULTS,draws:60,trials:100});
const d=r.decks??r.rows; d.sort((a,b)=>b.conversion.mean-a.conversion.mean||0);
for(const x of d.slice(0,10)) console.log(x.name, JSON.stringify(x.conversion), JSON.stringify(x.title));
