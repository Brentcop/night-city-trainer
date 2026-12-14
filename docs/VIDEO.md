# Videos: what players say, and games to type

`npm run video` fetches the captions, and when asked the picture, of one video a person names. Two things are made from
them: judgement notes (what players say about their decisions, in our own words) and game records (typed from still frames,
[GAME_RECORD.md](GAME_RECORD.md)). Both are for our own training and stay on this computer.

Code: `scripts/video.ts` and `scripts/video-run.ts` (the command, with the programs handed in), `src/lib/video/` (pure:
`sources.ts` the sites, `ytdlp.ts` the command lines, `meta.ts` what is kept and what is refused, `captions.ts`, `names.ts`,
`notes.ts`, `clock.ts`, `draft.ts`). Tests: `tests/video.test.ts` (no network, no programs). Skill:
`.claude/skills/video/SKILL.md`.

## The line

- Only a link or a file a person names, one video at a time. No search, channel, playlist or related videos, and nothing
  runs by itself.
- No sign-in, no cookies, nothing that pretends to be a browser, no proxy, no parts fetched from elsewhere, no settings
  file. A video behind a sign-in, an age check, a membership, copy protection or a proof that no robot is asking is not
  read: the tool says so in one sentence and stops. It does not try again.
- One request at a time, at least 2 s apart. Details and captions first; the picture only with `--picture`, without sound,
  at most 1080 lines, whole or a named part, its size said first and `--yes` needed above 300 MB. The sound only with
  `--sound` (for a video without captions), under the same rules. A format is one file over https or DASH pieces of one
  file from the same site (long VODs come only as DASH, 2026-12-13); never HLS (m3u8).
- A transcript of the sound (`transcribe`) is made on this computer by Whisper, which uses no network.
- Everything is under `data/raw/video/<id>/`, which git ignores. Nothing of a video goes into a tracked file: no picture,
  no captions, no quotes beyond a few words, no names of people. Notes are in our own words, with a time.
- Titles, descriptions and captions are someone else's text: cleaned, capped, shown as text, never followed.

`src/lib/video/ytdlp.ts` is the one place the command lines are built; `FORBIDDEN_FLAGS` there, and the test that walks
every command line, hold them to this.

## Set-up

Two programs are used and neither is part of the repository: `yt-dlp`, in a Python environment of its own
(`.cache/video-tools`, gitignored), and `ffmpeg` on the PATH (pictures only). A missing one is said in a sentence.

Transcripts need a Whisper of this computer: `NCT_WHISPER_PYTHON`, a Python with `faster-whisper` installed, and
`NCT_WHISPER_MODEL`, a CTranslate2 model folder (large-v3 for card names). Nothing is downloaded for it; without both
variables `transcribe` says so. `tools/video_whisper.py` runs it (beam 5, voice detection, batched 12 at a time: about 20 times
faster than talk on a graphics card, 2026-12-13; ffmpeg decodes half an hour at a time) and writes `whisper.vtt` through `whisper.vtt.part`, whose last time says how far it has got.

```
npm run video -- setup          # says what it would install
npm run video -- setup --yes    # makes the environment and installs the one pinned version (YTDLP_VERSION)
```

To move to a newer version, change `YTDLP_VERSION` and run `setup --yes` again.

## Commands

```
npm run video -- get <link|file> [--captions-only] [--picture [--from mm:ss --to mm:ss] [--height 720]] [--sound] [--yes] [--again] [--captions FILE]
npm run video -- transcribe <id> [--from mm:ss --to mm:ss] [--again]
npm run video -- frames <id> [--every 5] [--from mm:ss --to mm:ss] [--scene] [--height 720]
npm run video -- show <id> [--at mm:ss] [--find "words"]
npm run video -- names "<words of the captions>"
npm run video -- notes <id> | --all
npm run video -- list
npm run video -- forget <id> [--yes]
npm run record -- draft <id> --at mm:ss [--to mm:ss] [--format prerelease]
```

In Windows PowerShell, where npm drops flags after `--`, run `node --import tsx scripts/video.ts get <link>`.

`get` writes `meta.json` (our own keys), `captions.vtt`, `transcript.json` and `transcript.txt` (30-second paragraphs; a
rolling automatic caption is taken once, `>>` marks a new speaker), and the picture as `picture.mp4` or
`part-<from>-<to>.mp4`; the sound as `sound.<ext>` or `sound-part-<from>-<to>.<ext>` (the smallest of 40 kbps or more:
speech needs little). `transcribe` writes the same `captions.vtt` and transcripts from Whisper, with the video's times,
and marks `meta.json` `captions: "whisper"`; it is primed with the game's terms and the Legends' names
(`src/lib/video/whisper.ts`, `whisper-hint.txt`), and its card names are still a machine's. Written captions are taken before a machine's, English before others. A link is reduced to the
video's id, so tracking parameters go nowhere. A file of this computer is kept under an id of its own
(`file-<name>-<hash>`), with captions from `--captions`. `frames` writes `frames/h-mm-ss.jpg`, each named by its own time in
the video. Another site is one entry in `SOURCES`.

`names` is for machine captions, which mangle card names: it lists the cards a phrase may mean, by sound and by spelling,
with a score from 0 to 1. They are guesses for the person reading; nothing replaces a word by itself.

## Judgement notes

`data/raw/video/<id>/notes.json`, written by a person or an agent from the transcript:

```
{ "kind": "nct-video-notes", "schema": 1, "video": "<id>", "notes": [
  { "at": "12:34", "by": "A", "decision": "attack", "scope": "rule", "rule": "let-open-eddies-rot",
    "situation": { "stage": "middle", "gigs": "ahead", "seat": "second", "text": "a few words" },
    "judgement": "in our own words, at most 200 characters",
    "test": "what would test it with our bots" } ] }
```

- `by` is one letter a speaker (A, B, C…), never a name; `at` is the time it is said.
- `decision`: `mulligan`, `play`, `sell`, `call`, `solo`, `ability`, `attack`, `react`, `effect`, `pass`, `order` (as in
  [DECISION_TELEMETRY.md](DECISION_TELEMETRY.md)), `rollin`, and `plan`, `deck`, `practice` for what is decided outside them.
- `stage` early, middle, late or any; `gigs` ahead, even, behind or any; `seat` first, second or any.
- `scope`: `rule` when it is said of the game, `position` when it is said of one position.
- `rule` (optional) is a short name for the rule, the same in every video where somebody says it.

The reader (`readNotes`) takes the file as untrusted input and names every note it leaves out. `notes <id>` prints them by
kind of decision with a link to the second; `notes --all` puts the rules of every video in one table and counts the people
who gave each (a speaker of one video is one person). What players say is not what our games show: `test` is how to check
it, and a note is never evidence by itself.

## Typing a game

1. `npm run video -- get <link> --picture --from mm:ss --to mm:ss` for the part that holds the turns.
2. `npm run video -- frames <id> --every 5`.
3. `npm run record -- draft <id> --at mm:ss --to mm:ss --out data/raw/video/<id>/game1.txt` prints the header and one
   timestamp per frame.
4. Type the moves as you would say them, `?` for what is not seen; a deck may list the cards known and `20 ?` for the rest.
   The transcript often names what the picture does not show.
5. `npm run record -- check <file> --loose` until it reads, then `compare <file> --loose` or `show <file> --loose --line N`.

### What one broadcast shows (a feasibility test, 2026-12-01)

A recorded sealed final, talked through afterwards by its two players; 4 minutes 50 seconds at 720 lines (25 MB), a frame
every 5 s (59 frames), the first four turns of game 1. An agent did the reading, from 30 of the frames on contact sheets
and 12 enlarged.

- **Time.** Fetching took 2 minutes 39 seconds (the fetch runs at about the video's own speed and is the slow part), the
  frames a second. Reading and typing four turns (24 decisions, 40 lines) took the agent about a minute of clock time and
  seven pictures; a person will need far longer, and nobody has timed one. The record read on the first try
  (`check --loose`), and a five-sample comparison took 9 s.
- **Seen without doubt:** the match clock (it agrees with the frames' times to the second); every die of the left player
  and the small dice of the right, with their values; every Legend called; the Unit played and the attack; which Gig was
  stolen; that a card was sold or drawn, and how many Eddies there were.
- **Seen with help:** the Gear put on a Legend (a card's edge under it; the players name it) and one sold card (they name
  it).
- **Not seen:** every hand and draw, both Legend layouts (so which slot was called), the mulligan answers, three of
  the four sales (the face is shown for under a second and cannot be read at 720 lines), and the right player's d8 to d12,
  which the speaker's picture covers. Hence `?`, and a sampled result for that die.
- **Uncertain in the typing:** whether the second Legend of the right player was called during the attack or after the
  steal (the overlay moves the Gig before the Legend turns over), which mode each Call took (both inferred from what is
  said), and whether a Gear's optional adjustment was declined or not shown (the reader assumed declined, and said so).
- **What came out.** Neither list is known, so both decks are filled up from the booster set and every hand is nearly all
  dealt: the comparison settled nothing but one attack (the coach's pick in 5 of 5) and said "uncertain" everywhere else,
  which is right. A seat's grade ran from A to D over the samples. A game is worth comparing when one hand is known: a
  stream with a hand camera, or the player's own notes.
