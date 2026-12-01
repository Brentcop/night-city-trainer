// node quality.mjs <seeds> <games> <arm...>: generator quality and no-peeking tests (quality.ts) of each arm
import fs from 'node:fs';
import os from 'node:os';
import { buildSync } from 'esbuild';
import { spawnSync } from 'node:child_process';
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
for (const arm of process.argv.slice(4)) {
  fs.copyFileSync('quality.ts', arm + '/quality.ts');
  buildSync({ entryPoints: [arm + '/quality.ts'], bundle: true, platform: 'node', format: 'esm', outfile: `build/q-${arm}.mjs`, logLevel: 'error' });
  const r = spawnSync(process.execPath, [`build/q-${arm}.mjs`, 'changes.json', process.argv[2], process.argv[3]], { encoding: 'utf8', maxBuffer: 1e8 });
  fs.writeFileSync(`res/quality-${arm}.json`, r.stdout);
  console.log(arm, r.stdout.slice(0, 2600), r.stderr.slice(0, 800));
}
