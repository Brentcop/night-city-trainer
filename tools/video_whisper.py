"""A transcript of one video's sound by faster-whisper (decoded by ffmpeg on the PATH), for `npm run video -- transcribe` (docs/VIDEO.md).

Writes WebVTT to OUT (through OUT.part, flushed as it goes, so its last time says how far it has got). Times are those of
the video: --offset adds where a fetched part of the sound starts. Runs on the graphics card when there is one.
Our own code; it reads only the sound file, the model and the hint file it is given, and uses no network.
"""
import argparse
import os
import subprocess
import sys

import numpy as np


CHUNK_S = 1800.0


def cuda_dlls() -> None:
    """pip's nvidia-* wheels keep cuBLAS and cuDNN in nvidia/<lib>/bin; on Windows CTranslate2 finds them only if told."""
    if os.name != "nt":
        return
    import importlib.util

    for mod in ("nvidia.cublas", "nvidia.cudnn", "nvidia.cuda_nvrtc", "nvidia.cuda_runtime"):
        try:
            spec = importlib.util.find_spec(mod)
        except ModuleNotFoundError:
            continue
        for loc in (spec.submodule_search_locations or []) if spec else []:
            b = os.path.join(loc, "bin")
            if os.path.isdir(b):
                os.add_dll_directory(b)
                os.environ["PATH"] = b + os.pathsep + os.environ.get("PATH", "")


def duration(sound: str) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", sound], capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def decode(sound: str, at: float, length: float) -> "np.ndarray":
    r = subprocess.run(
        ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-ss", f"{at:.3f}", "-t", f"{length:.3f}", "-i", sound, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(r.stdout, np.int16).astype(np.float32) / 32768.0


def stamp(t: float) -> str:
    t = max(0.0, t)
    return f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{t % 60:06.3f}"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("sound")
    ap.add_argument("out")
    ap.add_argument("--model", required=True, help="a model folder, or a name already downloaded")
    ap.add_argument("--offset", type=float, default=0.0, help="seconds of the video where the sound file starts")
    ap.add_argument("--from", dest="start", type=float, default=None, help="seconds into the sound file to begin")
    ap.add_argument("--to", dest="end", type=float, default=None, help="seconds into the sound file to stop")
    ap.add_argument("--hint-file", default=None)
    ap.add_argument("--language", default="en")
    ap.add_argument("--batch", type=int, default=0, help="batched decoding with this many pieces at once (much faster; 0: one at a time)")
    a = ap.parse_args()

    os.environ.setdefault("HF_HUB_OFFLINE", "1")
    cuda_dlls()
    from faster_whisper import BatchedInferencePipeline, WhisperModel

    hint = None
    if a.hint_file:
        with open(a.hint_file, encoding="utf-8") as f:
            hint = f.read().strip() or None
    try:
        model = WhisperModel(a.model, device="cuda", compute_type="float16", local_files_only=True)
    except Exception as e:  # no graphics card, or no CUDA: the processor, slowly
        print(f"no graphics card ({type(e).__name__}); using the processor", file=sys.stderr, flush=True)
        model = WhisperModel(a.model, device="cpu", compute_type="int8", local_files_only=True)
    run = BatchedInferencePipeline(model=model) if a.batch > 0 else model
    extra = {"batch_size": a.batch} if a.batch > 0 else {}
    # ffmpeg decodes (faster-whisper's own reader breaks on newer PyAV), half an hour at a time, so a long broadcast
    # never sits in memory whole and the part file grows as it goes
    total = duration(a.sound)
    begin = a.start or 0.0
    stop = min(a.end, total) if a.end is not None else total
    part = a.out + ".part"
    with open(part, "w", encoding="utf-8", newline="\n") as f:
        f.write("WEBVTT\n\n")
        at = begin
        while at < stop - 0.5:
            length = min(CHUNK_S, stop - at)
            audio = decode(a.sound, at, length)
            segments, _ = run.transcribe(
                audio,
                language=a.language,
                beam_size=5,
                vad_filter=True,
                initial_prompt=hint,
                condition_on_previous_text=False,
                **extra,
            )
            for s in segments:
                text = " ".join(s.text.split())
                if text:
                    f.write(f"{stamp(at + s.start + a.offset)} --> {stamp(at + s.end + a.offset)}\n{text}\n\n")
            f.flush()
            at += length
            print(f"{int(100 * (at - begin) / max(1.0, stop - begin))}%", file=sys.stderr, flush=True)
    os.replace(part, a.out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
