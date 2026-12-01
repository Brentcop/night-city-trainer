import re,os
def sub(p,a,b,n=1):
    s=open(p,encoding='utf8',newline='').read()
    crlf='\r\n' in s
    if crlf: s=s.replace('\r\n','\n')
    assert s.count(a)>=1,(p,a)
    if n: assert s.count(a)==n,(p,a,s.count(a))
    s=s.replace(a,b)
    if crlf: s=s.replace('\n','\r\n')
    open(p,'w',encoding='utf8',newline='').write(s)
MIX='''
/** A 32-bit hash of whole numbers (murmur3's mixing): the key of a random stream from a seed and what it is for. */
export function mix32(...xs: number[]): number {
  let h = 0x9747b28c;
  for (const x of xs) {
    let k = Math.imul(x | 0, 0xcc9e2d51);
    k = Math.imul((k << 15) | (k >>> 17), 0x1b873593);
    h ^= k;
    h = (Math.imul((h << 13) | (h >>> 19), 5) + 0xe6546b64) | 0;
  }
  h ^= xs.length;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) | 0;
}
'''
TAG='const DICE = 0x0d1ce;\nconst DECK = 0x0deca;\nconst LEGENDS = 0x1e6e4;\nconst MULLIGAN = 0x3011a;\nconst ORDER = 0x02de2;\nconst COPY = 0xc09;\n'
V={}
V['v1']=MIX+'''
const DICE = 0x0d1ce;
const COPY = 0xc09;
/** The streams of a new game: the dice have their own (rngD), everything else draws from `rng`. */
export const newStreams = (seed: number) => ({ rngD: mix32(seed, DICE) });
type Streams = { rng: number; rngD: number };
/** A lookahead copy's streams (hideInfo): nothing of the real game's next numbers is left in them. `turn`: another world each turn. */
export function copyStreams(s: Streams & { turn: number }): void {
  s.rng = mix32(s.rng, COPY, s.turn);
  s.rngD = mix32(s.rng, DICE);
}
export function rollDie(s: Streams, gig: { id: number; owner: number; sides: number }): number {
  const st = { rng: s.rngD };
  const v = 1 + randInt(st, gig.sides);
  s.rngD = st.rng;
  return v;
}
export type ShuffleKind = 'deck' | 'legends' | 'mulligan' | 'order';
export function shuffleFor<T>(s: Streams, _p: number, _kind: ShuffleKind, arr: T[]): T[] {
  return shuffleInPlace(s, arr);
}
'''
V['v2']=MIX+'''
const DICE = 0x0d1ce;
const DECK = 0x0deca;
const COPY = 0xc09;
/** The streams of a new game: each player's shuffles (rngS) and each player's dice (rngD); `rng` is left for who goes first and the copies' worlds. */
export const newStreams = (seed: number) => ({ rngS: [mix32(seed, DECK, 0), mix32(seed, DECK, 1)] as [number, number], rngD: [mix32(seed, DICE, 0), mix32(seed, DICE, 1)] as [number, number] });
type Streams = { rng: number; rngS: [number, number]; rngD: [number, number] };
/** A lookahead copy's streams (hideInfo): nothing of the real game's next numbers is left in them. `turn`: another world each turn. */
export function copyStreams(s: Streams & { turn: number }): void {
  s.rng = mix32(s.rng, COPY, s.turn);
  Object.assign(s, newStreams(s.rng));
}
export function rollDie(s: Streams, gig: { id: number; owner: number; sides: number }): number {
  const st = { rng: s.rngD[gig.owner] };
  const v = 1 + randInt(st, gig.sides);
  s.rngD[gig.owner] = st.rng;
  return v;
}
export type ShuffleKind = 'deck' | 'legends' | 'mulligan' | 'order';
export function shuffleFor<T>(s: Streams, p: number, _kind: ShuffleKind, arr: T[]): T[] {
  const st = { rng: s.rngS[p] };
  shuffleInPlace(st, arr);
  s.rngS[p] = st.rng;
  return arr;
}
'''
V['v3']=MIX+'''
const DICE = 0x0d1ce;
const KIND = { deck: 0x0deca, legends: 0x1e6e4, mulligan: 0x3011a, order: 0x02de2 } as const;
const COPY = 0xc09;
/**
 * Every event's numbers are a hash of the game's key and which event it is: the r-th roll of a die (rollN by gig id), a
 * player's opening deck, Legends and mulligan, and a player's k-th reorder (orderN). `rng` is left for who goes first and the
 * copies' worlds.
 */
export const newStreams = (seed: number) => ({ key: mix32(seed, COPY), rollN: {} as Record<number, number>, orderN: [0, 0] as [number, number] });
type Streams = { rng: number; key: number; rollN: Record<number, number>; orderN: [number, number] };
/** A lookahead copy's key (hideInfo): nothing of the real game's next numbers is left in it. `turn`: another world each turn. */
export function copyStreams(s: Streams & { turn: number }): void {
  s.rng = mix32(s.rng, COPY, s.turn);
  s.key = mix32(s.rng, COPY, 1);
}
export function rollDie(s: Streams, gig: { id: number; owner: number; sides: number }): number {
  const n = s.rollN[gig.id] ?? 0;
  s.rollN[gig.id] = n + 1;
  return 1 + randInt({ rng: mix32(s.key, DICE, gig.id, n) }, gig.sides);
}
export type ShuffleKind = keyof typeof KIND;
export function shuffleFor<T>(s: Streams, p: number, kind: ShuffleKind, arr: T[]): T[] {
  const n = kind === 'order' ? s.orderN[p]++ : 0;
  return shuffleInPlace({ rng: mix32(s.key, KIND[kind], p, n) }, arr);
}
'''
V['v6']=V['v3']
TY={'v1':'  rngD: number;\n','v2':'  rngS: [number, number];\n  rngD: [number, number];\n','v3':'  key: number;\n  rollN: Record<number, number>;\n  orderN: [number, number];\n'}
TY['v6']=TY['v3']
def streams(v):
    b=v+'/src/engine/'
    s=open(b+'rng.ts',encoding='utf8',newline='').read()
    nl='\r\n' if '\r\n' in s else '\n'
    open(b+'rng.ts','a',encoding='utf8',newline='').write(V[v].replace('\n',nl))
    sub(b+'types.ts','export interface GameState {\n  rng: number;\n','export interface GameState {\n  rng: number;\n'+TY[v])
    e=b+'engine.ts'
    sub(e,"import { nextRandom, randInt, shuffleInPlace } from './rng';","import { newStreams, nextRandom, randInt, shuffleFor } from './rng';")
    sub(e,'      rng: seed,\n','      rng: seed,\n      ...newStreams(seed),\n')
    sub(e,'      shuffleInPlace(s, s.players[p].deck);\n      shuffleInPlace(s, s.players[p].legends);',"      shuffleFor(s, p, 'deck', s.players[p].deck);\n      shuffleFor(s, p, 'legends', s.players[p].legends);")
    sub(e,'shuffleInPlace(this.s, ps.deck);',"shuffleFor(this.s, p, 'mulligan', ps.deck);")
    g=b+'game/gigs.ts'
    sub(g,"import { randInt } from '../rng';","import { rollDie } from '../rng';")
    sub(g,'gig.value = 1 + randInt(game.s, gig.sides);','gig.value = rollDie(game.s, gig);')
    sub(g,'g.value = 1 + randInt(game.s, g.sides);','g.value = rollDie(game.s, g);')
    z=b+'game/zones.ts'
    sub(z,"import { shuffleInPlace } from '../rng';","import { shuffleFor } from '../rng';")
    sub(z,'shuffleInPlace(game.s, mine);',"shuffleFor(game.s, p, 'order', mine);")
    h=b+'scripts/helpers.ts'
    sub(h,"import { shuffleInPlace } from '../rng';","import { shuffleFor } from '../rng';")
    sub(h,'shuffleInPlace(g.s, [...rest])',"shuffleFor(g.s, p, 'order', [...rest])")
    h=b+'scripts/blue.ts'
    sub(h,"import { shuffleInPlace } from '../rng';","import { shuffleFor } from '../rng';")
    sub(h,'shuffleInPlace(g.s, rest);',"shuffleFor(g.s, p, 'order', rest);")
    a=v+'/src/ai/heuristic.ts'
    sub(a,"import { shuffleInPlace } from '../engine/rng';","import { copyStreams, shuffleInPlace } from '../engine/rng';")
    sub(a,'export function hideInfo(g: Game, viewer: PlayerId) {\n','export function hideInfo(g: Game, viewer: PlayerId) {\n  copyStreams(g.s);\n')
for v in ['v1','v2','v3','v6']: streams(v)
def app(a,t):
    open(a,'a',encoding='utf8',newline='').write(t)
def v4(v):
    a=v+'/src/ai/heuristic.ts'
    sub(a,'    this.rng = this.opts.seed;','    this.rng = hashSeed(this.opts.seed) >>> 0;')
    app(a,'''
/** murmur3's finalizer: neighbouring seeds get unrelated first draws */
function hashSeed(x: number): number {
  let h = x | 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return h ^ (h >>> 16);
}
''')
v4('v4')
def v5(v):
    a=v+'/src/ai/heuristic.ts'
    sub(a,'if (this.opts.noise) v += (this.rand() - 0.5) * this.opts.noise * 10;','if (this.opts.noise) v += (keyedNoise(this.opts.seed, g.s.turn, nth, JSON.stringify(a)) - 0.5) * this.opts.noise * 10;')
    sub(a,'    const scored: { i: number; v: number }[] = [];\n    if (passIdx','    if (this.keyTurn !== g.s.turn) {\n      this.keyTurn = g.s.turn;\n      this.keyN = 0;\n    }\n    const nth = this.keyN++;\n    const scored: { i: number; v: number }[] = [];\n    if (passIdx')
    sub(a,'  private rng: number;','  private rng: number;\n  private keyTurn = -1;\n  private keyN = 0;')
    app(a,'''
/** noise that depends only on the bot's seed, the turn, which decision of the turn it is, and the action */
function keyedNoise(seed: number, turn: number, nth: number, action: string): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(turn + 1, 0xc2b2ae35) ^ Math.imul(nth + 1, 0x27d4eb2f);
  for (let i = 0; i < action.length; i++) h = Math.imul(h ^ action.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
''')
v5('v5'); v5('v6')
