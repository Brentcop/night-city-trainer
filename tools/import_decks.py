#!/usr/bin/env python3
"""Collect Cyberpunk TCG deck lists from shared links into one JSON file.

Usage:
  python tools/import_decks.py LINK [LINK ...] [--out FILE] [--limit N] [--per-event N] [--events N] [--delay SECONDS] [--force]
  python tools/import_decks.py --from-file links.txt [--out FILE] ...
  python tools/import_decks.py --list LINK [LINK ...]     (print the deck links it would read; nothing is written)

It reads public pages on two sites only, choom.gg and cyberpunk-tcg-sim.online:
  - a deck-builder link of cyberpunk-tcg-sim.online carries its list in the address, so it is read without a request;
  - a choom.gg deck page (https://choom.gg/decks/<id>) is fetched and read;
  - a choom.gg tournament page (https://choom.gg/events/tournaments/<name>) gives its players' lists, best placed first,
    up to --per-event (8 by default): a finished tournament in the constructed format only, and only players with a final
    rank and a public list. One player's list (.../decklists/<id>) can be given too;
  - the tournament list (https://choom.gg/events/tournaments) gives its tournaments in page order, each read as above, at
    most --events of them in a run (6 by default);
  - any other page on the two sites is fetched and searched for deck links, which are then read in page order,
    without repeats, up to --limit decks per page. choom.gg builds /decks and /meta in the browser from /api/, which it
    asks automated readers to stay out of, so those two pages give no deck: paste a deck's own link instead.

It is polite on purpose: one request at a time, at least --delay seconds apart (2 by default, never under 1, never
faster than a site's Crawl-delay), a 30-second timeout, one retry, at most 60 pages in one run, and it stops at once if
a site answers 403 or 429 or with a bot check. Before its first request to a host in a run it reads that host's
robots.txt (tools/robots.py, RFC 9309) and never asks for an address the rules keep it out of; a robots file it cannot
read, or one for cyberpunk-tcg-sim.online that is not what a person accepted, stops the run before any page is read
(exit code 3). It also never asks for the paths the two sites' robots rules kept out when they were read on 2026-11-18
(a second belt), follows no link off the two sites, runs nothing it downloads, and writes nothing but the output file
(deck-import.json by default; an existing file is replaced only with --force).

Exit codes: 0 read, 1 stopped by a 403, 429 or bot check, or nothing read, 2 a bad command line or an existing output
file, 3 stopped by a site's robots rules.

Load the output on the site's admin page (#/admin, "Import decks"), or write library deck files from it with
  npx tsx scripts/import-links.ts deck-import.json
The script knows nothing about the trainer's card ids: it records each card as the site wrote it (an id, a short code
or a name) and the trainer matches them. Python 3.9 or later, standard library only.
"""

import argparse
import html
import json
import os
import posixpath
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import robots as robots_rules  # noqa: E402  (tools/robots.py, beside this file)

KIND = "nct-deck-import"
SCHEMA = 1

CHOOM = "choom.gg"
SIM = "cyberpunk-tcg-sim.online"
HOSTS = {"choom.gg": CHOOM, "www.choom.gg": CHOOM, "cyberpunk-tcg-sim.online": SIM, "www.cyberpunk-tcg-sim.online": SIM}

# A plain name for the requests: it says what reads the page and nothing about who runs it.
USER_AGENT = "deck-import-script/1.0"
DEFAULT_OUT = "deck-import.json"
DEFAULT_LIMIT = 20
MAX_LIMIT = 60
DEFAULT_DELAY = 2.0
MIN_DELAY = 1.0
MAX_PAGES = 60
# a tournament's best placed lists, and the tournaments of a list page read in one run: 6 tournaments of 8 lists are 55
# pages with the list page, inside MAX_PAGES
DEFAULT_PER_EVENT = 8
MAX_PER_EVENT = 60
DEFAULT_EVENTS = 6
MAX_EVENTS = 20
TIMEOUT = 30
MAX_BYTES = 5_000_000
MAX_COUNT = 50
# the most card entries read in one part of a deck, and the longest texts kept (IMPORT_LIMITS in src/lib/deckImport.ts)
MAX_REFS = 60
MAX_NAME, MAX_AUTHOR, MAX_TITLE, MAX_PLACEMENT, MAX_REF = 80, 60, 160, 40, 120
# signs of a bot check served instead of a page (a Cloudflare interstitial); such a page stops the run
CHALLENGE_MARKS = ("_cf_chl_opt", "cf-browser-verification", "/cdn-cgi/challenge-platform/h/", "<title>Just a moment...</title>", "<title>Attention Required! | Cloudflare</title>")

UUID = r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
DECK_PAGE = re.compile(r"^/decks/(" + UUID + r")/?$")
# choom.gg's tournaments: the list, one tournament, and one player's list in it (the id is the player's, not a deck's)
TOURNAMENT_LIST = re.compile(r"^/events/tournaments/?$")
TOURNAMENT = re.compile(r"^/events/tournaments/([a-z0-9][a-z0-9-]{0,119})/?$")
DECKLIST = re.compile(r"^/events/tournaments/([a-z0-9][a-z0-9-]{0,119})/decklists/(" + UUID + r")/?$")
# pages beside the tournaments that are not one
NOT_TOURNAMENTS = ("leaderboard", "organizer")
# the labels on the list's cards that say a tournament is not finished (others are read, and their page decides)
NOT_FINISHED = {"live", "upcoming", "cancelled"}
# choom.gg pages whose decks are fetched by the browser from /api/, so their HTML holds none (checked 2026-12-01)
BUILT_IN_BROWSER = re.compile(r"^/(?:decks|meta)/?$")
# a compact card code: the set's first letter, the print number in base 36, and a letter suffix such as "-a" (005a)
CODE = r"[a-z][0-9a-z]{1,4}(?:-[a-z]{1,2})?"
PLACEMENT = re.compile(r"\(([^()]{1,40})\)\s*$")
PLAYER_EVENT = re.compile(r"^(.{1,60}?) - (.+)$")


class Refused(Exception):
    """A link this script will not read, with the reason as one sentence."""


class Stop(Exception):
    """The site asked us to stop (403 or 429): the run ends here."""


class RulesStop(Stop):
    """The host's robots file stops the run before any page is read there (exit code 3): it could not be read, it is
    not what a person accepted (tools/robots.py, ACCEPTED), or it asks for more than this script does."""


class FetchFailed(Exception):
    """A page could not be read, even after one retry."""


class PageCap(FetchFailed):
    """This run has read as many pages as one run reads."""


# ---------------------------------------------------------------- links


def site_of(url):
    """The site a link is on, or raise Refused with the reason."""
    try:
        parts = urllib.parse.urlsplit(url.strip())
    except ValueError:
        raise Refused("This is not a link.")
    if parts.scheme not in ("http", "https") or not parts.netloc:
        raise Refused("This is not a web link (it should start with https://).")
    host = (parts.hostname or "").lower()
    site = HOSTS.get(host)
    if site is None:
        raise Refused("This script reads only choom.gg and cyberpunk-tcg-sim.online, not " + (host or "this address") + ".")
    # compared the way a server would read the path: percent-escapes undone, repeated slashes as one, "." and ".."
    # steps taken, any letter case
    path = posixpath.normpath(re.sub(r"/+", "/", "/" + urllib.parse.unquote(parts.path))).lower()
    if site == CHOOM and (path == "/api" or path.startswith("/api/") or path.startswith("/admin")):
        raise Refused("choom.gg asks automated readers to stay out of /api/ and /admin, so this script never reads them.")
    # cyberpunk-tcg-sim.online's robots rules for every reader, as read on 2026-11-18
    if site == SIM and (path == "/api" or path.startswith("/api/") or path.startswith("/dashboard") or path.startswith("/metrics")):
        raise Refused("cyberpunk-tcg-sim.online asks automated readers to stay out of /api/, /dashboard and /metrics, so this script never reads them.")
    return site


def is_deck_builder(url):
    parts = urllib.parse.urlsplit(url)
    return HOSTS.get((parts.hostname or "").lower()) == SIM and parts.path.rstrip("/") == "/deck-builder" and bool(parts.query)


def canonical(url):
    """One address for a choom.gg deck, tournament or tournament deck list, however it was linked; others as they are."""
    parts = urllib.parse.urlsplit(url)
    if HOSTS.get((parts.hostname or "").lower()) == CHOOM and (DECK_PAGE.match(parts.path) or TOURNAMENT.match(parts.path) or DECKLIST.match(parts.path)):
        return "https://choom.gg" + parts.path.rstrip("/")
    return url


def split_name(name):
    """(author, placement) read from a deck name such as "PLAYER - EVENT (1st)" or "A / B / C (Season-1 #2)"."""
    placement = ""
    m = PLACEMENT.search(name)
    if m:
        placement = m.group(1).strip()
    author = ""
    m = PLAYER_EVENT.match(name)
    if m and placement:
        author = m.group(1).strip()
    return author, placement


def parse_counts(value, notes):
    """'ref:n,ref:n' as a list of {ref, count}; a part that is not ref:n is noted, not guessed."""
    out = []
    for part in value.split(","):
        part = part.strip()
        if not part:
            continue
        ref, sep, n = part.rpartition(":")
        if not sep or not ref or not n.isdigit() or not 1 <= int(n) <= MAX_COUNT:
            notes.append("part not understood: " + part[:60])
            continue
        out.append({"ref": ref, "by": "id", "count": int(n)})
    return out


def parse_compact(code, notes):
    """The compact form d=l.<code>.<code>.<code>.d.<n>_<code>....s.<n>_<code>...: legends, main deck, sideboard."""
    sections = {"l": "legends", "d": "main", "s": "sideboard"}
    deck = {"legends": [], "main": [], "sideboard": []}
    current = None
    for token in code.split("."):
        if token in sections:
            current = sections[token]
            continue
        if re.fullmatch(r"[a-z]", token):
            current = None  # a section this script does not know: its parts are noted, not read
            notes.append("section not understood: " + token)
            continue
        if current == "legends" and re.fullmatch(CODE, token):
            deck["legends"].append({"ref": token, "by": "code", "count": 1})
            continue
        m = re.fullmatch(r"(\d{1,2})_(" + CODE + ")", token)
        if current in ("main", "sideboard") and m and 1 <= int(m.group(1)) <= MAX_COUNT:
            deck[current].append({"ref": m.group(2), "by": "code", "count": int(m.group(1))})
            continue
        notes.append("part not understood: " + token[:60])
    return deck


def empty_deck(site, link):
    return {
        "name": "",
        "author": "",
        "source": {"site": site, "link": link, "page": "", "pageLink": "", "placement": "", "date": ""},
        "legends": [],
        "main": [],
        "sideboard": [],
        "notes": [],
    }


def decode_deck_builder(url):
    """A cyberpunk-tcg-sim.online deck-builder link read from its address alone (no request)."""
    query = urllib.parse.parse_qs(urllib.parse.urlsplit(url).query)
    deck = empty_deck(SIM, url)
    notes = deck["notes"]
    first = lambda key: (query.get(key) or [""])[0]
    if first("d"):
        deck.update(parse_compact(first("d"), notes))
    elif first("deck").startswith("cb-"):
        refs = parse_counts(first("deck"), notes)
        deck["legends"] = refs[:3]
        deck["main"] = refs[3:]
        if first("sideboard"):
            deck["sideboard"] = parse_counts(first("sideboard"), notes)
    else:
        raise Refused("This deck-builder link carries no list (it names a deck saved in someone's browser); ask for a link with the list in it.")
    name = first("name").strip()
    deck["name"] = name
    deck["author"], deck["source"]["placement"] = split_name(name)
    if not deck["legends"] and not deck["main"]:
        raise Refused("This deck-builder link has no cards in it.")
    return deck


# ---------------------------------------------------------------- pages


def text_of(fragment):
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


# control, zero-width and direction-changing characters, and broken halves of characters
UNSHOWN = re.compile("[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff\ud800-\udfff]")


def clean(value, most):
    """Another person's text, cleaned as src/lib/cleanText.ts does: characters that do not show out, spaces collapsed, cut
    to `most` characters. Anything but a string is ''."""
    if not isinstance(value, str):
        return ""
    return re.sub(r"\s+", " ", UNSHOWN.sub(" ", value)).strip()[:most].strip()


def page_title(page):
    m = re.search(r"<title[^>]*>(.*?)</title>", page, re.S | re.I)
    return re.sub(r"\s+", " ", text_of(m.group(1))) if m else ""


def page_date(page):
    m = re.search(r'<meta[^>]+property="article:published_time"[^>]+content="([^"]{4,40})"', page)
    return m.group(1) if m else ""


def absolute(href, base):
    """An href as written in a page, as an absolute address; '' when it is not one."""
    try:
        url = urllib.parse.urljoin(base, html.unescape(href))
        urllib.parse.urlsplit(url)
        return url
    except ValueError:
        return ""


def links_in(page, base):
    """Every href on the page as an absolute address, in page order."""
    for m in re.finditer(r'href="([^"]+)"', page):
        yield absolute(m.group(1), base)


def choom_deck_links(page, base):
    seen, out = set(), []
    for url in links_in(page, base):
        parts = urllib.parse.urlsplit(url)
        m = DECK_PAGE.match(parts.path)
        if HOSTS.get((parts.hostname or "").lower()) == CHOOM and m:
            clean = "https://choom.gg/decks/" + m.group(1)
            if clean not in seen:
                seen.add(clean)
                out.append(clean)
    return out


def sim_deck_links(page, base):
    seen, out = set(), []
    for url in links_in(page, base):
        if is_deck_builder(url) and url not in seen:
            query = urllib.parse.parse_qs(urllib.parse.urlsplit(url).query)
            if (query.get("d") or [""])[0] or (query.get("deck") or [""])[0].startswith("cb-"):
                seen.add(url)
                out.append(url)
    return out


def next_data(page):
    """The text a Next.js page streams in its self.__next_f.push([1, "..."]) scripts, joined."""
    chunks = []
    for m in re.finditer(r"<script[^>]*>\s*self\.__next_f\.push\((.*?)\)\s*;?\s*</script>", page, re.S):
        try:
            item = json.loads(m.group(1))
        except ValueError:
            continue
        if isinstance(item, list) and len(item) > 1 and isinstance(item[1], str):
            chunks.append(item[1])
    return "".join(chunks)


ROW = re.compile(rb"[0-9a-f]*:")
TEXT_ROW = re.compile(rb"T([0-9a-f]{1,8}),")


def stream_values(data):
    """The JSON values a Next.js page streams (next_data), row by row: "<id>:<JSON>". A text row ("<id>:T<bytes>,<text>")
    is another person's long text as it is, so it is skipped by its length and never read as data."""
    raw = data.encode("utf-8", "surrogatepass")
    at = 0
    while at < len(raw):
        m = ROW.match(raw, at)
        text = TEXT_ROW.match(raw, m.end()) if m else None
        if text:
            at = text.end() + int(text.group(1), 16)
            continue
        end = raw.find(b"\n", at)
        end = len(raw) if end < 0 else end
        body = raw[m.end() if m else at : end]
        at = end + 1
        if body[:1] in (b"[", b"{"):
            try:
                yield json.loads(body.decode("utf-8", "surrogatepass"))
            except (ValueError, RecursionError):
                continue


def stream_objects(data):
    """Every JSON object in the page's streamed data, in the order the page holds them (an object before its parts)."""
    for value in stream_values(data):
        stack = [value]
        while stack:
            v = stack.pop()
            if isinstance(v, dict):
                yield v
                stack.extend(reversed(list(v.values())))
            elif isinstance(v, list):
                stack.extend(reversed(v))


def stream_text(value, most):
    """A string of the streamed data, cleaned: "$$" stands for a "$", and a lone "$..." is a pointer, not text."""
    if isinstance(value, str) and value.startswith("$"):
        value = value[1:] if value.startswith("$$") else ""
    return clean(value, most)


def choom_deck_record(page):
    """The deck record in a choom.gg deck or decklist page's data: its Legends, cards and deckName, in any order."""
    for o in stream_objects(next_data(page)):
        if isinstance(o.get("legends"), list) and isinstance(o.get("cards"), list) and isinstance(o.get("deckName"), str):
            return o
    return None


def choom_card_ref(card, count):
    """A choom.gg card record as a reference: its external id, with its name kept as a second way to match it. An alternate
    printing has no external id and is matched by its name. Only the record itself is read: a translated copy under
    "localized" is not."""
    name = stream_text(card.get("name"), MAX_REF)
    sub = stream_text(card.get("subname"), MAX_REF)
    ref = {"ref": stream_text(card.get("external_id"), MAX_REF), "by": "id", "name": (name + (" — " + sub if sub else ""))[:MAX_REF], "count": count}
    if not ref["ref"]:
        ref["ref"], ref["by"] = ref["name"], "name"
        del ref["name"]
    return ref


def choom_entries(items, notes, what):
    out = []
    items = items if isinstance(items, list) else []
    if len(items) > MAX_REFS:
        notes.append("the " + what + " has " + str(len(items)) + " entries; only the first " + str(MAX_REFS) + " were read")
    for item in items[:MAX_REFS]:
        if not isinstance(item, dict):
            continue
        card = item.get("card") if isinstance(item.get("card"), dict) else item
        count = item.get("quantity", item.get("count", 1))
        if type(count) is not int or not 1 <= count <= MAX_COUNT:
            notes.append("a " + what + " entry with an unreadable count was left out")
            continue
        out.append(choom_card_ref(card, count))
    return out


def fill_from_record(deck, record):
    deck["legends"] = [choom_card_ref(c, 1) for c in record["legends"][:MAX_REFS] if isinstance(c, dict)]
    deck["main"] = choom_entries(record["cards"], deck["notes"], "main-deck")
    deck["sideboard"] = choom_entries(record.get("sideboard"), deck["notes"], "sideboard")


def choom_deck_from_page(page, url):
    """A choom.gg deck page: the deck record in the page's data, else the list shown in the page's markup."""
    deck = empty_deck(CHOOM, url)
    notes = deck["notes"]
    title = clean(page_title(page), MAX_TITLE)
    description = ""
    m = re.search(r'<meta name="description" content="([^"]*)"', page)
    if m:
        description = html.unescape(m.group(1))
    m = re.search(r", by (.{1,80}?)\.\s*$", description)
    deck["author"] = clean(m.group(1), MAX_AUTHOR) if m else ""
    m = re.match(r"(.{1,120}?): a Cyberpunk TCG", description)
    deck["name"] = clean(m.group(1) if m else title, MAX_NAME)
    deck["source"].update({"page": title, "pageLink": url})

    record = choom_deck_record(page)
    if record:
        deck["name"] = stream_text(record["deckName"], MAX_NAME) or deck["name"]
        fill_from_record(deck, record)
        return deck

    # no deck record in the page's data: read what the page shows
    notes.append("read from the page's visible list (its data record was not found); a sideboard is not shown there")
    seen = []
    for m in re.finditer(r'aria-label="([^"]{3,120}?), RAM \d+"', page):
        name = html.unescape(m.group(1)).strip()
        if name not in seen:
            seen.append(name)
    deck["legends"] = [{"ref": n, "by": "name", "count": 1} for n in seen[:3]]
    shown = re.sub(r"<!--.*?-->", "", page, flags=re.S)
    for m in re.finditer(r"(\d{1,2})\s*<span[^>]*>\s*cop(?:y|ies) of ([^<]{1,120}?) in deck\s*</span>", shown):
        deck["main"].append({"ref": html.unescape(m.group(2)).strip(), "by": "name", "count": int(m.group(1))})
    if not deck["legends"] and not deck["main"]:
        raise FetchFailed("no deck list found on this page")
    return deck


def ordinal(n):
    """2 as "2nd"."""
    return str(n) + ("th" if n % 100 in (11, 12, 13) else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th"))


def count_of(n, word):
    return str(n) + " " + word + ("" if n == 1 else "s")


def choom_decklist_from_page(page, url, known=None):
    """One player's list on a choom.gg tournament: the deck record in the page's data, with the player, the placement and
    the event from the page's heading, and what the tournament page said (`known`, a found deck) where it was read."""
    known = known or {}
    slug = DECKLIST.match(urllib.parse.urlsplit(url).path).group(1)
    record = choom_deck_record(page)
    if not record or not (record["legends"] or record["cards"]):
        raise FetchFailed("no deck list found on this page")
    head = re.search(r"<h1[^>]*>(.*?)</h1>(?:\s*<p[^>]*>(.*?)</p>)?(.*?)(?:</header>|$)", page, re.S)
    name, under = (clean(text_of(g or ""), 5000) for g in head.group(1, 2)) if head else ("", "")
    chips = {text_of(c).lower() for c in re.findall(r"<span[^>]*>([^<]{1,40})</span>", head.group(3))} if head else set()
    other = sorted(chips & {"sealed", "draft"})
    if other and "constructed" not in chips:
        raise FetchFailed("a " + other[0] + " list; this script reads constructed decks only")
    # "PLAYER · finished 2nd"
    m = re.match(r"(.*) · finished (.{1,40})$", under)
    player, placement = m.groups() if m else (under.rpartition(" · ")[0] or under, "")
    event = re.search(r'<a\b[^>]*href="/events/tournaments/' + re.escape(slug) + r'[^"]*"[^>]*>(.*?)</a>', page, re.S)
    deck = empty_deck(CHOOM, url)
    deck["name"] = clean(name, MAX_NAME) or known.get("name") or stream_text(record["deckName"], MAX_NAME) or clean(page_title(page), MAX_NAME)
    deck["author"] = known.get("player") or clean(player, MAX_AUTHOR)
    deck["source"].update({
        "page": known.get("page") or clean(text_of(event.group(1)) if event else page_title(page).rpartition(" · ")[2], MAX_TITLE),
        "pageLink": "https://choom.gg/events/tournaments/" + slug,
        "placement": known.get("placement") or clean(placement, MAX_PLACEMENT),
        "date": known.get("date", ""),
    })
    # only the tournament page says these: they let a reader tell a large event from a small one
    for key in ("rank", "players"):
        if known.get(key):
            deck["source"][key] = known[key]
    fill_from_record(deck, record)
    return deck


def tournaments_listed(page, base):
    """The tournaments a choom.gg list page links to, in page order: (slug, whether its card says it is not finished)."""
    seen, out = set(), []
    for m in re.finditer(r'<a\b[^>]*\bhref="([^"]+)"[^>]*>(.*?)</a>', page, re.S):
        parts = urllib.parse.urlsplit(absolute(m.group(1), base))
        t = TOURNAMENT.match(parts.path)
        if HOSTS.get((parts.hostname or "").lower()) != CHOOM or not t or t.group(1) in NOT_TOURNAMENTS or t.group(1) in seen:
            continue
        seen.add(t.group(1))
        labels = {text_of(x).lower() for x in re.findall(r"<span[^>]*>([^<]{1,40})</span>", m.group(2))}
        out.append((t.group(1), bool(labels & NOT_FINISHED) and "finished" not in labels))
    return out


def rank_of(player):
    rank = player.get("finalRank")
    return rank if type(rank) is int and 1 <= rank <= 100_000 else None


def choom_tournament(page, slug, most):
    """A choom.gg tournament page: (found decks, note). The decks are its players' public lists, best placed first, at
    most `most`; none from a tournament that is not finished or not in the constructed format, and the note says why."""
    objects = list(stream_objects(next_data(page)))
    info = next((o for o in objects if o.get("slug") == slug and isinstance(o.get("status"), str)), None)
    if not info:
        return [], slug + ": no tournament the script understands is on this page"
    title = stream_text(info.get("title"), MAX_TITLE) or clean(page_title(page), MAX_TITLE) or slug
    if info["status"] != "completed":
        return [], slug + ": skipped, not finished (" + (clean(info["status"], 30) or "no status") + ")"
    if info.get("format") != "constructed":
        return [], slug + ": skipped, not constructed (" + (stream_text(info.get("format"), 30) or "no format") + ")"
    entered = next((o["players"] for o in objects if isinstance(o.get("players"), list) and any(isinstance(p, dict) and "finalRank" in p for p in o["players"])), [])
    ranked = sorted((p for p in entered if isinstance(p, dict) and rank_of(p)), key=rank_of)
    if not ranked:
        return [], slug + ": skipped, no final standings on the page"
    linked = set()
    for url in links_in(page, "https://choom.gg/events/tournaments/" + slug):
        parts = urllib.parse.urlsplit(url)
        m = DECKLIST.match(parts.path)
        if m and HOSTS.get((parts.hostname or "").lower()) == CHOOM and m.group(1) == slug:
            linked.add(m.group(2))
    day = next((v[:10] for v in (info.get("startedAt"), info.get("startsAt")) if isinstance(v, str) and re.match(r"\d{4}-\d{2}-\d{2}(?:T|$)", v)), "")
    found = []
    for p in ranked:
        # a list that is not public has no link on the page, whatever the record says
        pid = p.get("id")
        if p.get("hasDecklist") is not True or not isinstance(pid, str) or pid not in linked:
            continue
        linked.discard(pid)
        found.append({
            "kind": "decklist",
            "link": "https://choom.gg/events/tournaments/" + slug + "/decklists/" + pid,
            "page": title,
            "pageLink": "https://choom.gg/events/tournaments/" + slug,
            "date": day,
            "name": stream_text(p.get("deckName"), MAX_NAME),
            "player": stream_text(p.get("name"), MAX_AUTHOR),
            "placement": ordinal(rank_of(p)),
            "rank": rank_of(p),
            "players": len(ranked),
        })
    without = len(ranked) - len(found)
    note = slug + ": " + count_of(len(ranked), "player") + ", " + count_of(len(found), "public list")
    if len(found) > most:
        note += ", the best " + str(most) + " taken"
    if without:
        note += ", " + str(without) + " without one"
    return found[:most], note


# ---------------------------------------------------------------- fetching


class SameSiteRedirects(urllib.request.HTTPRedirectHandler):
    """Follow a redirect only to an address this script may read (a robots file only on its own host)."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        try:
            site_of(newurl)
        except Refused as e:
            raise FetchFailed("the site redirected to an address this script does not read (" + str(e) + ")")
        old, new = urllib.parse.urlsplit(req.full_url), urllib.parse.urlsplit(newurl)
        if old.path == "/robots.txt" and (old.hostname or "").lower() != (new.hostname or "").lower():
            raise FetchFailed("the robots file redirected to another host")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def urllib_open(url):
    """GET a page: (status, text). Raises urllib's errors."""
    opener = urllib.request.build_opener(SameSiteRedirects())
    accept = "text/plain" if urllib.parse.urlsplit(url).path == "/robots.txt" else "text/html"
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": accept})
    with opener.open(request, timeout=TIMEOUT) as response:
        body = response.read(MAX_BYTES + 1)
        if len(body) > MAX_BYTES:
            raise FetchFailed("the page is larger than " + str(MAX_BYTES // 1_000_000) + " MB")
        charset = response.headers.get_content_charset() or "utf-8"
        return response.status, body.decode(charset, errors="replace")


def looks_like_a_challenge(text):
    """A page that is a bot check (a Cloudflare interstitial) rather than the page asked for."""
    head = text[:20000]
    return any(mark in head for mark in CHALLENGE_MARKS)


class Fetcher:
    """One request at a time, at least `delay` seconds apart, at most `max_pages` in a run, one retry; before its first
    request to a host it reads the host's robots file (tools/robots.py) and keeps to it."""

    def __init__(self, delay=DEFAULT_DELAY, opener=urllib_open, clock=time.monotonic, sleep=time.sleep, max_pages=MAX_PAGES, day=None):
        self.delay = max(MIN_DELAY, float(delay))
        self.opener = opener
        self.clock = clock
        self.sleep = sleep
        self.max_pages = max_pages
        self.pages = 0
        self.last = None
        self.day = day or datetime.now(timezone.utc).date().isoformat()
        # robots files read in this run, by origin; what was seen of each; why the rules stopped the run, if they did
        self.robots = {}
        self.robots_facts = []
        self.rules_stop = None

    def _wait(self):
        if self.last is not None:
            gap = self.clock() - self.last
            if gap < self.delay:
                self.sleep(self.delay - gap)
        self.last = self.clock()

    def _read_robots(self, url):
        """The robots file fetched (paced like a page, not counted in the page cap) and judged on the safe side."""
        for attempt in range(2):
            self._wait()
            try:
                status, text = self.opener(url)
            except urllib.error.HTTPError as e:
                if e.code >= 500 and attempt == 0:
                    continue
                return robots_rules.judge(status=e.code)
            except FetchFailed as e:
                return robots_rules.judge(problem=str(e))
            except (urllib.error.URLError, TimeoutError, OSError) as e:
                if attempt == 0:
                    continue
                return robots_rules.judge(problem="the robots file could not be reached (" + str(getattr(e, "reason", e))[:80] + ")")
            if status >= 500 and attempt == 0:
                continue
            return robots_rules.judge(status=status, text=text)
        return robots_rules.judge(problem="the robots file could not be read")

    def robots_for(self, url):
        """The judged robots file of the url's host, read once a run; raises RulesStop when the rules stop the run."""
        if self.rules_stop:
            raise RulesStop(self.rules_stop)
        parts = urllib.parse.urlsplit(url)
        host = (parts.hostname or "").lower()
        origin = parts.scheme.lower() + "://" + host + (":" + str(parts.port) if parts.port else "")
        if origin in self.robots:
            return self.robots[origin]
        outcome = self._read_robots(origin + "/robots.txt")
        self.robots[origin] = outcome
        site = HOSTS.get(host, host)
        seen = robots_rules.facts(site, origin + "/robots.txt", outcome, self.day)
        self.robots_facts.append(seen)
        reason = None
        if outcome.kind == "unreachable":
            reason = host + "'s robots file could not be read (" + outcome.reason + "), so the run stopped before reading any page there."
        reason = reason or robots_rules.tripwire(site, outcome)
        if not reason and outcome.kind == "rules":
            wait = outcome.robots.crawl_delay()
            if wait is not None and wait > robots_rules.MAX_CRAWL_DELAY:
                reason = host + " asks for " + ("an unreadable" if wait == float("inf") else str(wait) + " seconds of") + " Crawl-delay, more than the " + str(robots_rules.MAX_CRAWL_DELAY) + " this script waits; the run stopped."
            elif wait is not None:
                self.delay = max(self.delay, float(wait))
        seen["verdict"] = reason or ("no rules" if outcome.kind == "none" else "kept to")
        if reason:
            self.rules_stop = reason
            raise RulesStop(reason)
        return outcome

    def get(self, url):
        site_of(url)  # never request an address the rules above refuse
        parts = urllib.parse.urlsplit(url)
        if not self.robots_for(url).allowed(parts.path, parts.query):
            raise Refused((parts.hostname or "") + "'s robots rules keep " + robots_rules.AGENT + " out of " + (parts.path or "/") + ", so this script does not read it.")
        if self.pages >= self.max_pages:
            raise PageCap("this run has read " + str(self.max_pages) + " pages, the most one run reads")
        self.pages += 1
        problem = None
        for _attempt in range(2):
            self._wait()
            try:
                status, text = self.opener(url)
            except urllib.error.HTTPError as e:
                if e.code in (403, 429):
                    raise Stop(urllib.parse.urlsplit(url).hostname + " answered " + str(e.code) + (" (too many requests)" if e.code == 429 else " (forbidden)") + ", so the run stopped there")
                problem = "the site answered " + str(e.code)
                if e.code < 500:
                    break
                continue
            except FetchFailed:
                raise
            except (urllib.error.URLError, TimeoutError, OSError) as e:
                problem = "the page could not be reached (" + str(getattr(e, "reason", e))[:80] + ")"
                continue
            if status in (403, 429):
                raise Stop(urllib.parse.urlsplit(url).hostname + " answered " + str(status) + ", so the run stopped there")
            if looks_like_a_challenge(text):
                raise Stop(urllib.parse.urlsplit(url).hostname + " answered with a bot check instead of the page, so the run stopped there (it is never answered or retried)")
            return text
        raise FetchFailed(problem or "the page could not be read")


# ---------------------------------------------------------------- the run


class Plan:
    """What one run may still read (decks a page, lists a tournament, tournaments of list pages), and the tournaments it has read."""

    def __init__(self, limit=DEFAULT_LIMIT, per_event=DEFAULT_PER_EVENT, events=DEFAULT_EVENTS):
        self.limit = limit
        self.per_event = min(per_event, limit)
        self.events = events
        self.tournaments = set()


def read_tournament(slug, fetcher, plan):
    """(found decks, note) of one tournament, whose page is read at most once a run."""
    plan.tournaments.add(slug)
    return choom_tournament(fetcher.get("https://choom.gg/events/tournaments/" + slug), slug, plan.per_event)


def find_decks(link, fetcher, plan, notes):
    """The decks a link leads to, one by one, without reading a deck page: {kind, link} and what the page they were found
    on says of them. `kind` is "builder" (read from the address), "deck" or "decklist"; `direct` marks the link itself.
    Tournament pages are read one at a time, as their decks are asked for; what was skipped goes to `notes`."""
    site = site_of(link)
    path = urllib.parse.urlsplit(link).path
    if is_deck_builder(link):
        notes.append("read from the address, no request")
        yield {"kind": "builder", "link": link, "direct": True}
        return
    if site == CHOOM and (DECK_PAGE.match(path) or DECKLIST.match(path)):
        kind = "deck" if DECK_PAGE.match(path) else "decklist"
        notes.append("a choom.gg deck page" if kind == "deck" else "a choom.gg tournament deck list")
        yield {"kind": kind, "link": canonical(link), "direct": True}
        return
    tournament = TOURNAMENT.match(path) if site == CHOOM else None
    if tournament and tournament.group(1) not in NOT_TOURNAMENTS:
        slug = tournament.group(1)
        if slug in plan.tournaments:
            notes.append(slug + ": read already")
            return
        found, note = read_tournament(slug, fetcher, plan)
        notes.append(note)
        yield from found
        return
    page = fetcher.get(link)
    if site == CHOOM and TOURNAMENT_LIST.match(path):
        listed = tournaments_listed(page, link)
        notes.append((count_of(len(listed), "tournament") if listed else "no tournament") + " on the page")
        slugs = [slug for slug, unfinished in listed if not unfinished]
        if len(slugs) < len(listed):
            notes.append(str(len(listed) - len(slugs)) + " not finished")
        for slug in slugs:
            if slug in plan.tournaments:
                notes.append(slug + ": read already")
                continue
            if plan.events <= 0:
                notes.append("the rest left for another run (--events)")
                return
            plan.events -= 1
            try:
                found, note = read_tournament(slug, fetcher, plan)
            except PageCap as e:
                notes.append(str(e))
                return
            except (Refused, FetchFailed) as e:
                notes.append(slug + ": " + str(e))
                continue
            notes.append(note)
            yield from found
        return
    urls = choom_deck_links(page, link) if site == CHOOM else sim_deck_links(page, link)
    if urls:
        notes.append(count_of(len(urls), "deck link") + " on the page" + (", read the first " + str(plan.limit) if len(urls) > plan.limit else ""))
    elif site == CHOOM and BUILT_IN_BROWSER.match(path):
        notes.append("choom.gg builds this page in the browser from its private data, so no list is on the page; paste a deck link instead")
    else:
        notes.append("no deck link is on the page")
    title, date = clean(page_title(page), MAX_TITLE), page_date(page)
    for url in urls[: plan.limit]:
        yield {"kind": "deck" if site == CHOOM else "builder", "link": url, "page": title, "pageLink": link, "date": date}


def read_found(found, fetcher):
    """The deck record of a found deck (a request, unless its list is in its address)."""
    link = found["link"]
    if found["kind"] == "decklist":
        return choom_decklist_from_page(fetcher.get(link), link, found)
    deck = decode_deck_builder(link) if found["kind"] == "builder" else choom_deck_from_page(fetcher.get(link), link)
    if not found.get("direct"):
        deck["source"].update({"page": found["page"], "pageLink": found["pageLink"]})
        if found["date"]:
            deck["source"]["date"] = found["date"]
    return deck


def read_links(links, fetcher, limit, now, say=lambda line: None, per_event=DEFAULT_PER_EVENT, events=DEFAULT_EVENTS, list_only=False):
    """Read every link: (the import document, not written; why the run stopped, or None). With list_only no deck page is
    read, and the document's decks are what find_decks found, for printing only."""
    doc = {"kind": KIND, "schema": SCHEMA, "ran": now, "tool": "tools/import_decks.py", "links": [], "decks": []}
    plan = Plan(limit, per_event, events)
    seen = set()
    stopped = None

    def read_one(link, report):
        notes = []
        decoded = False
        for found in find_decks(link, fetcher, plan, notes):
            decoded = found["kind"] == "builder" and bool(found.get("direct"))
            if found["link"] in seen:
                notes.append("one was read already")
                continue
            try:
                deck = found if list_only else read_found(found, fetcher)
            except (Refused, FetchFailed) as e:
                if found.get("direct"):
                    raise
                capped = isinstance(e, PageCap)
                notes.append(str(e) if capped else found["link"] + ": " + str(e))
                if capped:
                    break
                continue
            seen.add(found["link"])
            doc["decks"].append(deck)
            report["decks"] += 1
        report.update(status="listed" if list_only else "decoded" if decoded else "fetched", note="; ".join(notes))

    for link in links:
        report = {"link": link[:2000], "status": "", "decks": 0, "note": ""}
        doc["links"].append(report)
        if stopped:
            report.update(status="not read", note=stopped)
            continue
        before = len(doc["decks"])
        try:
            read_one(link, report)
        except Refused as e:
            report.update(status="refused", note=str(e))
        except FetchFailed as e:
            report.update(status="failed", note=str(e))
        except Stop as e:
            stopped = str(e)
            report.update(status="stopped", note=stopped)
        say("  " + report["status"].ljust(9) + " " + shorten(link) + "  " + count_of(report["decks"], "deck") + ("  (" + report["note"] + ")" if report["note"] else ""))
        for found in doc["decks"][before:] if list_only else []:
            facts = [found.get("page"), found.get("placement") and found["placement"] + " of " + str(found["players"]), found.get("player")]
            say("    " + found["link"] + ("  (" + ", ".join(f for f in facts if f) + ")" if any(facts) else ""))
    return doc, stopped


def shorten(link, size=90):
    return link if len(link) <= size else link[: size - 3] + "..."


def parse_args(argv):
    parser = argparse.ArgumentParser(
        prog="import_decks.py",
        description="Collect Cyberpunk TCG deck lists from choom.gg and cyberpunk-tcg-sim.online links into one JSON file for Night City Trainer's admin page (#/admin, Import decks).",
    )
    parser.add_argument("links", nargs="*", metavar="LINK", help="a deck link or a page with deck links")
    parser.add_argument("--from-file", metavar="FILE", help="read links from FILE, one per line (blank lines and lines starting with # are skipped)")
    parser.add_argument("--out", metavar="FILE", default=DEFAULT_OUT, help="where to write the result (default: " + DEFAULT_OUT + ")")
    parser.add_argument("--limit", type=int, default=DEFAULT_LIMIT, help="most decks read from one page (default " + str(DEFAULT_LIMIT) + ", at most " + str(MAX_LIMIT) + "; each tournament is a page of its own)")
    parser.add_argument("--per-event", type=int, default=DEFAULT_PER_EVENT, metavar="N", help="most lists read from one choom.gg tournament, best placed first (default " + str(DEFAULT_PER_EVENT) + ", at most " + str(MAX_PER_EVENT) + ", never more than --limit)")
    parser.add_argument("--events", type=int, default=DEFAULT_EVENTS, metavar="N", help="most tournaments read from choom.gg's tournament list in one run (default " + str(DEFAULT_EVENTS) + ", at most " + str(MAX_EVENTS) + ")")
    parser.add_argument("--list", action="store_true", help="print the deck links this would read, with the event, placement and player where known; no deck page is read and nothing is written")
    parser.add_argument("--delay", type=float, default=DEFAULT_DELAY, help="seconds between requests (default " + str(int(DEFAULT_DELAY)) + ", at least " + str(int(MIN_DELAY)) + ")")
    parser.add_argument("--force", action="store_true", help="replace the output file if it exists")
    args = parser.parse_args(argv)
    if not 1 <= args.limit <= MAX_LIMIT:
        parser.error("--limit must be between 1 and " + str(MAX_LIMIT))
    if not 1 <= args.per_event <= MAX_PER_EVENT:
        parser.error("--per-event must be between 1 and " + str(MAX_PER_EVENT))
    if not 1 <= args.events <= MAX_EVENTS:
        parser.error("--events must be between 1 and " + str(MAX_EVENTS))
    if not args.delay >= MIN_DELAY:
        parser.error("--delay must be at least " + str(int(MIN_DELAY)) + " second")
    links = list(args.links)
    if args.from_file:
        try:
            with open(args.from_file, encoding="utf-8") as f:
                links += [line.strip() for line in f if line.strip() and not line.strip().startswith("#")]
        except OSError as e:
            parser.error("cannot read --from-file: " + str(e))
    if not links:
        parser.error("give at least one link (or --from-file FILE)")
    return args, links


def main(argv=None, fetcher=None, out=sys.stdout, now=None):
    for stream in (out, sys.stderr):
        # a console that cannot show a character (a deck named with a heart, on a Windows code page) shows "?" instead
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(errors="replace")
    args, links = parse_args(sys.argv[1:] if argv is None else argv)
    if os.path.exists(args.out) and not args.force and not args.list:
        print("error: " + args.out + " already exists; pass --force to replace it, or --out another file.", file=sys.stderr)
        return 2
    fetcher = fetcher or Fetcher(delay=args.delay)
    say = lambda line: print(line, file=out, flush=True)
    say("Reading " + count_of(len(links), "link") + " (one request every " + str(fetcher.delay) + " s at most):")
    stamp = now or datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    doc, stopped = read_links(links, fetcher, args.limit, stamp, say, args.per_event, args.events, args.list)
    n = len(doc["decks"])
    if args.list:
        say("Found " + count_of(n, "deck link") + " (" + count_of(fetcher.pages, "page") + " requested). Nothing was written.")
    else:
        doc["robots"] = fetcher.robots_facts
        # a broken half of a character in someone's text is written as "?"
        with open(args.out, "w", encoding="utf-8", newline="\n", errors="replace") as f:
            json.dump(doc, f, ensure_ascii=False, indent=2)
            f.write("\n")
        say("Wrote " + count_of(n, "deck") + " to " + args.out + " (" + count_of(fetcher.pages, "page") + " requested).")
    for deck in doc["decks"] if not args.list else []:
        cards = sum(r["count"] for r in deck["main"])
        side = sum(r["count"] for r in deck["sideboard"])
        say("  - " + (deck["name"] or "(no name)")[:70] + (" by " + deck["author"] if deck["author"] else "") + ": " + str(cards) + " cards" + (", sideboard " + str(side) if side else ""))
    if fetcher.rules_stop:
        say("Stopped by the robots rules: " + fetcher.rules_stop)
        return 3
    if stopped:
        say("Stopped early: " + stopped + ". Try again later.")
    if not args.list:
        say("Next: load it on the admin page (#/admin, Import decks), or run: npx tsx scripts/import-links.ts " + args.out)
    return 1 if stopped or n == 0 else 0


if __name__ == "__main__":
    sys.exit(main())
