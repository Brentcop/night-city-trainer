// No dead exports (REVIEW_2026-12-07-code, "To apply now" item 5). An export under src/, scripts/ or tools/ that no file
// imports (src, scripts, tools, tests or a root config) and that its own file never uses is dead code: delete it, or,
// if it must stay (a public seam kept on purpose), add it to KEEP with the reason. 27 were removed on 2026-12-07.
//
// How: every file is parsed with the TypeScript parser (no type check, a few seconds); an import counts the names it
// takes, and `import * as`, `export * from`, `import('…')` and `new URL('…', import.meta.url)` count every export of
// the file. An export also used inside its own file is not dead (only its `export` keyword is unneeded) and is not
// checked here.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { ROOT } from './importGraph';

/** `file#name` kept on purpose, with the reason. Empty since 2026-12-07. */
const KEEP: Record<string, string> = {};

const DIRS = ['src', 'scripts', 'tools', 'tests'];
const SKIP = [/^tools\/clipper\//, /^scripts\/archive\//];
const CHECKED = /^(src|scripts|tools)\//;
const EXTS = ['', '.ts', '.tsx', '.mts', '.js', '.mjs', '/index.ts', '/index.tsx'];

function walk(dir: string): string[] {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((e) => {
    const r = `${dir}/${e.name}`;
    if (SKIP.some((s) => s.test(`${r}/`) || s.test(r))) return [];
    if (e.isDirectory()) return walk(r);
    return /\.(ts|tsx|mts)$/.test(e.name) && !e.name.endsWith('.d.ts') ? [r] : [];
  });
}

type Exported = { name: string; line: number };
type Info = { text: string; exports: Exported[]; reexports: { from: string; names: Map<string, string> | '*' }[] };

function deadExports(): string[] {
  const files = [...DIRS.flatMap(walk), ...fs.readdirSync(ROOT).filter((f) => /\.(ts|mts)$/.test(f))];
  const known = new Set(files);
  const resolve = (from: string, spec: string): string | null => {
    if (!spec.startsWith('.')) return null;
    const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec.replace(/\?.*$/, '')));
    for (const e of EXTS) {
      if (known.has(base + e)) return base + e;
      if ((base + e).endsWith('.js') && known.has((base + e).replace(/\.js$/, '.ts'))) return (base + e).replace(/\.js$/, '.ts');
    }
    return null;
  };
  const infos = new Map<string, Info>();
  const uses: { target: string; names: string[] | '*'; by: string }[] = [];
  for (const f of files) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const sf = ts.createSourceFile(f, text, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const info: Info = { text, exports: [], reexports: [] };
    const line = (n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
    for (const st of sf.statements) {
      if (ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier)) {
        const t = resolve(f, st.moduleSpecifier.text);
        const c = st.importClause;
        if (!t || !c) continue;
        if (c.namedBindings && ts.isNamespaceImport(c.namedBindings)) uses.push({ target: t, names: '*', by: f });
        else {
          const names = c.name ? ['default'] : [];
          if (c.namedBindings) for (const e of c.namedBindings.elements) names.push((e.propertyName ?? e.name).text);
          uses.push({ target: t, names, by: f });
        }
      } else if (ts.isExportDeclaration(st)) {
        if (st.moduleSpecifier && ts.isStringLiteral(st.moduleSpecifier)) {
          const t = resolve(f, st.moduleSpecifier.text);
          if (!t) continue;
          if (st.exportClause && ts.isNamedExports(st.exportClause)) {
            const m = new Map<string, string>();
            for (const e of st.exportClause.elements) m.set(e.name.text, (e.propertyName ?? e.name).text);
            info.reexports.push({ from: t, names: m });
          } else info.reexports.push({ from: t, names: '*' });
        } else if (st.exportClause && ts.isNamedExports(st.exportClause)) {
          for (const e of st.exportClause.elements) info.exports.push({ name: e.name.text, line: line(e) });
        }
      } else if (ts.isExportAssignment(st)) {
        info.exports.push({ name: 'default', line: line(st) });
      } else if (ts.canHaveModifiers(st) && ts.getModifiers(st)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
        const isDefault = ts.getModifiers(st)!.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword);
        if (ts.isVariableStatement(st)) {
          for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name)) info.exports.push({ name: d.name.text, line: line(d) });
        } else {
          const nm = (st as unknown as { name?: ts.Identifier }).name?.text;
          info.exports.push({ name: isDefault ? 'default' : (nm ?? '?'), line: line(st) });
        }
      }
    }
    const visit = (n: ts.Node) => {
      const arg = (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) || (ts.isNewExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'URL') ? n.arguments?.[0] : undefined;
      if (arg && ts.isStringLiteral(arg)) {
        const t = resolve(f, arg.text);
        if (t) uses.push({ target: t, names: '*', by: f });
      }
      if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) && ts.isStringLiteral(n.argument.literal)) {
        const t = resolve(f, n.argument.literal.text);
        if (t) uses.push({ target: t, names: n.qualifier && ts.isIdentifier(n.qualifier) ? [n.qualifier.text] : '*', by: f });
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
    infos.set(f, info);
  }
  // a name used from a file counts in that file, and through its re-exports in the file it comes from
  const used = new Set<string>();
  const mark = (target: string, name: string, by: string, seen = new Set<string>()) => {
    const key = `${target}#${name}`;
    if (seen.has(key)) return;
    seen.add(key);
    const info = infos.get(target);
    if (!info) return;
    if (by !== target) used.add(key);
    for (const r of info.reexports) {
      if (r.names === '*') {
        if (name !== 'default') mark(r.from, name, by, seen);
      } else if (r.names.has(name)) mark(r.from, r.names.get(name)!, by, seen);
    }
  };
  const allNames = (f: string, seen = new Set<string>()): string[] => {
    if (seen.has(f)) return [];
    seen.add(f);
    const info = infos.get(f);
    if (!info) return [];
    return [...info.exports.map((e) => e.name), ...info.reexports.flatMap((r) => (r.names === '*' ? allNames(r.from, seen).filter((n) => n !== 'default') : [...r.names.keys()]))];
  };
  for (const u of uses) for (const n of u.names === '*' ? allNames(u.target) : u.names) mark(u.target, n, u.by);
  const dead: string[] = [];
  for (const [f, info] of infos) {
    if (!CHECKED.test(f)) continue;
    for (const e of info.exports) {
      const key = `${f}#${e.name}`;
      if (used.has(key) || key in KEEP) continue;
      const own = info.text.match(new RegExp(`\\b${e.name.replace(/\$/g, '\\$')}\\b`, 'g'))?.length ?? 0;
      if (own <= 1) dead.push(`${f}:${e.line} ${e.name}`);
    }
  }
  return dead.sort();
}

describe('exports', () => {
  it('every export under src, scripts and tools is imported somewhere or used in its own file', () => {
    expect(deadExports()).toEqual([]);
  }, 60_000);

  it('KEEP names only exports that exist', () => {
    for (const key of Object.keys(KEEP)) {
      const [file, name] = key.split('#') as [string, string];
      expect(fs.readFileSync(path.join(ROOT, file), 'utf8')).toMatch(new RegExp(`export[^\\n]*\\b${name}\\b`));
    }
  });
});
