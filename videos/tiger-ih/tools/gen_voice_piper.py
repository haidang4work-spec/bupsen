#!/usr/bin/env python3
"""Offline Vietnamese voiceover with the Piper voice vi_VN-vais1000-medium.

Free and runs locally, no API key. Each caption cue in ../index.html becomes
one spoken line placed at the cue's start; a line that would overrun its cue
is re-spoken faster.

Voice: https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-vi_VN-vais1000-medium.tar.bz2
Dataset VAIS-1000, CC BY 4.0 (credit required). The model was fine-tuned from
the Piper en_US lessac voice; check the licence terms before commercial use.

Usage: python3 gen_voice_piper.py --model path/to/vi_VN-vais1000-medium.onnx [--out ../out/voice.wav]
"""
import argparse, io, re, sys, wave
from pathlib import Path

import numpy as np
from scipy.signal import resample_poly
from piper import PiperVoice, SynthesisConfig

HERE = Path(__file__).resolve().parent
OUT_RATE = 48000


def cues():
    html = (HERE.parent / "index.html").read_text(encoding="utf-8")
    block = html[html.index("const captions = ["):]
    block = block[: block.index("];")]
    return [(float(a), float(b), t.replace(" → ", ", "))
            for a, b, t in re.findall(r'start: ([\d.]+),\s*end: ([\d.]+),\s*text: "([^"]+)"', block)]


def speak(voice, text, length_scale):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        voice.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=length_scale))
    buf.seek(0)
    with wave.open(buf) as w:
        rate = w.getframerate()
        pcm = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    pcm = resample_poly(pcm, OUT_RATE, rate).astype(np.float32)
    loud = np.nonzero(np.abs(pcm) > 0.01)[0]
    return pcm[max(0, loud[0] - 480): loud[-1] + 2400] if len(loud) else pcm


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--speed", type=float, default=1.0, help=">1 speaks faster")
    ap.add_argument("--duration", type=float, default=48.0)
    ap.add_argument("--out", default=str(HERE.parent / "out" / "voice.wav"))
    args = ap.parse_args()

    voice = PiperVoice.load(args.model)
    track = np.zeros(int(args.duration * OUT_RATE), dtype=np.float32)
    for start, end, text in cues():
        window = end - start - 0.1
        scale = 1 / args.speed
        clip = speak(voice, text, scale)
        for _ in range(3):
            if len(clip) / OUT_RATE <= window:
                break
            scale = max(.62, scale * window / (len(clip) / OUT_RATE) * .98)
            clip = speak(voice, text, scale)
        i = int(start * OUT_RATE)
        clip = clip[: len(track) - i]
        track[i: i + len(clip)] += clip
        print(f"{start:5.1f}-{end:5.1f}s  {len(clip)/OUT_RATE:4.2f}s  speed {1/scale:.2f}  {text}", file=sys.stderr)

    peak = np.max(np.abs(track)) or 1
    pcm = (track / peak * .9 * 32767).astype(np.int16)
    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    with wave.open(args.out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(OUT_RATE)
        w.writeframes(pcm.tobytes())
    print(args.out)


if __name__ == "__main__":
    main()
