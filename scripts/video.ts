// Captions, pictures and notes of videos a person names (docs/VIDEO.md). Everything stays in data/raw/video/<id>/, which is
// gitignored; only `get` and `setup` use the network, and only when they are run.
//
//   npm run video -- setup [--yes]
//   npm run video -- get <link|file> [--captions-only] [--picture [--from mm:ss --to mm:ss] [--height 720]] [--sound] [--yes] [--again] [--captions FILE]
//   npm run video -- transcribe <id> [--from mm:ss --to mm:ss] [--again]
//   npm run video -- frames <id> [--every 5] [--from mm:ss --to mm:ss] [--scene] [--height 720]
//   npm run video -- show <id> [--at mm:ss] [--find "words"]
//   npm run video -- names "<words of the captions>"
//   npm run video -- notes <id> | --all
//   npm run video -- list
//   npm run video -- forget <id> [--yes]
//
// setup    says what it would install (a Python environment in .cache/video-tools with one pinned version of yt-dlp) and
//          installs it with --yes.
// get      fetches the details and the captions of one video (a link, its id alone is kept) and writes its transcript. With
//          --picture also its picture, without sound: whole, or the part from --from to --to, at most --height lines (720,
//          never over 1080). It says the size first and needs --yes above 300 MB. A file of this computer works the same;
//          its captions come from --captions FILE (vtt or srt). --again fetches captions that are already here.
//          A video that asks for a sign-in, an age check, a membership or a proof that no robot is asking is not read.
//          With --sound also its sound, without picture (whole or a part), for a transcript; the size is said first.
// transcribe  a transcript of the fetched sound by Whisper on this computer, for a video without captions (--again: in
//          place of its captions). Needs NCT_WHISPER_PYTHON (a Python with faster-whisper) and NCT_WHISPER_MODEL (a
//          model folder); primed with the game's terms and the Legends' names. Times stay the video's.
// frames   still frames of a fetched picture: one every --every seconds, or one at each change of scene with --scene.
// show     the transcript around --at, or the paragraphs that hold the words of --find, each with a link to its second.
// names    the cards a mangled name may mean, as guesses with a score.
// notes    the judgement notes of one video by kind of decision; --all: the rules of every video, counted.
// list     the videos kept here. forget: deletes one, after asking.
//
// One video at a time: no searches, channels or playlists. Exits 2 on a bad command line, 1 when it is not done, else 0.
import { nodeIO, videoCommand } from './video-run';

process.exitCode = videoCommand(process.argv.slice(2), nodeIO(), import.meta.url);
