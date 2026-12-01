// node merge.mjs out a b: two runs of one arm on different seed blocks, one after the other (both whole double rounds)
import fs from 'node:fs'; const [o,a,b]=process.argv.slice(2).map((f,i)=>i?JSON.parse(fs.readFileSync(f)):f);
fs.writeFileSync(o,JSON.stringify({...a,slots:a.slots+b.slots,games:a.games+b.games,busyMs:a.busyMs+b.busyMs,wallMs:a.wallMs+b.wallMs,lists:a.lists.map((l,i)=>({...l,w:l.w+b.lists[i].w,t:Buffer.concat([Buffer.from(l.t,'base64'),Buffer.from(b.lists[i].t,'base64')]).toString('base64')}))}));
