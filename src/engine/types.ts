// Core types for the Cyberpunk TCG engine.
// Rules reference: data/raw/official_comprehensive_rules.txt (cyberpunktcg.com, updated Oct 29 2026).

export type PlayerId = 0 | 1;
export type Color = 'Red' | 'Blue' | 'Green' | 'Yellow';
export type CardType = 'Unit' | 'Program' | 'Gear' | 'Legend';
export type Keyword = 'blocker' | 'adrenaline' | 'goSolo' | 'quick';
export type Zone = 'deck' | 'hand' | 'field' | 'legends' | 'eddies' | 'trash' | 'removed' | 'limbo';

export interface CardDef {
  id: string;
  name: string;
  subname: string | null;
  displayName: string;
  color: Color;
  type: CardType;
  cost: number | null;
  power: number | null;
  ram: number;
  rarity: string;
  tags: string[];
  text: string;
  keywords: Keyword[];
  sellable: boolean;
  set: string;
  number: string;
  image: string | null;
  eid?: string | null; // netdeck.gg external id (art lookup)
  url?: string | null; // official card page
  simStatus?: string;
  simNotes?: string | null;
}

export interface CardInst {
  uid: number;
  defId: string;
  owner: PlayerId;
  controller: PlayerId;
  zone: Zone;
  spent: boolean;
  faceUp: boolean;
  lag: boolean;
  gear: number[]; // uids of Gear equipped to this card
  host: number | null; // for Gear: uid it's equipped to
  enteredTurn: number; // global turn number it entered its current zone
  goSolo: boolean; // a Legend played to the field with Go Solo (a Legend played by paying its cost alone has false)
  known?: boolean; // face-down legend whose identity is known to its controller via an effect
  blank?: true; // a blank Eddie (game/zones.ts addBlankEddies): nobody has seen this card
}

export interface Gig {
  id: number;
  sides: number; // 4,6,8,10,12,20
  value: number;
  owner: PlayerId;
  controller: PlayerId | null; // null while in the owner's fixer area
}

export type ModUntil =
  | 'endOfTurn' // removed at end of the current turn
  | 'startOfTurn' // removed at start of `untilPlayer`'s next turn
  | 'attackEnd'
  | 'permanent';

/** How long a mod lasts. 'startOfTurn' names whose next turn ends it; without one it would never be removed. */
export type ModDuration = { until: Exclude<ModUntil, 'startOfTurn'>; untilPlayer?: undefined } | { until: 'startOfTurn'; untilPlayer: PlayerId };

/**
 * Plain-data filter of a player-level 'costMod' mod (state stays cloneable, so never a function); see costModMatches.
 * No kind = the 'play' cost only.
 */
export interface CostModFilter {
  kind?: 'play' | 'goSolo';
  uid?: number;
  type?: CardType;
  tag?: string;
  color?: Color;
}

/** Script-defined payload of a delayed trigger (Game.addDelayed), read back by the card's own `delayed` handler. */
export type DelayedData = Record<string, any>;

/** What each kind of mod carries. `target` is a card uid, `player` a player-wide mod's player. */
export interface ModKinds {
  /** +amount power (value: an optional script key, so a script can tell its own mods apart) */
  power: { target: number; amount: number; value?: string };
  keyword: { target: number; value: Keyword };
  /** a delayed trigger: SCRIPTS[defId].delayed[event] runs the next time `event` happens */
  delayed: { player: PlayerId; value: { defId: string; event: EventName; data: DelayedData } };
  cantAttack: { target: number };
  cantReady: { target: number };
  mustAttack: { target: number };
  /** may attack a ready Unit; 'once' is used up when it declares the attack */
  attackReady: { target: number; value?: 'once' };
  /** a Unit with Lag may attack anyway: Units, Gigs or either */
  lagAttack: { target: number; value: 'units' | 'gigs' | 'any' };
  noFightDefeat: { target: number };
  /** on one Unit, or (no target) every Unit of `player` */
  noDefeatOpp: { target: number; player?: PlayerId } | { target?: undefined; player: PlayerId };
  /** +amount Gigs stolen by the target */
  stealMod: { target: number; amount: number };
  /** `player`'s Gigs can't be stolen when their value is greater ('gt') or lower ('lt') than the actor's power */
  stealBan: { player: PlayerId; value: { cmp: 'gt' | 'lt'; legendsOnly?: boolean } };
  /** +amount play cost for `player`'s cards matching the filter */
  costMod: { player: PlayerId; amount: number; value?: CostModFilter };
  /** Afterparty-style "your next Program this turn costs −amount" (read by the creating card's script) */
  altNextProgram: { player: PlayerId; amount: number };
}
export type ModKind = keyof ModKinds;

interface ModCommon {
  id: number;
  source?: number; // uid that created it
  turn: number; // turn created
  // Every kind may be asked for these, so each is optional on the kinds that don't use it.
  target?: number;
  player?: PlayerId;
  amount?: number;
}

type ModOfKind<K extends ModKind> = K extends ModKind ? { kind: K } & ModKinds[K] & ModCommon & ModDuration : never;

/** A modifier on a card or a player: a discriminated union on `kind`. Plain data only (bots structuredClone state). */
export type Mod = ModOfKind<ModKind>;
/** The mods of one kind. */
export type ModOf<K extends ModKind> = Extract<Mod, { kind: K }>;
export type DelayedMod = ModOf<'delayed'>;
/** A mod as created (Game.addMod assigns id and turn). */
export type NewMod = Mod extends infer M ? (M extends Mod ? Omit<M, 'id' | 'turn'> : never) : never;

export interface PlayerState {
  id: PlayerId;
  name: string;
  /** listFingerprint of the deck played (Legends + main deck), set by Game.create; bots key card impact by it */
  listId?: string;
  deck: number[]; // index 0 = top
  hand: number[];
  field: number[];
  legends: number[];
  eddies: number[];
  trash: number[]; // last = top
  removed: number[];
  fixer: number[]; // gig ids
  gigs: number[]; // gig ids controlled
  sideboard: string[];
  /**
   * The cards in this player's hand that both players know (REVIEW_2026-11-25 C5): a card that came into the hand from a
   * public zone (the field, the trash, a card being played) or was revealed on its way from the deck (a tutor that says
   * "reveal", Fool on the Hill, Sasha's attack). In the order they became known; a card leaves the list when it leaves the
   * hand. Absent until the first such card (so a game where none comes into a hand keeps the state, and the stateHash, it
   * had before SIM_VERSION 13), and removed again when it empties. `hideInfo` (src/ai/heuristic.ts) keeps these in the
   * rival's hand and re-deals only the rest (SIM_VERSION 13). The online view (src/net/view.ts) does not carry it.
   */
  shown?: number[];
}

export interface AttackState {
  attacker: number;
  attackerPlayer: PlayerId;
  targetUnit: number | null;
  targetGigs: PlayerId | null;
  step: 'declare' | 'react' | 'fight' | 'steal' | 'done';
  ended: boolean;
  /** The attacker was allowed to attack a ready Unit when it declared this attack (e.g. a one-shot permission, used up
   *  at declaration), so a Unit target that is or becomes ready stays a valid target (9.21.3). */
  readyTargetOk?: boolean;
}

export interface LogEntry {
  turn: number;
  player: PlayerId | null;
  text: string;
}

export interface Stats {
  attacks: number[];
  gigsStolen: number[];
  unitsDefeated: number[];
  cardsPlayed: number[];
  sold: number[];
  calls: number[];
}

export interface GameState {
  rng: number;
  turn: number; // global turn counter, starts at 1
  active: PlayerId;
  first: PlayerId;
  phase: 'setup' | 'start' | 'main' | 'end' | 'over';
  players: [PlayerState, PlayerState];
  cards: Record<number, CardInst>;
  gigs: Record<number, Gig>;
  mods: Mod[];
  attack: AttackState | null;
  winner: PlayerId | 'tie' | null;
  winReason: string;
  overtime: boolean;
  emptyFixerStreak: number;
  nextUid: number;
  nextModId: number;
  once: Record<string, number>; // key -> turn used (once-per-turn bookkeeping)
  counters: Record<string, number>; // misc per-game counters
  /** This turn's plays, attacks, defeats and steals, in order (cleared at the start of every turn). */
  turnEvents?: TurnEvent[];
  log: LogEntry[];
  stats: Stats;
  maxTurns: number;
  /** Blank Eddies still to come at the start of each player's first turn (GameOptions.blankEddies); else absent. */
  blankEddies?: 'firstTurn';
  /** Opt-in telemetry for analysis (GameOptions.trace). */
  trace?: TraceEvent[];
}

/** One entry of the per-turn history used by "the first time ... each turn" effects. */
export interface TurnEvent {
  k: 'play' | 'attack' | 'defeat' | 'steal';
  p: PlayerId; // player who played / attacked / stole; for 'defeat', the defeated card's controller
  uid: number; // card played / attacker / card defeated / steal actor
  defId: string;
  type?: CardType; // 'play': the type it was played as (a Legend played to the field is played as a Unit)
  /** 'play' of a Legend from the Legends area: with Go Solo, or by paying its cost alone (4.5). Absent for other plays. */
  via?: LegendPlay;
  /** 'steal': the stolen Gig's value and the stealing card's power when it stole (for "steals a Gig with value less than its power") */
  value?: number;
  power?: number;
}

/** How a Legend was played from the Legends area to the field: Go Solo (11.29), or by paying its cost (4.5). */
export type LegendPlay = 'goSolo' | 'legend';

/** 'solo': a Legend played with Go Solo; 'legend': a Legend played to the field by paying its cost (4.5). */
export type TraceKind = 'open' | 'mulligan' | 'draw' | 'play' | 'sell' | 'call' | 'solo' | 'legend' | 'attack' | 'steal' | 'defeated' | 'turnEnd' | 'activate';
export interface TraceEvent {
  t: number; // turn
  p: PlayerId;
  k: TraceKind;
  id?: string; // card def id
  x?: string | number; // extra: attack target 'gigs'|'unit', gig counts 'a-b', etc.
}

// ---------- Actions & decisions ----------

export type Action =
  | { type: 'pass' }
  | { type: 'sell'; uid: number }
  | { type: 'call'; uid: number }
  | { type: 'play'; uid: number }
  | { type: 'goSolo'; uid: number }
  /** play a face-up Legend with a cost from the Legends area to the field by paying that cost, without Go Solo (4.5) */
  | { type: 'playLegend'; uid: number }
  | { type: 'activate'; uid: number; host: number; index: number }
  | { type: 'attack'; uid: number; targetUnit: number | null; targetGigs: PlayerId | null };

export type Reaction =
  | { type: 'endReact' }
  | { type: 'call'; uid: number }
  | { type: 'block'; uid: number }
  | { type: 'play'; uid: number }
  | { type: 'activate'; uid: number; host: number; index: number };

export type Intent = 'harm' | 'help' | 'neutral';

export interface Opt {
  label: string;
  uid?: number;
  gig?: number;
  n?: number;
  key?: string;
  action?: Action | Reaction;
}

export type DecisionKind =
  | 'action'
  | 'reaction'
  | 'mulligan'
  | 'unit'
  | 'card'
  | 'gig'
  | 'gigValue'
  | 'number'
  | 'mode'
  | 'yesno'
  | 'steal'
  | 'legend'
  | 'cardType'
  /** which source pays one €$ of a cost (only asked of agents with `choosesPayment`) */
  | 'pay'
  /** which of your own pending effects resolves next (rule 10.12; only asked of agents with `choosesOrder`) */
  | 'order';

export interface Decision {
  player: PlayerId;
  kind: DecisionKind;
  prompt: string;
  options: Opt[];
  min: number;
  max: number;
  source?: number; // uid of the card asking
  intent?: Intent;
  tag?: string; // free-form hint for bots, e.g. 'discard', 'bottomdeck', 'steal'
}

export interface Agent {
  name: string;
  /**
   * Opt in to choosing payment sources: when set, Game.pay asks a 'pay' decision for each €$ whenever the choice is
   * real. When unset (all bots), the engine picks the sources itself (Eddies first, then Legends) and asks nothing.
   */
  choosesPayment?: boolean;
  /**
   * Opt in to ordering your own pending effects (rule 10.12): when set, Game.resolvePending asks an 'order' decision
   * whenever 2+ of your pending effects would each do something now. When unset (all bots), your effects resolve in
   * the order they became pending (first in, first out) and nothing is asked: that is the bots' ordering policy.
   */
  choosesOrder?: boolean;
  /**
   * Opt in to ending your own turn by hand: when set, a main phase whose only legal action is to pass (end the turn)
   * asks the ordinary 'action' decision with that one option instead of ending the turn by itself. Nothing else that
   * has a single option starts asking. When unset (all bots), the turn ends at once, as before.
   */
  confirmsEndTurn?: boolean;
  decide(g: import('./engine').Game, d: Decision): Promise<number[]>;
}

// ---------- Card scripts ----------

export interface EventMap {
  spent: { uid: number; cause: 'attack' | 'pay' | 'ability' | 'effect' | 'block' };
  attack: { attacker: number; targetUnit: number | null; targetGigs: PlayerId | null; seq?: number };
  steal: { actor: number; gig: number; player: PlayerId; value: number; seq?: number };
  fight: { uid: number; opp: number; result: 'win' | 'lose'; power?: number; oppPower?: number };
  unitDefeated: DefeatInfo;
  cardPlayed: { uid: number; player: PlayerId; type: CardType; seq?: number; via?: LegendPlay };
  blockerUsed: { uid: number };
  gigRolled: { gig: number; player: PlayerId; fromFixer: boolean };
  gigChanged: { gig: number; by: PlayerId; kind: 'adjust' | 'swap' | 'set' };
  legendCalled: { uid: number; player: PlayerId };
  /** spent: uids of cards in play that were spent when the end of turn began (for "if this Unit is spent" triggers). */
  turnEnd: { player: PlayerId; spent?: number[] };
  turnStart: { player: PlayerId };
}
export type EventName = keyof EventMap;

export interface DefeatInfo {
  uid: number;
  defId: string;
  controller: PlayerId;
  owner: PlayerId;
  gear: number[]; // gear that was equipped (now in trash)
  wasEquipped: boolean;
  inFight: boolean;
  by: number | null;
  power: number;
  tags: string[];
  goSolo: boolean;
  seq?: number; // index in GameState.turnEvents
}

export interface Ability {
  label: string;
  eddies?: number; // €$ part of activation cost
  spend?: boolean; // {Spend} — spend the host
  quick?: boolean; // usable as a reaction
  discard?: number; // additional cost: discard N
  can?: (g: import('./engine').Game, self: CardInst, host: CardInst) => boolean;
  run: (g: import('./engine').Game, self: CardInst, host: CardInst, paid: { discarded: number[] }) => Promise<void>;
}

type G = import('./engine').Game;

export interface CardScript {
  /** Unit {Play}, Program resolution, Gear top-text "when played" */
  play?: (g: G, self: CardInst) => Promise<void>;
  /** Extra playability check (beyond cost). */
  canPlay?: (g: G, self: CardInst, p: PlayerId) => boolean;
  /** Delta to this card's own play cost (e.g. "-1 €$ for each ..."). Return negative for discounts. */
  selfCost?: (g: G, self: CardInst, p: PlayerId) => number;
  /** Override cost entirely (e.g. Nocturne: "play for 1 €$ if fixer empty"). */
  altCost?: (g: G, self: CardInst, p: PlayerId) => number | null;
  /** Legend {Call} */
  call?: (g: G, self: CardInst) => Promise<void>;
  /** {Attack} trigger. For Gear, host is the attacking unit. */
  attack?: (g: G, self: CardInst, host: CardInst) => Promise<void>;
  /** {Defeated} trigger (self = card defeated, or its gear's bottom text). */
  defeated?: (g: G, self: CardInst, info: DefeatInfo) => Promise<void>;
  abilities?: Ability[];
  /** Event triggers while this card's text is active. */
  on?: { [K in EventName]?: (g: G, self: CardInst, host: CardInst, ev: EventMap[K]) => Promise<void> | void };
  /** Persistent: power contribution to `target` (any card in play). */
  power?: (g: G, self: CardInst, host: CardInst, target: CardInst) => number;
  /** Persistent: keywords granted to `target`. */
  keywords?: (g: G, self: CardInst, host: CardInst, target: CardInst) => Keyword[];
  /** Persistent: return true to forbid attacker attacking (target null = check "can attack at all"). */
  attackBan?: (g: G, self: CardInst, host: CardInst, attacker: CardInst, target: AttackTargetRef | null) => boolean;
  /** Persistent: return true to allow an otherwise-illegal attack target. */
  attackAllow?: (g: G, self: CardInst, host: CardInst, attacker: CardInst, target: AttackTargetRef) => boolean;
  /** Persistent: delta to another card's play cost / go-solo cost. */
  costMod?: (g: G, self: CardInst, host: CardInst, card: CardInst, p: PlayerId, kind: 'play' | 'goSolo') => number;
  /** Persistent: delta to number of gigs the attacker steals. */
  stealMod?: (g: G, self: CardInst, host: CardInst, attacker: CardInst) => number;
  /** Persistent: true if `attacker` can't steal `gig`. */
  stealBan?: (g: G, self: CardInst, host: CardInst, attacker: CardInst, gig: Gig) => boolean;
  /** Called when a friendly gig would be stolen (after selection). Return true to prevent. */
  preventSteal?: (g: G, self: CardInst, host: CardInst, attacker: CardInst, gig: Gig) => Promise<boolean>;
  /**
   * Replacement: a card would be defeated. Return true if replaced (defeat doesn't happen).
   * Mandatory replacements apply before optional ones (10.28); set optionalReplacement on "you may" replacements.
   */
  replaceDefeat?: (g: G, self: CardInst, host: CardInst, victim: CardInst, inFight: boolean) => Promise<boolean>;
  optionalReplacement?: boolean;
  /** Persistent: the €$ cost of player p's normal Call action (lowest of all hooks; default 1). */
  callCost?: (g: G, self: CardInst, host: CardInst, p: PlayerId) => number | null;
  /** Fight outcome override for host: 'win' | 'lose' | null. */
  fightOverride?: (g: G, self: CardInst, host: CardInst, opp: CardInst) => 'win' | 'lose' | null;
  /** Can this Unit be blocked? return true to make unblockable */
  unblockable?: (g: G, self: CardInst, host: CardInst, attacker: CardInst) => boolean;
  /**
   * Delayed triggers created by this card (usually a Program) via g.addDelayed(self, event, data, until).
   * The handler runs when the event fires; return true to consume (remove) the delayed trigger.
   */
  delayed?: { [K in EventName]?: (g: G, mod: DelayedMod, ev: EventMap[K]) => Promise<boolean | void> | boolean | void };
  /** Mark scripts that are not fully implemented. */
  partial?: string;
}

export interface AttackTargetRef {
  unit: number | null;
  gigs: PlayerId | null;
}

export interface DeckList {
  name: string;
  legends: string[]; // card def ids
  main: string[]; // card def ids, with repeats
  sideboard: string[];
  source?: string;
  notes?: string;
}
