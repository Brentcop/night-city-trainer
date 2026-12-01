// Types of sites.js for the repository's TypeScript (scripts/clips-run.ts and the tests); the extension does not read this.
export type PageKind = 'deck' | 'event' | 'standings' | 'report' | 'list' | 'other';
export interface ClipperSite {
  id: string;
  name: string;
  hosts: string[];
  subdomains: boolean;
  practice?: boolean;
  origins: string[];
  pages: { kind: PageKind; path: RegExp; inAddress?: boolean }[];
  collect: RegExp[];
  deny: RegExp[];
}
export const SITES: ClipperSite[];
