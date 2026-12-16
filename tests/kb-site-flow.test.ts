// The site search's flow over the whole question set (REVIEW_2026-12-03 A1; docs/RAG_PLAN.md, the late matchup group):
// for every question of data/kb/questions.json, every split, answerable or not, the page's flow (the first-search
// groups, then the late groups lateShardsFor names, searched again, as SiteSearch and the Search page do) gives exactly
// what the search over every group gives: the same ids in the same order, the same scores, the same "no match". And
// without the matchup group's word statistics standing in, it would not: the stand-in is what keeps it so.
// Rule M9: the questions are run mechanically; a failure names a question by its id, never by its wording.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildIndex, search, type SearchResult } from '../src/lib/kb/search';
import { lateShardsFor, parseShard, shardFileName, siteManifest, SITE_GROUPS } from '../src/lib/kb/site';
import { SiteSearch } from '../src/lib/kb/siteSearch';
import type { KbQuestionFile } from '../src/lib/kb/eval';
import { publicBuild } from './kbBuild';
import { sitePartFiles } from '../tools/kb-site';

const ROOT = path.resolve(__dirname, '..');
/** results compared per question: far deeper than the page's 8 */
const DEPTH = 100;

const view = (r: SearchResult) => ({ noMatch: r.noMatch, total: r.total, hits: r.hits.map((h) => [h.record.id, h.score] as const) });

describe('the page flow over the question set', () => {
  // a whole pack build and about 350 questions on a few indexes: about 20 s alone on 2026-12-03; 182.3 s alone on a quiet
  // machine on 2026-12-16 after the SIM_VERSION 16 re-rating (303 rated lists, 96,498 evidence findings), with the
  // pack build cached (tests/kbBuild.ts); raised from 180 s
  it('gives every question exactly what the search over every group gives, and needs the stand-in statistics to', { timeout: 540_000 }, async () => {
    const qs = (JSON.parse(fs.readFileSync(path.join(ROOT, 'data/kb/questions.json'), 'utf8')) as KbQuestionFile).questions;
    expect(qs.length).toBeGreaterThan(300);
    const files = sitePartFiles((await publicBuild()).records);
    const manifest = siteManifest(files, (f) => `assets/${shardFileName(f)}`);
    const served = new Map(manifest.parts.map((p) => [p.url, files.find((f) => f.name === p.name)!.json]));
    const fetchText = (url: string) => Promise.resolve(served.get(url)!);
    const full = buildIndex(files.flatMap((f) => parseShard(f.json, { name: f.name })));
    const first = new SiteSearch(manifest, fetchText);
    await first.ready();
    // one page per set of late groups a question loads (a page's results depend only on the groups it holds)
    const pages = new Map<string, SiteSearch>([['', first]]);
    const loads = new Map<string, number>();
    const differ: string[] = [];
    for (const q of qs) {
      const late = first.missing(q.q);
      const key = late.join(' ');
      loads.set(key, (loads.get(key) ?? 0) + 1);
      let page = pages.get(key);
      if (!page) {
        page = new SiteSearch(manifest, fetchText);
        await page.ready();
        await page.load(late);
        expect(page.missing(q.q), q.id).toEqual([]);
        pages.set(key, page);
      }
      if (JSON.stringify(view(page.run(q.q, DEPTH))) !== JSON.stringify(view(search(full, q.q, { k: DEPTH })))) differ.push(q.id);
    }
    expect(differ).toEqual([]);
    // the set exercises the late matchup group and leaves it out of most questions
    const matchupLoads = [...loads].filter(([k]) => k.split(' ').includes('matchups')).reduce((n, [, c]) => n + c, 0);
    expect(matchupLoads).toBeGreaterThan(5);
    expect(loads.get('')).toBeGreaterThan(qs.length / 2);
    expect(SITE_GROUPS.find((g) => g.name === 'matchups')?.late).toBe(true);

    // without the stand-in word statistics, the first-search index ranks some of the questions that load no late group
    // differently from the whole pack (the matchup records count in the keyword ranker's statistics)
    const bare = buildIndex(files.filter((f) => !f.late).flatMap((f) => parseShard(f.json, { name: f.name })));
    const moved = qs.filter((q) => !lateShardsFor(bare, q.q).length && JSON.stringify(view(search(bare, q.q, { k: DEPTH }))) !== JSON.stringify(view(search(full, q.q, { k: DEPTH }))));
    expect(moved.length).toBeGreaterThan(0);
  });
});
