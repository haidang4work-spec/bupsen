#!/usr/bin/env python3
"""Build the Vietnamese voiceover track for the IH explainer with Google Cloud TTS.

Each caption cue in ../index.html becomes one spoken line, placed at the cue's
start time. A line that runs past its cue is re-synthesised slightly faster.

The API key is not read here: the session's network proxy adds it to requests
for texttospeech.googleapis.com. To run elsewhere, set GOOGLE_TTS_API_KEY.

Usage: python3 gen_voice.py [--voice vi-VN-Neural2-A] [--out ../out/voice.wav]
"""
import argparse, base64, io, json, os, re, sys, urllib.request, wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
RATE = 48000


def cues():
    html = (HERE.parent / "index.html").read_text(encoding="utf-8")
    block = html[html.index("const captions = ["):]
    block = block[: block.index("];")]
    out = []
    for a, b, text in re.findall(r'start: ([\d.]+),\s*end: ([\d.]+),\s*text: "([^"]+)"', block):
        # Arrows read badly aloud; say them as pauses.
        spoken = text.replace(" → ", ", ")
        out.append((float(a), float(b), spoken))
    return out


def synth(text, voice, speaking_rate):
    body = {
        "input": {"text": text},
        "voice": {"languageCode": "vi-VN", "name": voice},
        "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": RATE,
                        "speakingRate": round(speaking_rate, 3)},
    }
    url = "https://texttospeech.googleapis.com/v1/text:synthesize"
    headers = {"Content-Type": "application/json"}
    if os.environ.get("GOOGLE_TTS_API_KEY"):
        headers["X-Goog-Api-Key"] = os.environ["GOOGLE_TTS_API_KEY"]
    req = urllib.request.Request(url, json.dumps(body).encode(), headers)
    with urllib.request.urlopen(req, timeout=60) as r:
        wav = base64.b64decode(json.load(r)["audioContent"])
    with wave.open(io.BytesIO(wav)) as w:
        assert w.getframerate() == RATE and w.getnchannels() == 1
        pcm = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    # Trim leading/trailing silence so the line starts on its cue.
    loud = np.nonzero(np.abs(pcm) > 0.01)[0]
    return pcm[max(0, loud[0] - 480): loud[-1] + 2400] if len(loud) else pcm


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="vi-VN-Neural2-A")
    ap.add_argument("--rate", type=float, default=1.0)
    ap.add_argument("--duration", type=float, default=48.0)
    ap.add_argument("--out", default=str(HERE.parent / "out" / "voice.wav"))
    args = ap.parse_args()

    track = np.zeros(int(args.duration * RATE), dtype=np.float32)
    for start, end, text in cues():
        window = end - start - 0.1
        rate = args.rate
        clip = synth(text, args.voice, rate)
        for _ in range(3):
            if len(clip) / RATE <= window:
                break
            rate = min(1.45, rate * (len(clip) / RATE) / window * 1.02)
            clip = synth(text, args.voice, rate)
        i = int(start * RATE)
        clip = clip[: len(track) - i]
        track[i: i + len(clip)] += clip
        print(f"{start:5.1f}-{end:5.1f}s  {len(clip)/RATE:4.2f}s  rate {rate:.2f}  {text}", file=sys.stderr)

    pcm = (np.clip(track, -1, 1) * 32767).astype(np.int16)
    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    with wave.open(args.out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(pcm.tobytes())
    print(args.out)


if __name__ == "__main__":
    main()
