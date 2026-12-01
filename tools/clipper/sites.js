// The sites the clipper knows: one entry each, read by the extension and by `npm run clips` (scripts/clips-run.ts). To add
// a site, add an entry here and its address to "optional_host_permissions" in manifest.json (only collect mode needs it).
//
// Every pattern is tested on the path as a server would read it (core.js pathOf): percent-escapes undone, repeated
// slashes as one, lower case, no slash at the end.
//   id        the folder its clips go to (letters, digits, dashes)
//   hosts     its host names; `subdomains: true` takes every host under them too
//   origins   what "Collect while I browse" asks permission for (the same strings as in manifest.json); [] = no collect mode
//   pages     what kind of page a path is, first match wins: deck, event, standings, report, list. Links of these kinds
//             are shown in the popup; any other page is "other". `inAddress: true`: the page's link says all the page does,
//             so it needs no visit
//   collect   the only paths collect mode saves (the Save button saves any page of the site that is not denied)
//   deny      paths never saved or opened, beside COMMON_DENY in core.js (login, account, settings, profile, ... pages)

export const SITES = [
  {
    // The page kinds below are from general knowledge of the site, not from a page anyone here has read: check them
    // against the first real clips.
    id: 'melee',
    name: 'melee.gg',
    hosts: ['melee.gg'],
    subdomains: true,
    origins: ['https://melee.gg/*', 'https://*.melee.gg/*'],
    pages: [
      { kind: 'deck', path: /^\/decklists?\/(?:view\/)?[^/]+$/ },
      { kind: 'standings', path: /^\/(?:tournament|hub)\/.*standings/ },
      { kind: 'report', path: /^\/(?:tournament|hub)\/.*(?:metagame|breakdown)/ },
      { kind: 'event', path: /^\/(?:tournament|hub)\/view\/[^/]+$/ },
      { kind: 'list', path: /^\/(?:tournament|tournaments|hub)(?:\/index)?$/ },
    ],
    collect: [/^\/decklists?\/(?:view\/)?[^/]+$/, /^\/(?:tournament|hub)\/view\/[^/]+$/, /^\/(?:tournament|hub)\/.*(?:standings|metagame|breakdown)/],
    deny: [],
  },
  {
    id: 'choom',
    name: 'choom.gg',
    hosts: ['choom.gg', 'www.choom.gg'],
    subdomains: false,
    origins: ['https://choom.gg/*'],
    pages: [
      { kind: 'deck', path: /^\/decks\/[0-9a-f]{8}-[0-9a-f-]{27}$/ },
      { kind: 'deck', path: /^\/events\/tournaments\/[^/]+\/decklists\/[^/]+$/ },
      { kind: 'list', path: /^\/events\/tournaments(?:\/leaderboard)?$/ },
      { kind: 'event', path: /^\/events\/tournaments\/[^/]+$/ },
      { kind: 'report', path: /^\/meta(?:\/[^/]+)?$/ },
      { kind: 'list', path: /^\/decks$/ },
    ],
    collect: [/^\/decks\/[0-9a-f]{8}-[0-9a-f-]{27}$/, /^\/events\/tournaments\/[^/]+(?:\/decklists\/[^/]+)?$/, /^\/meta(?:\/[^/]+)?$/],
    deny: [/^\/admin/, /^\/api(?:\/|$)/],
  },
  {
    id: 'sim',
    name: 'cyberpunk-tcg-sim.online',
    hosts: ['cyberpunk-tcg-sim.online', 'www.cyberpunk-tcg-sim.online'],
    subdomains: false,
    origins: ['https://cyberpunk-tcg-sim.online/*'],
    pages: [
      { kind: 'deck', path: /^\/deck-builder$/, inAddress: true },
      { kind: 'report', path: /^\/meta\/[^/]+$/ },
      { kind: 'list', path: /^\/meta$/ },
    ],
    collect: [/^\/meta(?:\/[^/]+)?$/],
    deny: [/^\/api(?:\/|$)/, /^\/dashboard/, /^\/metrics/],
  },
  {
    // The extension's own invented test pages (tools/clipper/test/), served from this computer. `npm run clips` keeps
    // clips of it out of the data.
    id: 'practice',
    name: 'the clipper’s test pages',
    hosts: ['localhost', '127.0.0.1'],
    subdomains: false,
    practice: true,
    origins: [],
    pages: [
      { kind: 'event', path: /\/test\/event\.html$/ },
      { kind: 'deck', path: /\/test\/deck[a-z0-9-]*\.html$/ },
    ],
    collect: [],
    deny: [/^(?!.*\/test\/[a-z0-9-]+\.html$)/],
  },
];
