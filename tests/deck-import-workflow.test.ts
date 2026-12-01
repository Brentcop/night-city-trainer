// The weekly deck-finding workflow (.github/workflows/deck-import.yml; docs/DECK_IMPORT.md "New tournament decks,
// weekly"), read as text the way tests/series-workflow.test.ts reads its own: pinned actions, read-only by default, the
// write token only in the push steps of jobs that install nothing, no expression inside a run: line, a free slot in the
// week, the switch before any request, what was found kept whatever happens, three attempts at the commit, a dry run that
// stops before the push, and pages.yml started after one.
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (f: string) => fs.readFileSync(`.github/workflows/${f}`, 'utf8').replace(/\r\n/g, '\n');
const text = read('deck-import.yml');
const lines = text.split('\n');
const indent = (l: string) => l.length - l.trimStart().length;
/** the lines of a top-level key's block, or of a job's */
const block = (start: RegExp) => {
  const i = lines.findIndex((l) => start.test(l));
  expect(i, String(start)).toBeGreaterThanOrEqual(0);
  const own = indent(lines[i]!);
  const out = [lines[i]!];
  for (const l of lines.slice(i + 1)) {
    if (l.trim() && indent(l) <= own) break;
    out.push(l);
  }
  return out;
};
const code = (l: string) => l.replace(/\s+#.*$/, '').replace(/^\s*#.*$/, '');
const JOBS = ['find', 'finalize-1', 'push-1', 'finalize-2', 'push-2', 'finalize-3', 'push-3'] as const;
const job = (name: string) => block(new RegExp(`^ {2}${name}:$`)).join('\n');
/** the steps of a job, each as its text */
const steps = (name: string) =>
  job(name)
    .split(/\n(?= {6}- )/)
    .slice(1);

describe('the workflow file (.github/workflows/deck-import.yml)', () => {
  it('is named "Find new decks", and its jobs are find, then three finalize and push pairs, in that order', () => {
    expect(text).toMatch(/^name: Find new decks$/m);
    const names = lines.filter((l) => /^ {2}[\w-]+:$/.test(l) && lines.indexOf(l) > lines.indexOf('jobs:')).map((l) => l.trim().slice(0, -1));
    expect(names).toEqual([...JOBS]);
    expect(job('finalize-1')).toMatch(/needs: find\n.*if: \$\{\{ !github\.event\.repository\.fork && needs\.find\.outputs\.new != '' && needs\.find\.outputs\.new != '0' && github\.ref == 'refs\/heads\/main' \}\}/);
    expect(job('finalize-2')).toMatch(/needs: push-1\n.*if: \$\{\{ !github\.event\.repository\.fork && needs\.push-1\.outputs\.refused == 'true' \}\}/);
    expect(job('finalize-3')).toMatch(/needs: push-2\n.*if: \$\{\{ !github\.event\.repository\.fork && needs\.push-2\.outputs\.refused == 'true' \}\}/);
    // a push only of a prepared commit, on main, and never on a dry run; the dry run still prepares and checks
    for (const k of [1, 2, 3]) expect(job(`push-${k}`)).toMatch(new RegExp(`needs: finalize-${k}\\n.*needs\\.finalize-${k}\\.outputs\\.prepared == 'true' && inputs\\.dry_run != true && github\\.ref == 'refs/heads/main' \\}\\}`));
    for (const k of [1, 2, 3]) expect(job(`finalize-${k}`)).not.toContain('dry_run');
    for (const j of JOBS) expect(job(j), j).toMatch(/if: \$\{\{ !github\.event\.repository\.fork\b/);
  });

  it('pins every action to a full commit SHA with its tag beside it, the same pins as series.yml', () => {
    const uses = lines.filter((l) => /^\s*(-\s+)?uses:/.test(l));
    expect(uses.length).toBeGreaterThanOrEqual(20);
    for (const l of uses) expect(l, l).toMatch(/uses: [\w.-]+\/[\w.-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/);
    const series = read('series.yml');
    for (const action of ['actions/checkout', 'actions/setup-node', 'actions/upload-artifact', 'actions/download-artifact']) {
      const pins = (t: string) => [...t.matchAll(new RegExp(`${action}@([0-9a-f]{40}) # (v[\\d.]+)`, 'g'))].map((m) => `${m[1]} ${m[2]}`);
      expect(new Set(pins(text)), action).toEqual(new Set(pins(series)));
    }
  });

  it('reads only at the top; writes only in the push jobs, which install nothing and keep the token to the push step', () => {
    expect(block(/^permissions:$/).map((l) => l.trim())).toEqual(['permissions:', 'contents: read', '']);
    for (const j of ['find', 'finalize-1', 'finalize-2', 'finalize-3']) {
      expect(job(j).split('\n').some((l) => /:\s*write\b/.test(code(l))), j).toBe(false);
      expect(job(j), j).toMatch(/permissions:\n {6}contents: read\n/);
    }
    for (const k of [1, 2, 3]) {
      const p = job(`push-${k}`);
      expect(p).toMatch(/permissions:\n {6}contents: write\n {6}actions: write\n/);
      const c = p.split('\n').map(code).join('\n');
      // Node alone: no npm, npx or tsx, and no npm cache
      expect(c).not.toMatch(/\b(npm|npx|tsx|python3?)\b|cache: npm/);
      expect(c).toMatch(/node scripts\/deck-import-push\.mjs/);
    }
    const tokenLines = lines.filter((l) => /github\.token|secrets\.|GITHUB_TOKEN/.test(code(l)));
    expect(tokenLines.map((l) => l.trim())).toEqual(['GH_TOKEN: ${{ github.token }}', 'GH_TOKEN: ${{ github.token }}', 'GH_TOKEN: ${{ github.token }}']);
    for (const k of [1, 2, 3]) {
      const withToken = steps(`push-${k}`).filter((s) => /github\.token/.test(s));
      expect(withToken).toHaveLength(1);
      expect(withToken[0]).toMatch(/name: Push to main and start the deploy/);
      expect(withToken[0]).toMatch(/env:\n {10}GH_TOKEN: \$\{\{ github\.token \}\}/);
    }
    const checkouts = text.split(/\n(?= {6}- )/).filter((s) => /actions\/checkout@/.test(s));
    expect(checkouts).toHaveLength(7);
    for (const s of checkouts) expect(s).toMatch(/persist-credentials: false/);
    for (const k of [1, 2, 3]) expect(job(`finalize-${k}`)).toMatch(/- run: npm ci --ignore-scripts/);
  });

  it('never puts an expression inside a run: line', () => {
    let inRun = -1;
    let runs = 0;
    for (const l of lines) {
      if (inRun >= 0 && l.trim() && indent(l) <= inRun) inRun = -1;
      const m = l.match(/^(\s*)(-\s+)?run:\s*(.*)$/);
      if (m) {
        runs++;
        expect(m[3], l).not.toContain('${{');
        if (m[3] === '|' || m[3] === '>') inRun = m[1]!.length + (m[2]?.length ?? 0);
        continue;
      }
      if (inRun >= 0) expect(l, l).not.toContain('${{');
    }
    expect(runs).toBeGreaterThanOrEqual(12);
  });

  it('runs once a week in a slot of its own, and on demand with dry_run; one run at a time', () => {
    expect(text).toMatch(/^on:\n {2}schedule:\n(?: {4}#.*\n)? {4}- cron: '41 5 \* \* 3'\n {2}workflow_dispatch:\n {4}inputs:\n {6}dry_run:/m);
    const crons = ['series.yml', 'outside-meta.yml', 'deck-import.yml'].map((f) => /cron: '(\S+ \S+)/.exec(read(f))![1]!);
    expect(new Set(crons).size).toBe(3);
    expect(block(/^ {4}inputs:$/).join('\n')).toMatch(/dry_run:\n(?: {8}.*\n)*? {8}type: boolean\n {8}default: false/);
    expect(block(/^concurrency:$/).join('\n')).toMatch(/group: deck-import\n {2}cancel-in-progress: false/);
  });

  it('asks the switch before any request, keeps what was found, and goes on only with new lists', () => {
    const s = steps('find');
    const at = (re: RegExp) => s.findIndex((x) => re.test(x));
    const sw = at(/automation-switch\.ts automation\.deckImport/);
    const find = at(/python3 tools\/find_decks\.py/);
    const keep = at(/actions\/upload-artifact@/);
    const pick = at(/scripts\/deck-import-add\.ts/);
    expect(sw).toBeGreaterThan(0);
    expect([find, keep, pick]).toEqual([sw + 1, sw + 2, sw + 3]);
    expect(s[find]).toMatch(/if: steps\.switch\.outputs\.on == 'true'/);
    // the finder's exit code is the job's: 1 (a 403, a 429, a bot check) and 3 (robots rules) are red, and nothing follows
    expect(s[find]).not.toMatch(/continue-on-error|\|\| true|set \+e/);
    expect(text).not.toContain('continue-on-error');
    expect(s[keep]).toMatch(/if: \$\{\{ always\(\) && steps\.find\.outputs\.decks != '' \}\}/);
    expect(s[keep]).toMatch(/name: deck-import-raw\n {10}path: \$\{\{ runner\.temp \}\}\/deck-import\.json\n {10}if-no-files-found: error\n {10}retention-days: 14/);
    expect(s[pick]).toMatch(/--check --github-output "\$GITHUB_OUTPUT"/);
    expect(job('find')).toMatch(/new: \$\{\{ steps\.pick\.outputs\.new \}\}/);
    // the two sites are read in one place only
    expect(text.match(/find_decks\.py --out/g)).toHaveLength(1);
    expect(text.split('\n').map(code).join('\n')).not.toMatch(/\b(curl|wget)\b/);
  });

  it('each finalize prepares the commit on main and hands over a bundle (exit 8: nothing to commit, green); each push pushes it and starts pages.yml', () => {
    for (const k of [1, 2, 3]) {
      const f = job(`finalize-${k}`);
      expect(f).toMatch(/name: deck-import-raw\n/);
      expect(f).toMatch(/npx tsx scripts\/deck-import-finalize\.ts --remote origin --raw "\$files" --out "\$OUT" --summary "\$GITHUB_STEP_SUMMARY"/);
      expect(f).toMatch(/0\) echo "prepared=true" >> "\$GITHUB_OUTPUT" ;;\n {12}8\) echo "Nothing to commit/);
      expect(f).toMatch(/\*\) echo "::error::.*exit "\$code" ;;/);
      expect(f).toMatch(new RegExp(`- if: steps\\.prepare\\.outputs\\.prepared == 'true'\\n {8}uses: actions/upload-artifact@.*\\n {8}with:\\n {10}name: deck-import-commit-${k}\\n`));
      expect(f).toMatch(/ref: main\n {10}fetch-depth: 0/);
      const p = job(`push-${k}`);
      expect(p).toMatch(new RegExp(`name: deck-import-commit-${k}\\n`));
      expect(p).toMatch(/--push-url-env DECK_PUSH_URL/);
      expect(p).toMatch(/gh workflow run pages\.yml --ref main --repo "\$REPO"/);
      expect(p.indexOf('node scripts/deck-import-push.mjs')).toBeLessThan(p.indexOf('gh workflow run pages.yml'));
    }
    expect(job('push-1')).toMatch(/refused: \$\{\{ steps\.push\.outputs\.refused \}\}/);
    expect(job('push-2')).toMatch(/refused: \$\{\{ steps\.push\.outputs\.refused \}\}/);
    expect(job('push-3')).toMatch(/::error::Not pushed after 3 attempts/);
    expect(job('push-3')).not.toMatch(/refused=true/);
  });
});
