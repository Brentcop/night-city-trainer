"""Tests for tools/find_decks.py, on small made-up pages with the two sites' shapes (never real page text). No test
touches the network: the fetch functions and the clocks are handed in, as in test_import_decks.py.

Run from the repository root:
  python -m unittest discover -s tools -p "test_*.py"
"""

import io
import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import find_decks as fd  # noqa: E402
import import_decks as di  # noqa: E402
import import_outside_meta as om  # noqa: E402
from test_import_decks import CHOOM_ROBOTS, CUP_LINK, EVENTS, SIM_ROBOTS, decklist_page, events_page, fetcher_for, list_link, player, tournament_page  # noqa: E402
from test_import_outside_meta import INDEX_URL, SEASON, field_row, metric  # noqa: E402

SIM_ROBOTS_URL = "https://cyberpunk-tcg-sim.online/robots.txt"
CHOOM_ROBOTS_URL = "https://choom.gg/robots.txt"
SEASON_URL, CUP_URL = om.DEFAULT_LINKS
NEW_URL = "https://cyberpunk-tcg-sim.online/meta/made-up-brawl"
TODAY, STAMP = "2026-12-02", "2026-12-02T05:41:00Z"
TRIOS = [("alpha-one", "beta-two", "gamma"), ("alpha-one", "delta-four", "gamma"), ("v-streetkid", "beta-two", "gamma")]
NAMES = {"alpha-one": "Alpha", "beta-two": "Beta: Two", "gamma": "Gamma", "delta-four": "Delta", "v-streetkid": "V: Streetkid"}


def builder(trio, name, cards="cb-epsilon:3,cb-zeta:2"):
    """A deck-builder link as the pages write it; the site cuts the name at 60 characters."""
    parts = ",".join("cb-" + t + ":1" for t in trio)
    return "/deck-builder/?deck=" + parts + "," + cards + "&type=cyberpunk&name=" + fd.urllib.parse.quote(name[:60])


def standing(place, who, trio):
    return '<tr class="is-top"><td class="tour-table__place">' + str(place) + '</td><th scope="row">' + who + "</th><td>" + " / ".join(NAMES[t] for t in trio) + "</td><td>5–1</td><td>100</td></tr>"


def report(title, rows, url=CUP_URL, players="37", day="Nov 23, 2026", links=None, standings=True, published="2026-11-24T10:00:00.000Z", field=True):
    """A tournament report with the given top cut (trio, player, deck-builder name) in place order."""
    links = [builder(t, name) for t, _, name in rows] if links is None else links
    return (
        "<html><head><title>" + title + ' Results &amp; Top 8 Decklists | Cyberpunk TCG</title><link rel="canonical" href="' + url + '">'
        + ('<meta property="article:published_time" content="' + published + '">' if published else "") + "</head><body>"
        '<nav><a href="/meta">Meta reports</a></nav><p class="eyebrow">Tournament report · ' + day + '</p><h1 id="report-title">' + title + " <span>meta report</span></h1>"
        + (metric("Players", players, "79 registered") if players else "") + metric("Rounds", "4 + top 8", "Swiss rounds best-of-one")
        + ('<table class="tour-table"><tbody>' + field_row("Alpha / Beta: Two / Gamma", 3, "8%", "55.0%", "11–9", "1", "1st") + "</tbody></table>" if field else "")
        + ('<table class="tour-table tour-table--standings"><tbody>' + "".join(standing(i + 1, who, t) for i, (t, who, _) in enumerate(rows)) + "</tbody></table>" if standings else "")
        + "".join('<a class="details-button" href="' + link.replace("&", "&amp;") + '">Open in deck builder</a>' for link in links)
        + "</body></html>"
    )


SHORT = [(TRIOS[0], "One", "One - Made-up Cup (1st)"), (TRIOS[1], "Two", "Two - Made-up Cup (2nd)"), (TRIOS[2], "Three", "Three - Made-up Cup (3rd)")]
LONG_TITLE = "Collected Campaigns Online Friendly Brawl"
LONG = [(TRIOS[i], who, who + " - " + LONG_TITLE + " (" + place + ")") for i, (who, place) in enumerate([("A", "1st"), ("Some Long Player - Name", "2nd"), ("Another Long Name", "3rd")])]
BIG = [player(n, n) for n in range(1, 21)]
STARTED = {"startedAt": "2026-11-28T12:00:00+00:00", "startsAt": "2026-11-28T12:00:00+00:00"}
CHOOM_PAGES = {EVENTS: events_page("made-up-cup-20260102-1200"), CUP_LINK: tournament_page(BIG, **STARTED)}
CHOOM_PAGES.update({list_link(n): decklist_page("Deck " + str(n), "Player " + str(n), " · finished " + di.ordinal(n)) for n in range(1, 9)})
SIM_PAGES = {
    SEASON_URL: SEASON.replace("<main>", '<main><a href="/meta">Meta reports</a><a href="' + builder(TRIOS[0], "Alpha / Beta / Gamma (Season-1 #1)") + '">Open in deck builder</a>', 1),
    CUP_URL: report("Made-up Cup", SHORT),
    INDEX_URL: '<html><body><a href="/meta/made-up-brawl">B</a></body></html>',
    NEW_URL: report(LONG_TITLE, LONG, url=NEW_URL),
}


class Run:
    """One run of the finder on made-up pages."""

    def __init__(self, sim_pages=SIM_PAGES, choom_pages=CHOOM_PAGES, sim_errors=None, choom_errors=None, sources=()):
        self.sim, self.sim_web, _ = fetcher_for(sim_pages, errors=sim_errors, max_pages=om.MAX_PAGES)
        self.choom, self.choom_web, _ = fetcher_for(choom_pages, errors=choom_errors)
        links = [SEASON_URL, CUP_URL]
        self.doc, self.code = fd.find(self.sim, self.choom, links, {link: "default" for link in links}, TODAY, STAMP, set(sources))
        self.asked = [u for u, _ in self.choom_web.requests]

    def decks(self, site):
        return [d for d in self.doc["decks"] if d["source"]["site"] == site]


class Finds(unittest.TestCase):
    def test_both_sites_in_one_document(self):
        r = Run()
        self.assertEqual(r.code, 0)
        self.assertEqual((r.doc["kind"], r.doc["schema"], r.doc["ran"], r.doc["unread"]), ("nct-deck-import", 1, STAMP, []))
        self.assertNotIn("stopped", r.doc)
        sim = r.decks("cyberpunk-tcg-sim.online")
        # the season report's list is no tournament deck; the new report was found through the index page
        self.assertEqual([(d["source"]["pageLink"], d["source"]["rank"]) for d in sim], [(CUP_URL, 1), (CUP_URL, 2), (CUP_URL, 3), (NEW_URL, 1), (NEW_URL, 2), (NEW_URL, 3)])
        s = sim[0]["source"]
        self.assertEqual((s["event"], s["eventDay"], s["date"], s["players"], s["placement"]), ("Made-up Cup", "2026-11-23", "2026-11-24T10:00:00.000Z", 37, "1st"))
        self.assertEqual(s["page"], "Made-up Cup Results & Top 8 Decklists | Cyberpunk TCG")
        self.assertEqual((sim[0]["author"], len(sim[0]["legends"]), sim[0]["main"][0]), ("One", 3, {"ref": "cb-epsilon", "by": "id", "count": 3}))
        self.assertEqual([u for u, _ in r.sim_web.requests], [SEASON_URL, CUP_URL, INDEX_URL, NEW_URL])
        notes = {link["link"]: link["note"] for link in r.doc["links"]}
        self.assertIn("ladder", notes[SEASON_URL])
        self.assertIn("3 deck links, 37 players", notes[CUP_URL])
        choom = r.decks("choom.gg")
        self.assertEqual([d["source"]["rank"] for d in choom], list(range(1, 9)))
        s = choom[1]["source"]
        self.assertEqual((s["event"], s["eventDay"], s["players"], s["placement"], s["link"]), ("Made Up Cup", "2026-11-28", 20, "2nd", list_link(2)))
        self.assertEqual(choom[1]["author"], "Player 2")
        self.assertEqual(len(r.doc["robots"]), 2)

    def test_choom_lists_that_would_be_left_out_are_not_asked_for(self):
        r = Run(choom_pages=dict(CHOOM_PAGES, **{CUP_LINK: tournament_page(BIG[:15], **STARTED)}))
        self.assertEqual((r.asked, r.decks("choom.gg")), ([EVENTS, CUP_LINK], []))
        self.assertIn("8 lists not asked for (15 players, under 16)", r.doc["links"][-1]["note"])
        old = dict(CHOOM_PAGES, **{CUP_LINK: tournament_page(BIG, startedAt="2026-10-02T12:00:00+00:00")})
        self.assertEqual(Run(choom_pages=old).asked, [EVENTS, CUP_LINK])
        edge = dict(CHOOM_PAGES, **{CUP_LINK: tournament_page(BIG, startedAt="2026-10-03T12:00:00+00:00")})
        self.assertEqual(len(Run(choom_pages=edge).decks("choom.gg")), 8)
        r = Run(sources=[list_link(1), list_link(3)])
        self.assertEqual([d["source"]["rank"] for d in r.decks("choom.gg")], [2, 4, 5, 6, 7, 8])
        self.assertNotIn(list_link(1), r.asked)
        self.assertIn("2 lists not asked for (here already)", r.doc["links"][-1]["note"])

    def test_requests_are_paced(self):
        r = Run()
        for web in (r.sim_web, r.choom_web):
            times = [t for _, t in web.all]
            self.assertTrue(all(b - a >= 1.999 for a, b in zip(times, times[1:])), times)

    def test_a_failed_page_keeps_the_rest(self):
        r = Run(sim_errors={CUP_URL: 404})
        self.assertEqual((r.code, r.doc["unread"]), (0, []))
        # the season report alone still leads to the index and the new report
        self.assertEqual({d["source"]["pageLink"] for d in r.decks("cyberpunk-tcg-sim.online")}, {NEW_URL})
        self.assertEqual(len(r.decks("choom.gg")), 8)
        r = Run(choom_errors={EVENTS: 404})
        self.assertEqual((r.code, r.doc["unread"], len(r.decks("cyberpunk-tcg-sim.online"))), (0, ["choom.gg"], 6))
        r = Run(sim_errors={SEASON_URL: 500, CUP_URL: 500})
        self.assertEqual((r.code, r.doc["unread"], len(r.decks("choom.gg"))), (0, ["cyberpunk-tcg-sim.online"], 8))
        r = Run(sim_errors={SEASON_URL: 500, CUP_URL: 500}, choom_errors={EVENTS: 500})
        self.assertEqual((r.code, r.doc["decks"]), (1, []))

    def test_a_stop_on_either_site_gives_nothing(self):
        for code in (403, 429):
            r = Run(sim_errors={CUP_URL: code})
            self.assertEqual((r.code, r.doc["decks"], r.asked), (1, [], []))
            self.assertIn(str(code), r.doc["stopped"])
            r = Run(choom_errors={CUP_LINK: code})
            self.assertEqual((r.code, r.doc["decks"]), (1, []))
        challenge = "<html><head><title>Just a moment...</title></head></html>"
        r = Run(sim_pages=dict(SIM_PAGES, **{CUP_URL: challenge}))
        self.assertEqual((r.code, r.doc["decks"], r.asked), (1, [], []))
        self.assertIn("bot check", r.doc["stopped"])
        r = Run(choom_pages=dict(CHOOM_PAGES, **{list_link(4): challenge}))
        self.assertEqual((r.code, r.doc["decks"]), (1, []))

    def test_robots_rules_exit_3_before_any_page(self):
        changed = SIM_ROBOTS.replace("ai-train=no", "ai-train=no,new-signal=no")
        for robots in (changed, SIM_ROBOTS.replace("Disallow: /metrics", "Disallow: /meta"), (503, ""), (404, "")):
            r = Run(sim_pages=dict(SIM_PAGES, **{SIM_ROBOTS_URL: robots}))
            self.assertEqual((r.code, r.doc["decks"]), (3, []), robots)
            self.assertEqual(([u for u, _ in r.sim_web.requests], r.choom_web.all), ([], []))
        r = Run(choom_pages=dict(CHOOM_PAGES, **{CHOOM_ROBOTS_URL: (403, "")}))
        self.assertEqual((r.code, r.doc["decks"], r.asked), (3, [], []))
        # a choom.gg rule that keeps the script out of the tournament pages is kept to: nothing is asked for there
        r = Run(choom_pages=dict(CHOOM_PAGES, **{CHOOM_ROBOTS_URL: CHOOM_ROBOTS + "Disallow: /events\n"}))
        self.assertEqual((r.code, r.asked, r.doc["unread"], len(r.decks("cyberpunk-tcg-sim.online"))), (0, [], ["choom.gg"], 6))

    def test_page_caps(self):
        many = "".join('<a href="/meta/extra-' + str(i) + '">x</a>' for i in range(20))
        pages = dict(SIM_PAGES, **{INDEX_URL: "<html><body>" + many + "</body></html>"})
        pages.update({"https://cyberpunk-tcg-sim.online/meta/extra-" + str(i): "<html></html>" for i in range(20)})
        self.assertLessEqual(len(Run(sim_pages=pages).sim_web.requests), 12)


class Reports(unittest.TestCase):
    def decks(self, page, link=CUP_URL):
        return fd.report_decks(page, link)

    def test_a_name_cut_short_is_completed_from_the_whole_standings(self):
        decks, note = self.decks(report(LONG_TITLE, LONG, url=NEW_URL), NEW_URL)
        self.assertGreater(len(LONG[1][2]), 60)
        self.assertEqual([d["source"]["rank"] for d in decks], [1, 2, 3])
        self.assertEqual([d["source"]["placement"] for d in decks], ["1st", "2nd", "3rd"])
        # a player's name with a dash in it, kept whole
        self.assertEqual([d["author"] for d in decks], ["A", "Some Long Player - Name", "Another Long Name"])
        self.assertNotIn("no placement", note)

    def test_a_name_cut_short_stays_unplaced_when_anything_disagrees(self):
        swapped = [LONG[0], (LONG[2][0], LONG[1][1], LONG[1][2]), (LONG[1][0], LONG[2][1], LONG[2][2])]
        cases = [
            report(LONG_TITLE, LONG, links=[builder(t, n) for t, _, n in swapped]),  # not in the standings' order
            report(LONG_TITLE, LONG, standings=False),
            report(LONG_TITLE, LONG, links=[builder(t, n) for t, _, n in LONG] + [builder(TRIOS[0], "Another list", "cb-eta:3")]),
            report(LONG_TITLE, LONG, links=[builder(LONG[0][0], "X - " + LONG_TITLE[:20] + " (2nd)")] + [builder(t, n) for t, _, n in LONG[1:]]),
        ]
        for i, page in enumerate(cases):
            decks, note = self.decks(page)
            self.assertIn("no placement", note, i)
            self.assertTrue(any("rank" not in d["source"] for d in decks), i)

    def test_a_player_is_never_guessed(self):
        self.assertEqual(fd.player_in("Pat - Made-up Cup And Mo", "Made-up Cup And More"), "Pat")
        self.assertEqual(fd.player_in("Pat - Other Cup", "Made-up Cup"), "")
        self.assertEqual(fd.player_in("Pat - Ma", "Made-up Cup"), "")
        self.assertEqual(fd.player_in("Alpha / Beta / Gamma (Season-1", "Made-up Cup"), "")

    def test_only_tournament_reports_and_only_the_top_eight(self):
        self.assertEqual(self.decks(SEASON)[0], [])
        self.assertEqual(self.decks("<html><body>" + builder(TRIOS[0], "x") + "</body></html>"), ([], "not a tournament report"))
        ten = [builder(TRIOS[0], "P" + str(n) + " - Cup (" + di.ordinal(n) + ")", "cb-epsilon:3,cb-x" + str(n) + ":2") for n in range(1, 11)]
        decks, _ = self.decks(report("Cup", SHORT, links=ten))
        self.assertEqual([d["source"]["rank"] for d in decks], list(range(1, 9)))

    def test_what_is_not_understood_is_left_unknown(self):
        decks, note = self.decks(report("Cup", SHORT, players="many", published="", day="someday", field=False))
        self.assertNotIn("players", decks[0]["source"])
        self.assertIn("not understood", note)
        self.assertEqual((decks[0]["source"]["eventDay"], decks[0]["source"]["date"]), ("", ""))
        decks, _ = self.decks(report("Cup", SHORT, links=["/deck-builder/?deck=saved-1", "/deck-builder/?deck=cb-a:1&name=x"]))
        self.assertEqual(len(decks), 1)
        # no heading: the page's title
        decks, _ = self.decks(report("Cup", SHORT).replace("<h1", "<h2").replace("</h1>", "</h2>"))
        self.assertEqual(decks[0]["source"]["event"], "Cup Results & Top 8 Decklists | Cyberpunk TCG")

    def test_hostile_text_is_cleaned_and_capped(self):
        decks, _ = self.decks(report("A‮\x01" + "x" * 500, SHORT))
        self.assertLessEqual(len(decks[0]["source"]["event"]), di.MAX_TITLE)
        self.assertNotIn("‮", decks[0]["source"]["event"])

    def test_trios(self):
        ids = ["cb-v-streetkid", "cb-judy-alvarez-braindance-maestro", "cb-padre-man-of-the-cross"]
        deck = {"legends": [{"ref": r, "by": "id"} for r in ids]}
        self.assertTrue(fd.is_trio(deck, ["Judy Álvarez", "Padre", "V: Streetkid"]))
        self.assertFalse(fd.is_trio(deck, ["Judy Álvarez", "Padre", "Viktor Vektor"]))
        self.assertFalse(fd.is_trio(deck, ["Judy Álvarez", "Judy Álvarez", "Padre"]))
        self.assertFalse(fd.is_trio({"legends": []}, ["A", "B", "C"]))


class Main(unittest.TestCase):
    def run_main(self, argv, sim_pages=SIM_PAGES, choom_pages=CHOOM_PAGES, **kw):
        sim, _, _ = fetcher_for(sim_pages, errors=kw.get("sim_errors"), max_pages=om.MAX_PAGES)
        choom, _, _ = fetcher_for(choom_pages, errors=kw.get("choom_errors"))
        out = io.StringIO()
        return fd.main(argv, sim=sim, choom=choom, out=out, now=STAMP), out.getvalue()

    def read(self, path):
        with open(path, encoding="utf-8") as f:
            return f.read()

    def test_writes_the_document_the_summary_and_the_step_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = lambda n: os.path.join(tmp, n)
            os.makedirs(p("decks/archive"))
            with open(p("decks/archive/old.txt"), "w", encoding="utf-8") as f:
                f.write("// Old\n// Origin: Imported from choom.gg\n// Source: " + list_link(1) + "\n")
            argv = ["--previous", p("none.json"), "--decks", p("decks"), "--out", p("o.json"), "--summary", p("s.md"), "--github-output", p("g")]
            code, text = self.run_main(argv)
            self.assertEqual(code, 0)
            self.assertEqual(len(json.loads(self.read(p("o.json")))["decks"]), 13)
            self.assertIn("Wrote 13 decks", text)
            self.assertEqual(self.read(p("g")), "decks=13\n")
            self.assertIn("13 lists found", self.read(p("s.md")))
            self.assertIn("/meta/made-up-brawl", self.read(p("s.md")))
            with open(os.devnull, "w") as devnull:
                old, sys.stderr = sys.stderr, devnull
                try:
                    self.assertEqual(self.run_main(argv)[0], 2)  # never over a file
                finally:
                    sys.stderr = old
            # a stopped run: the reason, no decks, the same files
            code, text = self.run_main([*argv, "--force"], sim_pages=dict(SIM_PAGES, **{SIM_ROBOTS_URL: SIM_ROBOTS.replace("search=yes", "search=no")}))
            self.assertEqual(code, 3)
            self.assertIn("Stopped by a site's robots rules", text)
            doc = json.loads(self.read(p("o.json")))
            self.assertEqual(doc["decks"], [])
            self.assertIn("content signals", doc["stopped"])
            self.assertTrue(self.read(p("g")).endswith("decks=0\n"))

    def test_a_site_that_could_not_be_read_is_an_annotation_with_no_page_text(self):
        with tempfile.TemporaryDirectory() as tmp:
            code, text = self.run_main(["--previous", os.path.join(tmp, "x"), "--decks", tmp, "--out", os.path.join(tmp, "o.json")], choom_errors={EVENTS: 404})
            self.assertEqual(code, 0)
            self.assertEqual([line for line in text.splitlines() if line.startswith("::")], ["::warning::choom.gg could not be read this run; the summary says why."])

    def test_the_summary_is_markdown_without_markup_from_pages(self):
        r = Run(choom_pages=dict(CHOOM_PAGES, **{CUP_LINK: tournament_page(BIG[:3], title="<img src=x> | [x](y) `z`", **STARTED)}))
        text = "\n".join(fd.summary_lines(r.doc, r.code))
        self.assertNotIn("<img", text)
        self.assertNotIn("[x]", text)

    def test_default_links(self):
        _, found = fd.parse_args(["--previous", os.path.join(os.path.dirname(__file__), "no-such-file.json")])
        self.assertEqual(list(found), om.DEFAULT_LINKS)


if __name__ == "__main__":
    unittest.main()
