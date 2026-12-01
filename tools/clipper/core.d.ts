// Types of core.js for the repository's TypeScript (scripts/clips-run.ts and the tests); the extension does not read this.
import type { ClipperSite, PageKind } from './sites.js';

export const CLIP_KIND: 'nct-clip';
export const CLIP_SCHEMA: 1;
export const CLIPPER_VERSION: string;
export const CLIP_DIR: string;
export const LIMITS: Record<string, number>;
export const SECRET: string;
export interface PageLink {
  kind: PageKind;
  key: string;
  href: string;
  text: string;
  inAddress: boolean;
}
export function pathOf(url: string): string;
export function siteOf(url: string, sites?: ClipperSite[]): ClipperSite | null;
export function denied(site: ClipperSite, url: string): boolean;
export function kindOf(site: ClipperSite, url: string): PageKind;
export function inAddress(site: ClipperSite, url: string): boolean;
export function collectable(site: ClipperSite, url: string): boolean;
export function refusal(url: string | undefined, sites?: ClipperSite[]): string;
export function cleanUrl(url: string): string;
export function pageKey(url: string): string;
export function slugOf(url: string): string;
export function stampOf(d: Date): string;
export function dayOf(d: Date): string;
export function fileOf(site: ClipperSite, url: string, when: Date): string;
export function buildClip(site: ClipperSite, page: unknown, o: { when: Date; how: string; settled?: boolean; limits?: Record<string, number> }): Record<string, unknown>;
export function interesting(site: ClipperSite, url: string, links: { text?: string; href: string }[], sites?: ClipperSite[]): PageLink[];
export function chooseNext(o: { kind: PageKind; here: string; links: PageLink[]; list?: PageLink[]; saved: ReadonlySet<string>; opened?: string[] }): PageLink | null;
export function addSaved(record: Record<string, string>, key: string, at: string, most?: number): Record<string, string>;
export function savedOn(record: Record<string, string>, day: string): number;
