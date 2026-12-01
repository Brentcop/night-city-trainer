#!/usr/bin/env python3
"""Find the deck lists of recent tournaments on cyberpunk-tcg-sim.online and choom.gg, and write them as one deck-import
file (docs/DECK_IMPORT.md, "New tournament decks, weekly"). The scheduled workflow .github/workflows/deck-import.yml runs
it on GitHub's machines; no AI assistant ever does.

Usage:
  python tools/find_decks.py [--previous FILE] [--decks DIR] [--out FILE] [--summary FILE] [--github-output FILE]
                             [--delay S] [--force]

What it reads, with the deck import's fetcher and rules (tools/import_decks.py, tools/robots.py): the two sites only,
each host's robots file first and kept to, one request at a time at least --delay seconds apart (2 by default, never
under 1, never faster than a Crawl-delay), a plain User-Agent, at once stopped by a 403, a 429 or a bot check.
  1. cyberpunk-tcg-sim.online, at most 12 pages: the meta reports tools/import_outside_meta.py reads (the two it has
     always read, those named in --previous, default src/data/outsideMeta.json, and those found by following links).
     From each tournament report it takes the deck-builder links, read from their addresses with no further request.
     A season (ladder) report's lists are not tournament decks and are left out.
  2. choom.gg, at most 60 pages: the tournament list, then the best placed lists (8 at most) of finished constructed
     tournaments with at least 16 ranked players that started in the last 60 days. A list whose own address is the
     Source of a deck already under --decks (default data/decks, retired decks included) is not asked for again.

A deck-builder link names its player, event and placement ("PLAYER - EVENT (1st)"), but the site cuts that name at 60
characters. A name cut short is completed from the report only when that cannot go wrong: the report's whole top cut was
understood, the page has exactly one deck link per place, every link's Legends are the trio the standings show for its
place, and every placement that did survive agrees. Otherwise the placement stays unknown, and the trainer's side
(scripts/deck-import-add.ts) leaves the deck out. Nothing else is decided here: that side matches the cards, checks the
lists and picks the decks.

A page that fails (an error, a page not understood) is noted and the rest is read. A 403, a 429, a bot check or a robots
rule on either site ends the run, and nothing found in it is to be used: the output then says `stopped`, and
scripts/deck-import-add.ts refuses it.

Exit codes: 0 read (an output with no deck too), 1 stopped by a 403, 429 or bot check, or no page read on either site,
2 a bad command line, an unreadable --previous file or an existing output file, 3 stopped by a site's robots rules.
Python 3.9 or later, standard library only.
"""

import argparse
import itertools
import json
import os
import re
import sys
import unicodedata
import urllib.parse
from datetime import date, datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_decks as di  # noqa: E402
import import_outside_meta as om  # noqa: E402
from import_decks import CHOOM, SIM, FetchFailed, Fetcher, Plan, Refused, Stop, clean  # noqa: E402

CHOOM_LIST = "https://choom.gg/events/tournaments"
DEFAULT_OUT = "deck-import.json"
DEFAULT_PREVIOUS = "src/data/outsideMeta.json"
# src/lib/deckFind.ts decides with the same two numbers (MIN_EVENT_PLAYERS, MAX_EVENT_AGE_DAYS; tests/deck-find.test.ts
# compares them): asking choom.gg for lists it would leave out anyway would be requests for nothing
MIN_EVENT_PLAYERS = 16
MAX_EVENT_AGE_DAYS = 60
TOP = 8
# the most deck-builder links read (from their addresses) off one report
MAX_REPORT_LINKS = 60


# ---------------------------------------------------------------- small readers


def place_of(text):
    """'3rd' as 3, or None for anything that is not an ordinal ("Season-1 #2")."""
    m = re.fullmatch(r"(\d{1,4})(?:st|nd|rd|th)", (text or "").strip())
    return int(m.group(1)) if m and int(m.group(1)) >= 1 else None


def slug(text):
    """Text as the sim's card ids write it: no accents, lower case, dashes."""
    plain = "".join(c for c in unicodedata.normalize("NFKD", text) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-")


def is_trio(deck, names):
    """Whether a deck's three Legends (ids such as cb-v-streetkid) are the three a report names (V: Streetkid; a Legend's
    name alone when only one Legend has it)."""
    refs = [r["ref"] for r in deck["legends"] if r.get("by") == "id"]
    if len(refs) != 3 or len(names) != 3:
        return False
    fits = lambda ref, name: ref == "cb-" + slug(name) or ref.startswith("cb-" + slug(name) + "-")
    return any(all(fits(ref, name) for ref, name in zip(order, names)) for order in itertools.permutations(refs))


def event_title(heading):
    """The event a tournament report is about: its heading without the words "meta report" at the end."""
    return clean(re.sub(r"\s*\bmeta report\s*$", "", heading, flags=re.I), di.MAX_TITLE)


def player_in(name, event):
    """The player of a deck-builder name "PLAYER - EVENT…" cut before its placement, only when what follows the dash is
    the beginning of the event's own name (at least 4 characters of it); '' otherwise."""
    for m in re.finditer(r" - ", name):
        rest = slug(name[m.end():])
        if len(rest) >= 4 and slug(event).startswith(rest):
            return clean(name[: m.start()], di.MAX_AUTHOR)
    return ""


def too_old(day, today):
    """Whether an event's day (YYYY-MM-DD) is known and more than MAX_EVENT_AGE_DAYS before today."""
    try:
        return (date.fromisoformat(today) - date.fromisoformat(day)).days > MAX_EVENT_AGE_DAYS
    except ValueError:
        return False


def known_sources(folder):
    """The Source lines of every deck file under a folder (the library, the retired and the superseded lists)."""
    out = set()
    for root, dirs, files in os.walk(folder):
        dirs.sort()
        for name in sorted(files):
            if not name.endswith(".txt"):
                continue
            with open(os.path.join(root, name), encoding="utf-8", errors="replace") as f:
                for line in f.read(20_000).splitlines()[:12]:
                    if line.startswith("// Source: "):
                        out.add(line[len("// Source: "):].strip().split(" ")[0])
    return out


# ---------------------------------------------------------------- cyberpunk-tcg-sim.online


class Kept:
    """The outside-meta reader's fetcher, keeping each page it read."""

    def __init__(self, fetcher):
        self.fetcher = fetcher
        self.pages = []

    def get(self, link):
        text = self.fetcher.get(link)
        self.pages.append((link, text))
        return text

    def robots_for(self, link):
        return self.fetcher.robots_for(link)


def report_decks(page, link):
    """(decks, note) of one report page: the deck-builder lists of a tournament's top 8, with the event, its day, how many
    played, and each list's player and placement where they are known. ([], why) for a page that is no tournament."""
    eb = om.eyebrow(page)
    if eb.startswith("Ranked season report"):
        return [], "a season (ladder) report: its lists are not tournament decks"
    if not eb.startswith("Tournament report"):
        return [], "not a tournament report"
    event = event_title(om.heading(page)) or clean(di.page_title(page), di.MAX_TITLE)
    tiles = om.metrics(page)
    players = om.first_number(tiles["Players"][0]) if "Players" in tiles else None
    if type(players) is not int or not 1 <= players <= 100_000:
        players = None
    day = om.read_period(eb)[0]
    published = om.page_date(page)[:40]
    title = clean(di.page_title(page), di.MAX_TITLE)
    urls = di.sim_deck_links(page, link)
    out, unread = [], 0
    for url in urls[:MAX_REPORT_LINKS]:
        try:
            deck = di.decode_deck_builder(url)
        except Refused:
            unread += 1
            continue
        s = deck["source"]
        s.update({"page": title, "pageLink": link, "date": published or day, "event": event, "eventDay": day or published[:10]})
        if players:
            s["players"] = players
        rank = place_of(s["placement"])
        if rank:
            s["rank"] = rank
        out.append(deck)
    cut = {t["place"]: t["trio"] for t in om.top_cut(page, TOP, [])}
    places = sorted(cut)
    complete = len(out) == len(urls) and places == list(range(1, len(out) + 1))
    missing = [d for d in out if "rank" not in d["source"]]
    if missing and complete and all(is_trio(d, cut[i + 1]) and d["source"].get("rank", i + 1) == i + 1 for i, d in enumerate(out)):
        for i, d in enumerate(out):
            if "rank" in d["source"]:
                continue
            d["source"].update({"rank": i + 1, "placement": di.ordinal(i + 1)})
            d["author"] = d["author"] or player_in(d["name"], event)
        missing = []
    note = di.count_of(len(out), "deck link") + (", " + str(players) + " players" if players else ", its number of players not understood")
    if missing:
        note += ", " + str(len(missing)) + " with no placement"
    if unread:
        note += ", " + str(unread) + " not understood"
    return [d for d in out if d["source"].get("rank", 1) <= TOP], note


def read_sim(fetcher, links, found, collected, say):
    """(decks, link reports, why it stopped or None) of the sim's meta reports."""
    kept = Kept(fetcher)
    doc, stopped = om.read_pages(links, kept, collected, say, discover=True, found=found)
    decks, notes = [], {}
    seen = set()
    for asked, page in kept.pages:
        own = om.page_key(om.canonical(page) or asked) or asked
        if own in seen:
            continue
        seen.add(own)
        got, note = report_decks(page, own)
        notes[asked] = (len(got), note)
        decks.extend(got)
    reports = []
    for r in doc["links"]:
        n, note = notes.get(r["link"], (0, ""))
        status = r["status"] if r["status"] != "not a report" or not n else "fetched"
        reports.append({"link": r["link"], "status": status, "decks": n, "note": note or r["note"]})
    return decks, reports, stopped, len(kept.pages)


# ---------------------------------------------------------------- choom.gg


def read_choom(fetcher, today, sources, say):
    """(decks, link report, why it stopped or None, whether the list page was read) of choom.gg's tournaments."""
    report = {"link": CHOOM_LIST, "status": "", "decks": 0, "note": ""}
    plan = Plan(di.DEFAULT_LIMIT, TOP, di.DEFAULT_EVENTS)
    notes, decks, left = [], [], {}
    stopped = None

    def leave(page, why):
        left.setdefault((page, why), 0)
        left[(page, why)] += 1

    try:
        for found in di.find_decks(CHOOM_LIST, fetcher, plan, notes):
            if found.get("rank", 0) > TOP:
                continue
            if found.get("players", 0) < MIN_EVENT_PLAYERS:
                leave(found["page"], str(found.get("players", 0)) + " players, under " + str(MIN_EVENT_PLAYERS))
                continue
            if found["date"] and too_old(found["date"], today):
                leave(found["page"], "started " + found["date"] + ", more than " + str(MAX_EVENT_AGE_DAYS) + " days ago")
                continue
            if found["link"] in sources:
                leave(found["page"], "here already")
                continue
            try:
                deck = di.read_found(found, fetcher)
            except di.PageCap as e:
                notes.append(str(e))
                break
            except (Refused, FetchFailed) as e:
                notes.append(found["link"] + ": " + str(e))
                continue
            deck["source"].update({"event": found["page"], "eventDay": found["date"]})
            decks.append(deck)
        report["status"] = "fetched"
    except Refused as e:
        report.update(status="refused")
        notes.append(str(e))
    except FetchFailed as e:
        report.update(status="failed")
        notes.append(str(e))
    except Stop as e:
        stopped = str(e)
        report.update(status="stopped")
        notes.append(stopped)
    for (page, why), n in left.items():
        notes.append(page + ": " + di.count_of(n, "list") + " not asked for (" + why + ")")
    report.update(decks=len(decks), note="; ".join(notes))
    say("  " + report["status"].ljust(12) + " " + CHOOM_LIST + "  (" + report["note"] + ")")
    return decks, report, stopped, report["status"] == "fetched"


# ---------------------------------------------------------------- the run


def find(sim, choom, links, found, today, stamp, sources, say=lambda line: None):
    """Read both sites: (the import document, exit code). `sim` and `choom` are the two fetchers."""
    doc = {"kind": di.KIND, "schema": di.SCHEMA, "ran": stamp, "tool": "tools/find_decks.py", "links": [], "decks": []}
    say("cyberpunk-tcg-sim.online (its robots file first, at most " + str(sim.max_pages) + " pages):")
    decks, reports, stopped, sim_pages = read_sim(sim, links, found, {"ran": stamp, "day": today}, say)
    doc["links"] += reports
    doc["decks"] += decks
    rules = sim.rules_stop
    choom_read = False
    if not stopped:
        say("choom.gg (its robots file first, at most " + str(choom.max_pages) + " pages):")
        choom.last = sim.last  # one request at a time, spaced the same across the two sites
        decks, report, stopped, choom_read = read_choom(choom, today, sources, say)
        doc["links"].append(report)
        doc["decks"] += decks
        rules = choom.rules_stop
    doc["robots"] = sim.robots_facts + choom.robots_facts
    if rules or stopped:
        doc["stopped"] = rules or stopped
        doc["decks"] = []  # nothing found in a stopped run is used
        return doc, 3 if rules else 1
    doc["unread"] = [site for site, read in ((SIM, sim_pages), (CHOOM, choom_read)) if not read]
    return doc, 1 if len(doc["unread"]) == 2 else 0


def summary_lines(doc, code):
    md = om.md
    out = ["### New tournament decks: what the two sites gave", ""]
    for r in doc.get("robots", []):
        out.append("- Robots file " + md(r.get("url"), 100) + ": status " + md(r.get("status")) + ", " + md(r.get("kind")) + "; verdict: " + md(r.get("verdict", ""), 300) + ".")
    out += ["", "| Page | Status | Decks | Note |", "| --- | --- | --- | --- |"]
    for l in doc["links"]:
        out.append("| " + md(urllib.parse.urlsplit(l["link"]).netloc + urllib.parse.urlsplit(l["link"]).path, 110) + " | " + md(l["status"]) + " | " + str(l["decks"]) + " | " + md(l["note"], 400) + " |")
    if doc.get("stopped"):
        out += ["", "**Stopped" + (" by a site's robots rules" if code == 3 else "") + " (exit " + str(code) + "):** " + md(doc["stopped"], 400), "", "Nothing found in this run is used and nothing is committed."]
        if code == 3:
            out += ["If the site's rules changed on purpose, a person reads the new robots file and, if it still allows this job, edits the accepted values in tools/robots.py (docs/DECK_IMPORT.md, Running by itself)."]
    for site in doc.get("unread", []):
        out += ["", "**" + site + " could not be read this run** (see its rows above); the other site's lists are used as usual."]
    out += ["", di.count_of(len(doc["decks"]), "list") + " found."]
    return out


def parse_args(argv):
    parser = argparse.ArgumentParser(
        prog="find_decks.py",
        description="Find the deck lists of recent tournaments on cyberpunk-tcg-sim.online and choom.gg and write them as one deck-import file. Exit codes: 0 read, 1 stopped (403, 429, a bot check) or nothing read, 2 a bad command line, 3 stopped by a site's robots rules.",
    )
    parser.add_argument("--previous", metavar="FILE", default=DEFAULT_PREVIOUS, help="the tracked outside-meta file whose reports are read too (default " + DEFAULT_PREVIOUS + ")")
    parser.add_argument("--decks", metavar="DIR", default="data/decks", help="the deck files whose Source addresses are not asked for again (default data/decks)")
    parser.add_argument("--out", metavar="FILE", default=DEFAULT_OUT, help="where to write the result (default: " + DEFAULT_OUT + ")")
    parser.add_argument("--summary", metavar="FILE", help="append a Markdown summary of the run to FILE (GitHub's job summary)")
    parser.add_argument("--github-output", metavar="FILE", help="append decks=N to FILE (a GitHub Actions step output)")
    parser.add_argument("--delay", type=float, default=di.DEFAULT_DELAY, help="seconds between requests (default 2, at least 1)")
    parser.add_argument("--force", action="store_true", help="replace the output file if it exists")
    args = parser.parse_args(argv)
    if not args.delay >= di.MIN_DELAY:
        parser.error("--delay must be at least 1 second")
    try:
        known = om.known_links(args.previous)
    except (OSError, ValueError) as e:
        parser.error("cannot read --previous: " + str(e)[:200])
    found = {link: "default" for link in om.DEFAULT_LINKS}
    for link in known:
        found.setdefault(link, "known")
    return args, found


def main(argv=None, sim=None, choom=None, out=sys.stdout, now=None):
    for stream in (out, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(errors="replace")
    args, found = parse_args(sys.argv[1:] if argv is None else argv)
    if os.path.exists(args.out) and not args.force:
        print("error: " + args.out + " already exists; pass --force to replace it, or --out another file.", file=sys.stderr)
        return 2
    stamp = now or datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    today = stamp[:10]
    sim = sim or Fetcher(delay=args.delay, max_pages=om.MAX_PAGES, day=today)
    choom = choom or Fetcher(delay=args.delay, max_pages=di.MAX_PAGES, day=today)
    say = lambda line: print(line, file=out, flush=True)
    doc, code = find(sim, choom, list(found), found, today, stamp, known_sources(args.decks), say)
    if args.summary:
        with open(args.summary, "a", encoding="utf-8", newline="\n", errors="replace") as f:
            f.write("\n".join(summary_lines(doc, code)) + "\n\n")
    with open(args.out, "w", encoding="utf-8", newline="\n", errors="replace") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
        f.write("\n")
    if args.github_output:
        with open(args.github_output, "a", encoding="utf-8", newline="\n") as f:
            f.write("decks=" + str(len(doc["decks"])) + "\n")
    say("Wrote " + di.count_of(len(doc["decks"]), "deck") + " to " + args.out + " (" + di.count_of(sim.pages + choom.pages, "page") + " requested).")
    if doc.get("stopped"):
        say(("Stopped by a site's robots rules (exit 3): " if code == 3 else "Stopped (exit 1): ") + doc["stopped"])
    elif code:
        say("Neither site could be read (exit 1).")
    for site in doc.get("unread", []):
        # a fixed sentence: GitHub shows a "::warning::" line as an annotation, so no page text goes into it
        say("::warning::" + site + " could not be read this run; the summary says why.")
    return code


if __name__ == "__main__":
    sys.exit(main())
