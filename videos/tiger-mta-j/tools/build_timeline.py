#!/usr/bin/env python3
"""Voice-first timeline for the MTA-J vacuum-bottle explainer.

Reads ../script.json, speaks every beat with the offline Piper voice
vi_VN-vais1000-medium, and lays the beats end to end. Writes
  ../timeline.js   window.TIMELINE = {duration, scenes, beats, events}
  ../out/voice.wav 48 kHz mono narration aligned to the timeline

Usage: python3 build_timeline.py --model path/to/vi_VN-vais1000-medium.onnx [--speed 1.05]
"""
import argparse, io, json, sys, wave
from pathlib import Path

import numpy as np
from scipy.signal import resample_poly
from piper import PiperVoice, SynthesisConfig

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
RATE = 48000
LEAD_IN, GAP, SCENE_GAP, TAIL = 1.0, 0.9, 1.6, 4.5


def speak(voice, text, length_scale):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        voice.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=length_scale))
    buf.seek(0)
    with wave.open(buf) as w:
        rate = w.getframerate()
        pcm = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    pcm = resample_poly(pcm, RATE, rate).astype(np.float32)
    loud = np.nonzero(np.abs(pcm) > 0.01)[0]
    return pcm[max(0, loud[0] - 480): loud[-1] + 1440] if len(loud) else pcm


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--speed", type=float, default=1.05)
    args = ap.parse_args()

    script = json.loads((ROOT / "script.json").read_text(encoding="utf-8"))
    voice = PiperVoice.load(args.model)
    clips, t, prev_scene = [], LEAD_IN, None
    beats = []
    for i, b in enumerate(script["beats"]):
        if prev_scene is not None:
            t += SCENE_GAP if b["scene"] != prev_scene else GAP
        clip = speak(voice, b.get("say", b["text"]), 1 / args.speed)
        dur = len(clip) / RATE
        beats.append({**{k: v for k, v in b.items() if k != "say"}, "start": round(t, 3), "speechEnd": round(t + dur, 3)})
        clips.append((t, clip))
        print(f"{t:6.2f}s +{dur:4.2f}  {b['text']}", file=sys.stderr)
        t += dur
        prev_scene = b["scene"]
    duration = round(t + TAIL, 2)
    # Each beat's picture holds until the next beat starts.
    for a, nxt in zip(beats, beats[1:] + [None]):
        a["end"] = nxt["start"] if nxt else duration
    scenes = []
    for s_i, s in enumerate(script["scenes"]):
        mine = [b for b in beats if b["scene"] == s_i]
        scenes.append({**s, "start": mine[0]["start"], "end": mine[-1]["end"]})
    # Sound design: whoosh on scene cuts, soft pop on step changes, chime at the end.
    events = []
    for s in scenes[1:]:
        events.append({"t": round(s["start"] - .25, 2), "sfx": "whoosh", "gain": .4})
    for a, b in zip(beats, beats[1:]):
        if b["scene"] == a["scene"]:
            events.append({"t": round(b["start"], 2), "sfx": "pop", "gain": .22})
    events.append({"t": round(beats[-1]["start"], 2), "sfx": "chime", "gain": .4})

    tl = {"duration": duration, "scenes": scenes, "beats": beats, "events": events}
    (ROOT / "timeline.js").write_text("window.TIMELINE = " + json.dumps(tl, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")

    track = np.zeros(int(duration * RATE), dtype=np.float32)
    for start, clip in clips:
        i = int(start * RATE)
        track[i:i + len(clip)] += clip[: len(track) - i]
    peak = np.max(np.abs(track)) or 1
    (ROOT / "out").mkdir(exist_ok=True)
    with wave.open(str(ROOT / "out" / "voice.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes((track / peak * .9 * 32767).astype(np.int16).tobytes())
    print(f"duration {duration}s, {len(beats)} beats", file=sys.stderr)


if __name__ == "__main__":
    main()
