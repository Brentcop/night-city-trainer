"""Tests for tools/import_decks.py, on small made-up pages shaped like the real ones. No test touches the network: the
fetch function and the clock are handed in.

Run from the repository root:
  python -m unittest discover -s tools -p "test_*.py"
"""

import io
import json
import os
import sys
import tempfile
import unittest
import urllib.error

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_decks as imp  # noqa: E402

DECK_ID = "11111111-2222-4333-8444-555555555555"
OTHER_ID = "66666666-7777-4888-8999-aaaaaaaaaaaa"
CHOOM_DECK = "https://choom.gg/decks/" + DECK_ID


def push(text):
    """One Next.js data script, as a choom.gg page streams them ("<" is written as an escape)."""
    return "<script>self.__next_f.push(" + json.dumps([1, text]).replace("<", chr(92) + "u003c") + ")</script>"


def card(ext, name, sub=None):
    return {"id": "X-1", "name": name, "subname": sub, "external_id": ext, "type": "Unit"}


RECORD = {
    "deckName": "Made Up",
    "legends": [card("cb-alpha-one", "Alpha", "One"), card("cb-beta-two", "Beta", "Two"), card("cb-gamma", "Gamma")],
    "cards": [{"card": card("cb-delta", "Delta"), "quantity": 3}, {"card": card("cb-epsilon-e", "Epsilon", "E"), "quantity": 2}],
    "sideboard": [{"card": card("cb-zeta", "Zeta"), "quantity": 1}],
    "pool": [],
    "deckFormat": "constructed",
}

CHOOM_PAGE = (
    '<html><head><title>Made Up</title><meta name="description" content="Made Up: a Cyberpunk TCG Constructed deck with '
    'Alpha — One, Beta — Two, Gamma. 5 cards, by Some_Author."/></head><body>'
    + push('0:["$","div",null,{"children":"x"}]\n')
    + push('1:["$","$L4e",null,' + json.dumps(RECORD) + "]\n")
    + "</body></html>"
)

# the same deck with no data record: only what the page shows
CHOOM_VISIBLE = (
    '<html><head><title>Shown</title><meta name="description" content="Shown: a Cyberpunk TCG Constructed deck with '
    'Alpha — One, Beta — Two, Gamma. 5 cards, by Other_Author."/></head><body>'
    '<img aria-label="Alpha — One, RAM 2"/><img aria-label="Beta — Two, RAM 2"/><img aria-label="Gamma, RAM 1"/>'
    '<span class="chip">3<span class="sr-only"> <!-- -->copies of Delta in deck</span></span>'
    '<span class="chip">2<span class="sr-only"> <!-- -->copies of Rockn&#x27; Epsilon — E in deck</span></span>'
    "</body></html>"
)

CHOOM_LIST = (
    "<html><head><title>Community decks</title></head><body><a href=\"http://[bad\">x</a>"
    '<a href="/decks">All</a><a href="/decks/' + DECK_ID + '">A</a><a href="/decks/' + DECK_ID + '">A again</a>'
    '<a href="https://choom.gg/decks/' + OTHER_ID + '">B</a><a href="https://elsewhere.example/decks/' + OTHER_ID + '">off site</a>'
    '<a href="/api/decks/' + OTHER_ID + '">api</a></body></html>'
)

SIM_LINK = (
    "https://cyberpunk-tcg-sim.online/deck-builder/?deck=cb-alpha-one:1,cb-beta-two:1,cb-gamma:1,cb-delta:3,cb-epsilon-e:2"
    "&sideboard=cb-zeta:1&type=cyberpunk&name=Player%20One%20-%20Made%20Up%20Cup%20(1st)"
)
COMPACT = (
    "https://cyberpunk-tcg-sim.online/deck-builder/?deck=saved-00000000-0000-4000-8000-000000000000&d=l.w1.w22.w5-a.d.3_w6.3_w7.3_wt"
    ".3_wu.1_wv.2_wx.1_w27.3_wp.3_w2s.2_we.3_w2t.3_w2e.1_w2m.3_wq.2_w2u.1_w2j.3_wm.s.1_wv.1_ww.1_w2m.3_wg.1_w2u"
)

SIM_PAGE = (
    '<html><head><title>Made Up Cup Results</title><meta property="article:published_time" content="2026-11-15T09:14:32.253Z">'
    "</head><body>"
    '<a href="/deck-builder/">Builder</a>'
    '<a class="details-button" href="' + SIM_LINK.replace("https://cyberpunk-tcg-sim.online", "").replace("&", "&amp;") + '">Open in deck builder</a>'
    '<a class="details-button" href="' + SIM_LINK.replace("&", "&amp;") + '">Open in deck builder</a>'
    '<a href="/deck-builder/?deck=cb-a:1,cb-b:1,cb-c:1,cb-d:3&amp;name=Second%20-%20Made%20Up%20Cup%20(2nd)">Open</a>'
    '<a href="/deck-builder/?deck=cb-a:1,cb-b:1,cb-c:1,cb-e:3&amp;name=Third%20-%20Made%20Up%20Cup%20(3rd)">Open</a>'
    "</body></html>"
)


# Invented robots files with the two sites' shapes (never their text). The sim site's is Cloudflare-managed: a notice,
# the content signals in a first "*" group, groups that keep named crawlers out, then a second "*" group with paths.
SIM_ROBOTS = (
    "# A made-up notice: reading this site means agreeing to the content signals below.\n"
    "# search = may be shown in search results; ai-train = may train models; use = how answers may use it.\n"
    "\n"
    "User-agent: *\n"
    "Content-Signal: search=yes,ai-train=no,use=reference\n"
    "Allow: /\n"
    "\n"
    "User-agent: MadeUpTrainingBot\n"
    "Disallow: /\n"
    "\n"
    "User-agent: Made-Up-Assistant-User\n"
    "User-agent: Another-Assistant-Fetcher\n"
    "Disallow: /\n"
    "\n"
    "# the site's own paths\n"
    "User-agent: *\n"
    "Disallow: /api/\n"
    "Disallow: /dashboard\n"
    "Disallow: /metrics\n"
)
# choom.gg's shape: a blank line inside its one group
CHOOM_ROBOTS = "User-agent: *\nAllow: /\n\nDisallow: /admin\nDisallow: /api/\n"
ROBOTS = {"https://cyberpunk-tcg-sim.online/robots.txt": SIM_ROBOTS, "https://choom.gg/robots.txt": CHOOM_ROBOTS}


class FakeClock:
    def __init__(self):
        self.t = 100.0
        self.slept = []

    def clock(self):
        return self.t

    def sleep(self, s):
        self.slept.append(round(s, 3))
        self.t += s


class FakeWeb:
    """Pages by address; every request is recorded with the clock's time (robots files apart, in `robots_requests`).
    The two sites' invented robots files are served unless `pages` names another answer for them."""

    def __init__(self, pages, clock, errors=None, robots=True):
        self.pages = dict(ROBOTS, **pages) if robots else dict(pages)
        self.clock = clock
        self.errors = errors or {}
        self.requests = []
        self.robots_requests = []
        self.all = []

    def __call__(self, url):
        (self.robots_requests if url.endswith("/robots.txt") else self.requests).append((url, self.clock.t))
        self.all.append((url, self.clock.t))
        self.clock.t += 0.2  # a request takes a little time
        if url in self.errors and self.errors[url] != []:
            # a list of answers is used up one by one, then the page is served
            code = self.errors[url].pop(0) if isinstance(self.errors[url], list) else self.errors[url]
            if code == "timeout":
                raise urllib.error.URLError("timed out")
            raise urllib.error.HTTPError(url, code, "error", {}, None)
        if url not in self.pages:
            raise urllib.error.HTTPError(url, 404, "not found", {}, None)
        page = self.pages[url]
        return page if isinstance(page, tuple) else (200, page)


def fetcher_for(pages, delay=2, errors=None, max_pages=imp.MAX_PAGES, robots=True):
    clock = FakeClock()
    web = FakeWeb(pages, clock, errors, robots=robots)
    return imp.Fetcher(delay=delay, opener=web, clock=clock.clock, sleep=clock.sleep, max_pages=max_pages, day="2026-11-18"), web, clock


def refs(section):
    return [(r["ref"], r["count"]) for r in section]


class Links(unittest.TestCase):
    def test_sites(self):
        self.assertEqual(imp.site_of("https://choom.gg/decks"), "choom.gg")
        self.assertEqual(imp.site_of("https://www.choom.gg/decks"), "choom.gg")
        self.assertEqual(imp.site_of("https://www.cyberpunk-tcg-sim.online/meta/x"), "cyberpunk-tcg-sim.online")

    def test_refusals(self):
        for link, words in [
            ("https://example.com/decks", "reads only choom.gg"),
            ("https://choom.gg.evil.example/decks", "reads only choom.gg"),
            ("ftp://choom.gg/decks", "web link"),
            ("not a link", "web link"),
            ("https://choom.gg/api/decks", "stay out of /api/"),
            ("https://choom.gg/api", "stay out of /api/"),
            ("https://choom.gg/admin/x", "stay out of /api/"),
            # the same paths written another way
            ("https://choom.gg/%61pi/decks", "stay out of /api/"),
            ("https://choom.gg//api/decks", "stay out of /api/"),
            ("https://choom.gg/API/decks", "stay out of /api/"),
            ("https://choom.gg/decks/../admin", "stay out of /api/"),
            ("https://choom.gg/decks/%2e%2e/api/decks", "stay out of /api/"),
            ("https://evil.example\\@choom.gg.evil.example/decks", "reads only choom.gg"),
            ("https://choom.gg@evil.example/decks", "reads only choom.gg"),
            # the sim's own robots rules (read 2026-11-18)
            ("https://cyberpunk-tcg-sim.online/api/decks", "stay out of /api/, /dashboard"),
            ("https://cyberpunk-tcg-sim.online/%41PI", "stay out of /api/, /dashboard"),
            ("https://cyberpunk-tcg-sim.online/dashboard", "stay out of /api/, /dashboard"),
            ("https://cyberpunk-tcg-sim.online/meta/../metrics", "stay out of /api/, /dashboard"),
        ]:
            with self.assertRaises(imp.Refused, msg=link) as e:
                imp.site_of(link)
            self.assertIn(words, str(e.exception))

    def test_by_id_link(self):
        d = imp.decode_deck_builder(SIM_LINK)
        self.assertEqual(refs(d["legends"]), [("cb-alpha-one", 1), ("cb-beta-two", 1), ("cb-gamma", 1)])
        self.assertEqual(refs(d["main"]), [("cb-delta", 3), ("cb-epsilon-e", 2)])
        self.assertEqual(refs(d["sideboard"]), [("cb-zeta", 1)])
        self.assertEqual(d["name"], "Player One - Made Up Cup (1st)")
        self.assertEqual(d["author"], "Player One")
        self.assertEqual(d["source"]["placement"], "1st")
        self.assertEqual(d["source"]["site"], "cyberpunk-tcg-sim.online")
        self.assertEqual(d["notes"], [])

    def test_compact_link(self):
        d = imp.decode_deck_builder(COMPACT)
        self.assertEqual(refs(d["legends"]), [("w1", 1), ("w22", 1), ("w5-a", 1)])
        self.assertEqual(sum(c for _, c in refs(d["main"])), 40)
        self.assertEqual(sum(c for _, c in refs(d["sideboard"])), 7)
        self.assertTrue(all(r["by"] == "code" for r in d["legends"] + d["main"] + d["sideboard"]))
        self.assertEqual(d["name"], "")
        self.assertEqual(d["notes"], [])

    def test_compact_link_keeps_unknown_parts_as_notes(self):
        d = imp.decode_deck_builder("https://cyberpunk-tcg-sim.online/deck-builder/?d=x.l.w1.w2.w3.d.3_w6.zz_9.q.1_w7")
        self.assertEqual(refs(d["legends"]), [("w1", 1), ("w2", 1), ("w3", 1)])
        self.assertEqual(refs(d["main"]), [("w6", 3)])
        self.assertIn("section not understood: x", d["notes"])
        self.assertIn("part not understood: zz_9", d["notes"])
        self.assertIn("section not understood: q", d["notes"])
        self.assertIn("part not understood: 1_w7", d["notes"])

    def test_saved_link_without_a_list_is_refused(self):
        with self.assertRaises(imp.Refused):
            imp.decode_deck_builder("https://cyberpunk-tcg-sim.online/deck-builder/?deck=saved-abc")

    def test_split_name(self):
        self.assertEqual(imp.split_name("TrueDuelist - Discord Cup (1st)"), ("TrueDuelist", "1st"))
        self.assertEqual(imp.split_name("A / B / C (Season-1 #2)"), ("", "Season-1 #2"))
        self.assertEqual(imp.split_name("Just a name"), ("", ""))


class Pages(unittest.TestCase):
    def test_choom_deck_page_data_record(self):
        d = imp.choom_deck_from_page(CHOOM_PAGE, CHOOM_DECK)
        self.assertEqual(d["name"], "Made Up")
        self.assertEqual(d["author"], "Some_Author")
        self.assertEqual(refs(d["legends"]), [("cb-alpha-one", 1), ("cb-beta-two", 1), ("cb-gamma", 1)])
        self.assertEqual(d["legends"][0]["name"], "Alpha — One")
        self.assertEqual(refs(d["main"]), [("cb-delta", 3), ("cb-epsilon-e", 2)])
        self.assertEqual(refs(d["sideboard"]), [("cb-zeta", 1)])
        self.assertEqual(d["source"]["page"], "Made Up")

    def test_choom_deck_page_visible_list(self):
        d = imp.choom_deck_from_page(CHOOM_VISIBLE, CHOOM_DECK)
        self.assertEqual(d["author"], "Other_Author")
        self.assertEqual(refs(d["legends"]), [("Alpha — One", 1), ("Beta — Two", 1), ("Gamma", 1)])
        self.assertEqual(refs(d["main"]), [("Delta", 3), ("Rockn' Epsilon — E", 2)])
        self.assertTrue(all(r["by"] == "name" for r in d["legends"] + d["main"]))
        self.assertEqual(d["sideboard"], [])
        self.assertTrue(any("visible list" in n for n in d["notes"]))

    def test_choom_list_links(self):
        self.assertEqual(imp.choom_deck_links(CHOOM_LIST, "https://choom.gg/decks"), [CHOOM_DECK, "https://choom.gg/decks/" + OTHER_ID])

    def test_sim_page_links(self):
        found = imp.sim_deck_links(SIM_PAGE, "https://cyberpunk-tcg-sim.online/meta/made-up-cup")
        self.assertEqual(len(found), 3)  # the builder's own page is not a deck, the repeated first deck counts once
        self.assertEqual(found[0], SIM_LINK)


class Runs(unittest.TestCase):
    def test_every_kind_of_link(self):
        pages = {
            CHOOM_DECK: CHOOM_PAGE,
            "https://choom.gg/decks": CHOOM_LIST,
            "https://choom.gg/decks/" + OTHER_ID: CHOOM_VISIBLE,
            "https://cyberpunk-tcg-sim.online/meta/made-up-cup": SIM_PAGE,
        }
        f, web, clock = fetcher_for(pages)
        links = [CHOOM_DECK, "https://choom.gg/decks", COMPACT, "https://cyberpunk-tcg-sim.online/meta/made-up-cup", "https://example.com/x"]
        printed = []
        doc, stopped = imp.read_links(links, f, 20, "2026-11-16T00:00:00Z", printed.append)
        self.assertIsNone(stopped)
        # one printed line per link, whatever kind it is
        self.assertEqual([line.split()[0] for line in printed], ["fetched", "fetched", "decoded", "fetched", "refused"])
        self.assertIn("one was read already", doc["links"][1]["note"])
        self.assertEqual(doc["kind"], "nct-deck-import")
        self.assertEqual(doc["schema"], 1)
        status = [(r["status"], r["decks"]) for r in doc["links"]]
        # the list page's first deck is the deck page already read: not repeated
        self.assertEqual(status, [("fetched", 1), ("fetched", 1), ("decoded", 1), ("fetched", 3), ("refused", 0)])
        self.assertEqual(len(doc["decks"]), 6)
        # the compact link needed no request; the refused link none either
        self.assertEqual([u for u, _ in web.requests], [CHOOM_DECK, "https://choom.gg/decks", "https://choom.gg/decks/" + OTHER_ID, "https://cyberpunk-tcg-sim.online/meta/made-up-cup"])
        tournament = doc["decks"][3]
        self.assertEqual(tournament["source"]["page"], "Made Up Cup Results")
        self.assertEqual(tournament["source"]["pageLink"], "https://cyberpunk-tcg-sim.online/meta/made-up-cup")
        self.assertEqual(tournament["source"]["date"], "2026-11-15T09:14:32.253Z")
        self.assertEqual(tournament["source"]["placement"], "1st")
        self.assertEqual(doc["decks"][1]["source"]["page"], "Community decks")

    def test_limit(self):
        f, web, _ = fetcher_for({"https://cyberpunk-tcg-sim.online/meta/made-up-cup": SIM_PAGE})
        doc, _ = imp.read_links(["https://cyberpunk-tcg-sim.online/meta/made-up-cup"], f, 2, "t")
        self.assertEqual(len(doc["decks"]), 2)
        self.assertIn("read the first 2", doc["links"][0]["note"])

    def test_page_cap(self):
        f, web, _ = fetcher_for({"https://choom.gg/decks": CHOOM_LIST, CHOOM_DECK: CHOOM_PAGE}, max_pages=2)
        doc, _ = imp.read_links(["https://choom.gg/decks"], f, 20, "t")
        self.assertEqual(len(web.requests), 2)
        self.assertEqual(len(doc["decks"]), 1)
        self.assertIn("the most one run reads", doc["links"][0]["note"])

    def test_delay_between_requests(self):
        f, web, clock = fetcher_for({CHOOM_DECK: CHOOM_PAGE, "https://choom.gg/decks": CHOOM_LIST, "https://choom.gg/decks/" + OTHER_ID: CHOOM_VISIBLE}, delay=3)
        imp.read_links(["https://choom.gg/decks"], f, 20, "t")
        times = [t for _, t in web.requests]
        self.assertEqual(len(times), 3)
        for a, b in zip(times, times[1:]):
            self.assertGreaterEqual(round(b - a, 6), 3)
        # the robots file is read first, paced like a page
        self.assertEqual([u for u, _ in web.robots_requests], ["https://choom.gg/robots.txt"])
        self.assertGreaterEqual(round(web.requests[0][1] - web.robots_requests[0][1], 6), 3)
        self.assertEqual(clock.slept, [2.8, 2.8, 2.8])

    def test_delay_never_under_one_second(self):
        f, _, _ = fetcher_for({}, delay=0.1)
        self.assertEqual(f.delay, 1.0)

    def test_stops_on_429(self):
        f, web, _ = fetcher_for({}, errors={CHOOM_DECK: 429})
        doc, stopped = imp.read_links([CHOOM_DECK, "https://choom.gg/decks/" + OTHER_ID, SIM_LINK], f, 20, "t")
        self.assertIn("429", stopped)
        self.assertEqual([r["status"] for r in doc["links"]], ["stopped", "not read", "not read"])
        self.assertEqual(len(web.requests), 1)

    def test_retries_once(self):
        f, web, _ = fetcher_for({CHOOM_DECK: CHOOM_PAGE}, errors={CHOOM_DECK: ["timeout"]})
        web_ok = web.pages
        # the first call fails, the retry reads the page
        calls = {"n": 0}

        def flaky(url):
            if url.endswith("/robots.txt"):
                return 200, ROBOTS[url]
            calls["n"] += 1
            if calls["n"] == 1:
                raise urllib.error.URLError("timed out")
            return 200, web_ok[url]

        f.opener = flaky
        doc, _ = imp.read_links([CHOOM_DECK], f, 20, "t")
        self.assertEqual(calls["n"], 2)
        self.assertEqual(doc["links"][0]["status"], "fetched")

        def broken(url):
            if url.endswith("/robots.txt"):
                return 200, ROBOTS[url]
            calls["n"] += 1
            raise urllib.error.URLError("timed out")

        calls["n"] = 0
        f2, _, _ = fetcher_for({})
        f2.opener = broken
        doc, _ = imp.read_links([CHOOM_DECK], f2, 20, "t")
        self.assertEqual(calls["n"], 2)
        self.assertEqual(doc["links"][0]["status"], "failed")

    def test_never_requests_a_disallowed_path(self):
        f, web, _ = fetcher_for({})
        with self.assertRaises(imp.Refused):
            f.get("https://choom.gg/api/decks")
        self.assertEqual(web.requests, [])

    def test_user_agent_names_only_the_script(self):
        self.assertEqual(imp.USER_AGENT, "deck-import-script/1.0")


class RobotsGate(unittest.TestCase):
    """The fetcher reads each host's robots file before its first request there, in every run, and keeps to it."""

    def test_read_once_per_host_before_the_first_page_and_not_counted(self):
        f, web, _ = fetcher_for({CHOOM_DECK: CHOOM_PAGE, "https://choom.gg/decks": CHOOM_LIST}, max_pages=2)
        f.get(CHOOM_DECK)
        f.get("https://choom.gg/decks")
        self.assertEqual([u for u, _ in web.all], ["https://choom.gg/robots.txt", CHOOM_DECK, "https://choom.gg/decks"])
        self.assertEqual(f.pages, 2)
        self.assertEqual(f.robots_facts[0]["verdict"], "kept to")
        self.assertEqual(f.robots_facts[0]["rules"], ["Allow: /", "Disallow: /admin", "Disallow: /api/"])

    def test_a_path_the_rules_disallow_is_refused_without_a_request(self):
        robots = "User-agent: *\nDisallow: /decks/" + DECK_ID[:8] + "\n"
        f, web, _ = fetcher_for({"https://choom.gg/robots.txt": robots, CHOOM_DECK: CHOOM_PAGE})
        with self.assertRaises(imp.Refused) as e:
            f.get(CHOOM_DECK)
        self.assertIn("robots rules keep deck-import-script out of /decks/", str(e.exception))
        self.assertEqual(web.requests, [])
        # through a run it is one refused link, not a stop
        doc, stopped = imp.read_links([CHOOM_DECK], f, 20, "t")
        self.assertIsNone(stopped)
        self.assertEqual(doc["links"][0]["status"], "refused")

    def test_crawl_delay_is_honoured(self):
        robots = "User-agent: *\nCrawl-delay: 5\nAllow: /\n"
        f, web, _ = fetcher_for({"https://choom.gg/robots.txt": robots, CHOOM_DECK: CHOOM_PAGE, "https://choom.gg/decks": CHOOM_LIST, "https://choom.gg/decks/" + OTHER_ID: CHOOM_VISIBLE})
        imp.read_links(["https://choom.gg/decks"], f, 20, "t")
        times = [t for _, t in web.requests]
        self.assertEqual(len(times), 3)
        for a, b in zip(times, times[1:]):
            self.assertGreaterEqual(round(b - a, 6), 5)
        self.assertEqual(f.delay, 5.0)

    def test_a_crawl_delay_over_a_minute_stops_the_run(self):
        with tempfile.TemporaryDirectory() as tmp:
            f, web, _ = fetcher_for({"https://choom.gg/robots.txt": "User-agent: *\nCrawl-delay: 61\n", CHOOM_DECK: CHOOM_PAGE})
            out = io.StringIO()
            self.assertEqual(imp.main([CHOOM_DECK, "--out", os.path.join(tmp, "o.json")], fetcher=f, out=out), 3)
            self.assertEqual(web.requests, [])
            self.assertIn("Crawl-delay", out.getvalue())

    def test_no_rules_on_404_but_a_stop_when_unreachable(self):
        f, web, _ = fetcher_for({CHOOM_DECK: CHOOM_PAGE}, robots=False)
        f.get(CHOOM_DECK)  # choom.gg answers 404 for its robots file here: no rules
        self.assertEqual(f.robots_facts[0]["verdict"], "no rules")
        for answer in ([500, 500], ["timeout", "timeout"], [403], [429]):
            f, web, _ = fetcher_for({CHOOM_DECK: CHOOM_PAGE}, errors={"https://choom.gg/robots.txt": list(answer)})
            with self.assertRaises(imp.RulesStop, msg=str(answer)):
                f.get(CHOOM_DECK)
            self.assertEqual(web.requests, [], answer)
            # the run stays stopped: no other host is asked either
            with self.assertRaises(imp.RulesStop):
                f.get("https://cyberpunk-tcg-sim.online/meta/x")
            self.assertEqual(web.robots_requests[-1][0], "https://choom.gg/robots.txt")
        # one 5xx is retried once
        f, web, _ = fetcher_for({CHOOM_DECK: CHOOM_PAGE}, errors={"https://choom.gg/robots.txt": [503]})
        self.assertEqual(len(web.robots_requests), 0)
        f.get(CHOOM_DECK)
        self.assertEqual(len(web.robots_requests), 2)

    def test_an_oversized_or_html_robots_file_or_a_redirect_off_the_site_stops(self):
        for body in ("User-agent: *\n" + "# filler\n" * 60000, "<!DOCTYPE html><html><head><title>Just a moment...</title></head></html>"):
            f, web, _ = fetcher_for({"https://choom.gg/robots.txt": body, CHOOM_DECK: CHOOM_PAGE})
            with self.assertRaises(imp.RulesStop):
                f.get(CHOOM_DECK)
            self.assertEqual(web.requests, [])

        def redirected(url):
            raise imp.FetchFailed("the site redirected to an address this script does not read")

        f, _, _ = fetcher_for({})
        f.opener = redirected
        with self.assertRaises(imp.RulesStop) as e:
            f.get(CHOOM_DECK)
        self.assertIn("redirected", str(e.exception))

    def test_the_sim_site_tripwire_applies_to_the_deck_import_too(self):
        changed = SIM_ROBOTS.replace("ai-train=no", "ai-train=yes")
        with tempfile.TemporaryDirectory() as tmp:
            target = os.path.join(tmp, "o.json")
            page = "https://cyberpunk-tcg-sim.online/meta/made-up-cup"
            f, web, _ = fetcher_for({"https://cyberpunk-tcg-sim.online/robots.txt": changed, page: SIM_PAGE})
            out = io.StringIO()
            self.assertEqual(imp.main([page, "--out", target], fetcher=f, out=out), 3)
            self.assertEqual(web.requests, [])
            self.assertIn("content signals", out.getvalue())
            # the same run with the accepted file reads the page, and records what it saw
            f, web, _ = fetcher_for({page: SIM_PAGE})
            self.assertEqual(imp.main([page, "--out", target, "--force"], fetcher=f, out=io.StringIO()), 0)
            with open(target, encoding="utf-8") as fh:
                doc = json.load(fh)
            self.assertEqual(doc["robots"][0]["genericSignals"], {"search": "yes", "ai-train": "no", "use": "reference"})
            self.assertEqual(doc["robots"][0]["verdict"], "kept to")

    def test_a_bot_check_stops_the_run(self):
        challenge = '<html><head><title>Just a moment...</title></head><body><script>window._cf_chl_opt={}</script></body></html>'
        f, web, _ = fetcher_for({CHOOM_DECK: challenge, "https://choom.gg/decks/" + OTHER_ID: CHOOM_PAGE})
        doc, stopped = imp.read_links([CHOOM_DECK, "https://choom.gg/decks/" + OTHER_ID], f, 20, "t")
        self.assertIn("bot check", stopped)
        self.assertEqual(len(web.requests), 1)
        self.assertEqual([x["status"] for x in doc["links"]], ["stopped", "not read"])


# ---- choom.gg tournaments: invented pages with the shapes of the real ones (their text is never copied)

EVENTS = "https://choom.gg/events/tournaments"
CUP = "made-up-cup-20260102-1200"
CUP_LINK = EVENTS + "/" + CUP


def pid(n):
    """The nth invented player's id."""
    return "%08x-0000-4000-8000-000000000000" % n


def list_link(n, slug=CUP):
    return EVENTS + "/" + slug + "/decklists/" + pid(n)


def player(n, rank, **over):
    return dict({"id": pid(n), "name": "Player " + str(n), "seed": n, "status": "active", "deckName": "Deck " + str(n), "finalRank": rank, "legendIds": ["X-1"], "dropReason": None, "hasDecklist": True, "droppedRound": None}, **over)


def tournament_page(players, slug=CUP, linked=None, extra_rows="", **over):
    """A tournament page: the record of the tournament, then its players, in the streamed data; a link per public list."""
    info = dict({"id": "t", "slug": slug, "title": "Made Up Cup", "format": "constructed", "status": "completed", "startsAt": "2026-01-02T12:00:00+00:00", "startedAt": "2026-01-02T12:01:00+00:00", "description": "No lists here."}, **over)
    linked = [p["id"] for p in players if p.get("hasDecklist") and p.get("finalRank")] if linked is None else linked
    links = '<a href="http://[bad">x</a>' + "".join('<a class="x" href="/events/tournaments/' + slug + "/decklists/" + i + '">A list</a>' for i in linked)
    return (
        "<html><head><title>Made Up Cup</title></head><body><h1>Made Up Cup</h1>" + links + links
        + push('0:["$","x",null,{"status":"completed","round":3}]\n' + extra_rows)
        + push('4d:["$","$L50",null,' + json.dumps({"t": info}) + ']\n4f:["$","$L53",null,' + json.dumps({"initial": {"rounds": [], "matches": [], "players": players, "tourney": "$4d:props:t"}}) + "]\n")
        + "</body></html>"
    )


def alternate(name, sub, french):
    """An alternate printing: no external id, and a translated copy of the card inside it."""
    return {"id": "ALT-1", "name": name, "subname": sub, "external_id": None, "art_of": "X-1", "localized": {"fr": {"name": french, "subname": "Autre", "external_id": "cb-wrong-" + french.lower()}}}


def deck_row(legends=None, cards=None, name="Player 2: Made Up Cup"):
    record = {
        "legends": legends or [alternate("Alpha", "One", "Alphe"), card("cb-beta-two", "Beta", "Two"), card("cb-gamma", "Gamma")],
        "cards": cards or [{"card": alternate("Delta", None, "Delte"), "quantity": 3}, {"card": card("cb-epsilon-e", "Epsilon", "E"), "quantity": 2}],
        "sideboard": [],
        "deckName": name,
    }
    return '1d:["$","div",null,{"children":[["$","$L42",null,' + json.dumps(record) + "],null]}]\n"


def decklist_page(name="Deck 2", player_name="Player 2", finished=" · finished 2nd", fmt="constructed", row=None, slug=CUP):
    esc = imp.html.escape
    return (
        "<html><head><title>" + esc(name) + " (" + esc(player_name) + ") · Made Up Cup</title></head><body>"
        '<a class="b" href="/events/tournaments/' + slug + '#decklists"><svg></svg>Made Up Cup</a>'
        '<header class="h"><h1 class="t">' + esc(name) + '</h1><p class="s">' + esc(player_name) + "<!-- -->" + esc(finished) + "</p>"
        '<div><span class="chip">40 cards</span><span class="chip">' + fmt + "</span></div></header><ul><li><span>Sealed</span></li></ul>"
        + push(deck_row() if row is None else row)
        + "</body></html>"
    )


def events_page(*slugs, label="Finished"):
    cards = "".join('<a class="c" href="/events/tournaments/' + s + '"><p>T</p><span class="chip">' + (label if isinstance(label, str) else label[s]) + '</span><h3>T</h3><span class="chip">Constructed</span></a>' for s in slugs)
    return (
        '<html><head><title>Tournaments</title></head><body><a href="/events">Events</a><a href="/events/tournaments/organizer">O</a><a href="/events/tournaments/leaderboard">L</a>'
        '<a href="/events/tournaments">All</a><a href="http://[bad">x</a><a href="/events/tournaments?status=live">Live</a><a href="https://elsewhere.example/events/tournaments/not-ours">x</a>' + cards + cards + "</body></html>"
    )


# the whole of a small event: four ranked players, one without a list
FOUR = [player(2, 2), player(1, 1), player(3, 3, hasDecklist=False, deckName=None), player(4, 4, status="dropped", droppedRound=2)]
SMALL = {
    EVENTS: events_page(CUP),
    CUP_LINK: tournament_page(FOUR),
    list_link(1): decklist_page("Deck 1", "Player 1", " · finished 1st"),
    list_link(2): decklist_page(),
    list_link(4): decklist_page("Deck 4", "Player 4", " · finished 4th"),
}


class Tournaments(unittest.TestCase):
    def read(self, links, pages=SMALL, limit=20, **kw):
        f, web, _ = fetcher_for(pages, max_pages=kw.pop("max_pages", imp.MAX_PAGES))
        doc, stopped = imp.read_links(links, f, limit, "t", **kw)
        return doc, stopped, [u for u, _ in web.requests]

    def test_the_list_page_just_works_best_placed_first(self):
        doc, stopped, asked = self.read([EVENTS])
        self.assertIsNone(stopped)
        self.assertEqual(asked, [EVENTS, CUP_LINK, list_link(1), list_link(2), list_link(4)])
        self.assertEqual([d["name"] for d in doc["decks"]], ["Deck 1", "Deck 2", "Deck 4"])
        self.assertEqual(doc["links"][0]["status"], "fetched")
        self.assertEqual(doc["links"][0]["note"], "1 tournament on the page; " + CUP + ": 4 players, 3 public lists, 1 without one")
        d = doc["decks"][1]
        self.assertEqual(d["author"], "Player 2")
        self.assertEqual(d["source"], {"site": "choom.gg", "link": list_link(2), "page": "Made Up Cup", "pageLink": CUP_LINK, "placement": "2nd", "date": "2026-01-02", "rank": 2, "players": 4})
        self.assertEqual(d["notes"], [])

    def test_a_null_external_id_is_matched_by_name_and_translations_are_not_read(self):
        d = imp.choom_decklist_from_page(decklist_page(), list_link(2))
        self.assertEqual(d["legends"], [
            {"ref": "Alpha — One", "by": "name", "count": 1},
            {"ref": "cb-beta-two", "by": "id", "name": "Beta — Two", "count": 1},
            {"ref": "cb-gamma", "by": "id", "name": "Gamma", "count": 1},
        ])
        self.assertEqual(d["main"], [{"ref": "Delta", "by": "name", "count": 3}, {"ref": "cb-epsilon-e", "by": "id", "name": "Epsilon — E", "count": 2}])
        self.assertNotIn("wrong", json.dumps(d))

    def test_a_decklist_page_by_itself(self):
        doc, _, asked = self.read(["https://www.choom.gg/events/tournaments/" + CUP + "/decklists/" + pid(2) + "/?x=1#top"])
        self.assertEqual(asked, [list_link(2)])
        d = doc["decks"][0]
        self.assertEqual((d["name"], d["author"]), ("Deck 2", "Player 2"))
        # the page names no day, and neither the rank nor the players as numbers
        self.assertEqual(d["source"], {"site": "choom.gg", "link": list_link(2), "page": "Made Up Cup", "pageLink": CUP_LINK, "placement": "2nd", "date": ""})

    def test_a_decklist_page_without_a_heading_falls_back(self):
        page = "<html><head><title>T</title></head><body>" + push(deck_row()) + "</body></html>"
        self.assertEqual(imp.choom_decklist_from_page(page, list_link(2))["name"], "Player 2: Made Up Cup")
        d = imp.choom_decklist_from_page(page, list_link(2), {"name": "Known", "player": "P", "placement": "2nd", "rank": 2, "players": 9, "page": "E", "date": "2026-01-02"})
        self.assertEqual((d["name"], d["author"], d["source"]["placement"], d["source"]["players"]), ("Known", "P", "2nd", 9))
        # an event still running: no placement
        d = imp.choom_decklist_from_page(decklist_page(finished=" · 2-1"), list_link(2))
        self.assertEqual((d["author"], d["source"]["placement"]), ("Player 2", ""))

    def test_a_broken_or_missing_record_is_one_note(self):
        whole = deck_row()
        for row in (whole[: len(whole) // 2] + "\n", "", '1d:["$","x",null,{"legends":[],"cards":[],"deckName":"Empty"}]\n', '1d:["$","x",null,{"legends":"$1","cards":{},"deckName":"x"}]\n', "1d:" + "[" * 100000 + "\n"):
            doc, stopped, _ = self.read([CUP_LINK], dict(SMALL, **{list_link(1): decklist_page(row=row)}))
            self.assertIsNone(stopped)
            self.assertEqual([d["name"] for d in doc["decks"]], ["Deck 2", "Deck 4"])
            self.assertIn(list_link(1) + ": no deck list found on this page", doc["links"][0]["note"])

    def test_broken_entries_inside_a_record(self):
        cards = [{"card": card("cb-delta", "Delta"), "quantity": q} for q in (3, 0, 51, "3", True, None)] + ["x", None]
        d = imp.choom_decklist_from_page(decklist_page(row=deck_row(cards=cards)), list_link(2))
        self.assertEqual(refs(d["main"]), [("cb-delta", 3)])
        self.assertEqual(len(d["notes"]), 5)
        d = imp.choom_decklist_from_page(decklist_page(row=deck_row(cards=[{"card": card("cb-delta", "Delta"), "quantity": 1}] * 5000)), list_link(2))
        self.assertEqual(len(d["main"]), imp.MAX_REFS)
        self.assertIn("5000 entries", d["notes"][0])

    def test_skipped_tournaments_say_why(self):
        for over, why in [
            ({"status": "running"}, "skipped, not finished (running)"),
            ({"status": "cancelled"}, "skipped, not finished (cancelled)"),
            ({"format": "sealed"}, "skipped, not constructed (sealed)"),
            ({"format": None}, "skipped, not constructed (no format)"),
            ({"slug": "another-cup"}, "no tournament the script understands"),
        ]:
            doc, _, asked = self.read([EVENTS], {EVENTS: events_page(CUP), CUP_LINK: tournament_page(FOUR, **over)})
            self.assertEqual(doc["decks"], [], over)
            self.assertIn(CUP + ": ", doc["links"][0]["note"])
            self.assertIn(why, doc["links"][0]["note"])
            self.assertEqual(asked, [EVENTS, CUP_LINK])
        doc, _, _ = self.read([CUP_LINK], {CUP_LINK: tournament_page([player(1, None), player(2, None)])})
        self.assertIn("no final standings", doc["links"][0]["note"])
        doc, _, _ = self.read([CUP_LINK], {CUP_LINK: "<html><body>" + "x" * 50 + "</body></html>"})
        self.assertIn("no tournament the script understands", doc["links"][0]["note"])
        # a card on the list that says it is not finished is not even asked for
        doc, _, asked = self.read([EVENTS], dict(SMALL, **{EVENTS: events_page("next-cup", "live-cup", CUP, label={"next-cup": "Upcoming", "live-cup": "Live", CUP: "Finished"})}))
        self.assertEqual(asked[:2], [EVENTS, CUP_LINK])
        self.assertIn("3 tournaments on the page; 2 not finished", doc["links"][0]["note"])
        # a sealed list linked by itself
        doc, _, _ = self.read([list_link(2)], {list_link(2): decklist_page(fmt="sealed")})
        self.assertEqual(doc["links"][0]["status"], "failed")
        self.assertIn("a sealed list", doc["links"][0]["note"])

    def test_only_lists_with_a_final_rank_and_a_link_on_the_page(self):
        players = [
            player(1, 1), player(2, True), player(3, "3"), player(4, 0), player(5, 5, id="../../../api/x"), player(6, 6, id=7),
            player(7, 7), player(8, 8, hasDecklist="yes"), player(9, 9), "x", None,
        ]
        page = tournament_page(players, linked=[pid(1), pid(8), pid(9)])
        # a link to a list of another event, and one off the site, are not this event's
        page = page.replace("</body>", '<a href="/events/tournaments/other/decklists/' + pid(7) + '">x</a><a href="https://elsewhere.example/events/tournaments/' + CUP + "/decklists/" + pid(7) + '">x</a></body>')
        found, note = imp.choom_tournament(page, CUP, 8)
        self.assertEqual([f["link"] for f in found], [list_link(1), list_link(9)])
        self.assertEqual(found[0]["players"], 6)
        self.assertIn("6 players, 2 public lists, 4 without one", note)

    def test_a_huge_event_gives_its_best_eight(self):
        players = [player(n, 301 - n) for n in range(1, 301)]
        found, note = imp.choom_tournament(tournament_page(players), CUP, 8)
        self.assertEqual([f["rank"] for f in found], [1, 2, 3, 4, 5, 6, 7, 8])
        self.assertEqual([f["placement"] for f in found[:4]], ["1st", "2nd", "3rd", "4th"])
        self.assertEqual(found[0]["link"], list_link(300))
        self.assertEqual(note, CUP + ": 300 players, 300 public lists, the best 8 taken")
        # through a run: --per-event, never more than --limit
        pages = {CUP_LINK: tournament_page(players)}
        for kw, n in (({}, 8), ({"per_event": 3}, 3), ({"per_event": 30, "limit": 12}, 12)):
            doc, _, _ = self.read([CUP_LINK], pages, list_only=True, **kw)
            self.assertEqual(len(doc["decks"]), n, kw)

    def test_ordinals(self):
        self.assertEqual([imp.ordinal(n) for n in (1, 2, 3, 4, 11, 12, 13, 21, 22, 103, 111)], ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "103rd", "111th"])

    def test_hostile_text(self):
        bad = "\x1b[31mEvil\u202e\u200b \ud800<script>alert(1)</script> \"},{\"legends\":[] · finished 1st " + "x" * 500
        # a long text is streamed as it is, outside any JSON: a record forged in one is never read
        forged = '9:T%x,' % len(deck_row(name="Forged")) + deck_row(name="Forged")
        players = [player(1, 1, name=bad, deckName=bad), player(2, 2, name="$$money", deckName="$undefined")]
        pages = {
            CUP_LINK: tournament_page(players, title=bad, extra_rows=forged),
            list_link(1): decklist_page(bad, bad, " · finished 1st", row=forged + deck_row(name=bad, legends=[alternate(bad, bad, "x")])),
            list_link(2): decklist_page("", "$$money", "", row=deck_row(name="$undefined")),
        }
        with tempfile.TemporaryDirectory() as tmp:
            target, out = os.path.join(tmp, "o.json"), io.StringIO()
            self.assertEqual(imp.main([CUP_LINK, "--out", target], fetcher=fetcher_for(pages)[0], out=out), 0)
            with open(target, encoding="utf-8") as fh:
                doc = json.load(fh)
        d, e = doc["decks"]
        for text, most in ((d["name"], 80), (d["author"], 60), (d["source"]["page"], 160), (d["source"]["placement"], 40), (d["legends"][0]["ref"], 120)):
            self.assertLessEqual(len(text), most)
            self.assertNotRegex(text, "[\x00-\x1f\u202e\u200b\ud800-\udfff]")
        self.assertEqual(d["source"]["placement"], "1st")
        self.assertTrue(d["name"].startswith("[31mEvil"))
        self.assertNotIn("\x1b", out.getvalue())
        self.assertNotIn("Forged", json.dumps(doc))
        self.assertEqual(e["author"], "$money")

    def test_events_cap_and_pages_read_once(self):
        slugs = ["cup-%d" % n for n in range(9)]
        pages = {EVENTS: events_page(*slugs), EVENTS + "?status=finished": events_page(*slugs)}
        pages.update({EVENTS + "/" + s: tournament_page([player(1, 1)], slug=s) for s in slugs})
        pages.update({list_link(1, s): decklist_page(slug=s) for s in slugs})
        doc, _, asked = self.read([EVENTS], pages)
        self.assertEqual([u for u in asked if "/decklists/" not in u], [EVENTS] + [EVENTS + "/" + s for s in slugs[:6]])
        self.assertEqual(len(doc["decks"]), 6)
        self.assertIn("the rest left for another run (--events)", doc["links"][0]["note"])
        # the cap is the run's, not the page's; a tournament given by its own link is read beside it, once
        doc, _, asked = self.read([EVENTS, EVENTS + "?status=finished", EVENTS + "/cup-8", EVENTS + "/cup-0"], pages, events=2)
        self.assertEqual([u for u in asked if "/decklists/" not in u], [EVENTS, EVENTS + "/cup-0", EVENTS + "/cup-1", EVENTS + "?status=finished", EVENTS + "/cup-8"])
        self.assertEqual([r["decks"] for r in doc["links"]], [2, 0, 1, 0])
        self.assertIn("cup-0: read already", doc["links"][3]["note"])

    def test_page_cap_inside_an_event_and_inside_a_list(self):
        doc, stopped, asked = self.read([EVENTS], max_pages=3)
        self.assertIsNone(stopped)
        self.assertEqual(len(asked), 3)
        self.assertEqual(len(doc["decks"]), 1)
        self.assertEqual(doc["links"][0]["note"].count("the most one run reads"), 1)
        doc, _, asked = self.read([EVENTS], max_pages=1)
        self.assertEqual((asked, doc["decks"]), ([EVENTS], []))
        self.assertEqual(doc["links"][0]["note"].count("the most one run reads"), 1)

    def test_the_defaults_fit_in_one_run(self):
        self.assertLessEqual(1 + imp.DEFAULT_EVENTS * (1 + imp.DEFAULT_PER_EVENT), imp.MAX_PAGES)

    def test_a_missing_page_is_noted_and_a_429_stops_the_run(self):
        pages = dict(SMALL)
        del pages[list_link(1)]
        doc, _, _ = self.read([EVENTS], pages)
        self.assertEqual([d["name"] for d in doc["decks"]], ["Deck 2", "Deck 4"])
        self.assertIn(list_link(1) + ": the site answered 404", doc["links"][0]["note"])
        f, web, _ = fetcher_for(SMALL, errors={list_link(2): 429})
        doc, stopped = imp.read_links([EVENTS, CUP_LINK], f, 20, "t")
        self.assertIn("429", stopped)
        self.assertEqual([r["status"] for r in doc["links"]], ["stopped", "not read"])
        self.assertEqual(len(doc["decks"]), 1)
        self.assertEqual(web.requests[-1][0], list_link(2))

    def test_robots_refusing_events(self):
        robots = "User-agent: *\nAllow: /\nDisallow: /events\n"
        doc, stopped, asked = self.read([EVENTS, CUP_LINK, list_link(1)], dict(SMALL, **{"https://choom.gg/robots.txt": robots}))
        self.assertIsNone(stopped)
        self.assertEqual(asked, [])
        self.assertEqual([r["status"] for r in doc["links"]], ["refused"] * 3)
        self.assertIn("robots rules keep deck-import-script out of /events/tournaments", doc["links"][0]["note"])
        # the decklists alone: each refused without a request
        robots = "User-agent: *\nDisallow: /events/tournaments/*/decklists/\n"
        doc, _, asked = self.read([EVENTS], dict(SMALL, **{"https://choom.gg/robots.txt": robots}))
        self.assertEqual(asked, [EVENTS, CUP_LINK])
        self.assertEqual(doc["decks"], [])

    def test_requests_are_paced(self):
        f, web, _ = fetcher_for(SMALL, delay=2)
        imp.read_links([EVENTS], f, 20, "t")
        times = [t for _, t in web.all]
        self.assertEqual(len(times), 6)
        for a, b in zip(times, times[1:]):
            self.assertGreaterEqual(round(b - a, 6), 2)

    def test_pages_without_a_list_say_why(self):
        empty = "<html><head><title>T</title></head><body><a href='/x'>x</a></body></html>"
        pages = {"https://choom.gg/decks": empty, "https://choom.gg/meta?window=w1": empty, "https://choom.gg/blog/x": empty, EVENTS: events_page(), EVENTS + "/leaderboard": empty}
        doc, _, _ = self.read(list(pages), pages)
        notes = [r["note"] for r in doc["links"]]
        for n in notes[:2]:
            self.assertEqual(n, "choom.gg builds this page in the browser from its private data, so no list is on the page; paste a deck link instead")
        self.assertEqual(notes[2:], ["no deck link is on the page", "no tournament on the page", "no deck link is on the page"])

    def test_list_only_reads_no_deck_page_and_writes_nothing(self):
        pages = dict(SMALL, **{"https://choom.gg/blog/x": CHOOM_LIST})
        with tempfile.TemporaryDirectory() as tmp:
            target = os.path.join(tmp, "o.json")
            f, web, _ = fetcher_for(pages)
            out = io.StringIO()
            code = imp.main(["--list", EVENTS, "https://choom.gg/blog/x", CHOOM_DECK, list_link(1), COMPACT, "https://example.com/x", "--out", target], fetcher=f, out=out)
            self.assertEqual(code, 0)
            self.assertEqual(os.listdir(tmp), [])
            # an output file already there is neither a refusal nor touched
            with open(target, "w", encoding="utf-8") as fh:
                fh.write("mine")
            self.assertEqual(imp.main(["--list", COMPACT, "--out", target], fetcher=fetcher_for({})[0], out=io.StringIO()), 0)
            with open(target, encoding="utf-8") as fh:
                self.assertEqual(fh.read(), "mine")
            self.assertEqual(imp.main(["--list", "https://example.com/x"], fetcher=fetcher_for({})[0], out=io.StringIO()), 1)
        self.assertEqual([u for u, _ in web.requests], [EVENTS, CUP_LINK, "https://choom.gg/blog/x"])
        text = out.getvalue()
        self.assertIn("    " + list_link(1) + "  (Made Up Cup, 1st of 4, Player 1)\n", text)
        self.assertIn("    https://choom.gg/decks/" + OTHER_ID + "  (Community decks)\n", text)
        self.assertIn("    " + COMPACT + "\n", text)
        self.assertEqual(text.count(CHOOM_DECK + "  ("), 1)
        self.assertIn("Found 6 deck links (3 pages requested). Nothing was written.", text)
        self.assertNotIn("Next:", text)


class CommandLine(unittest.TestCase):
    def test_writes_the_file_and_refuses_to_replace_it(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = os.path.join(tmp, "deck-import.json")
            f, _, _ = fetcher_for({})
            printed = io.StringIO()
            code = imp.main([COMPACT, "--out", out], fetcher=f, out=printed, now="2026-11-16T00:00:00Z")
            self.assertEqual(code, 0)
            with open(out, encoding="utf-8") as fh:
                doc = json.load(fh)
            self.assertEqual(doc["ran"], "2026-11-16T00:00:00Z")
            self.assertEqual(len(doc["decks"]), 1)
            self.assertIn("Wrote 1 deck", printed.getvalue())
            with redirect_stderr():
                self.assertEqual(imp.main([COMPACT, "--out", out], fetcher=f, out=io.StringIO()), 2)
            self.assertEqual(imp.main([COMPACT, "--out", out, "--force"], fetcher=f, out=io.StringIO()), 0)

    def test_from_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            src = os.path.join(tmp, "links.txt")
            with open(src, "w", encoding="utf-8") as fh:
                fh.write("# my links\n\n" + COMPACT + "\n" + SIM_LINK + "\n")
            out = os.path.join(tmp, "o.json")
            code = imp.main(["--from-file", src, "--out", out], fetcher=fetcher_for({})[0], out=io.StringIO())
            self.assertEqual(code, 0)
            with open(out, encoding="utf-8") as fh:
                self.assertEqual(len(json.load(fh)["decks"]), 2)

    def test_bad_arguments_exit_2(self):
        for argv in [[], ["--limit", "0", COMPACT], ["--limit", "61", COMPACT], ["--delay", "0.5", COMPACT], ["--nope", COMPACT], ["--limit", "x", COMPACT], ["--per-event", "0", COMPACT], ["--per-event", "61", COMPACT], ["--events", "0", COMPACT], ["--events", "21", COMPACT]]:
            with self.assertRaises(SystemExit) as e, redirect_stderr():
                imp.main(argv, fetcher=fetcher_for({})[0], out=io.StringIO())
            self.assertEqual(e.exception.code, 2, argv)


class redirect_stderr:
    def __enter__(self):
        self.old = sys.stderr
        sys.stderr = io.StringIO()

    def __exit__(self, *a):
        sys.stderr = self.old


if __name__ == "__main__":
    unittest.main()
