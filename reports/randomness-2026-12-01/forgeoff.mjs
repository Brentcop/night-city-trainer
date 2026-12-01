// How often a forge run's generation 2 screening meets its own generation 1 confirmation (default games 140/280 a stage, up to 4 stages; until settled 10,000)
let hit=0, hitS=0, N=20000;
for (let seed=1; seed<=N; seed++){ let st=(seed*2654435761)>>>0||1; const nx=()=>(st=(st*1664525+1013904223)>>>0)%90000; const o1=nx(), o2=nx(); const c0=100000+o1+50000, s0=200000+o2;
 if (s0<c0+1120 && c0<s0+140) hit++; if (s0<c0+10000 && c0<s0+140) hitS++; }
console.log('share of 2-generation runs whose gen-2 screening meets the gen-1 confirmation: cap', (100*hit/N).toFixed(2)+'%','settled to 10,000',(100*hitS/N).toFixed(2)+'%');
