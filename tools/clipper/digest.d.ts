// Types of digest.js for the repository's tests; the extension does not read this.
export interface Digest {
  refuse?: string;
  url: string;
  title: string;
  text: string;
  headings: { level: number; text: string }[];
  links: { text: string; href: string }[];
  tables: { under: string; h: number; hidden: boolean; rows: { head: boolean; cells: string[]; parts?: string[][]; hrefs?: string[] }[] }[];
  rows: { under: string; h: number; cells: string[]; alts?: string[]; hrefs?: string[]; hidden?: boolean }[];
  images: string[];
  labels: string[];
  times: { datetime: string; text: string }[];
  meta: Record<string, string>;
  data: { id: string; type: string; value: unknown }[];
  html: string;
  cut: string[];
}
export function digestPage(limits: Record<string, number | string>, doc?: unknown, status?: number): Digest;
