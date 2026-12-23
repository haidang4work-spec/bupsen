#!/usr/bin/env python3
"""Synthesised key clicks, falling ingredients and simmering, timed from timeline.js. Usage: foley.py out.wav"""
import json, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
SR = 48000; rng = np.random.default_rng(4)
s = (Path(__file__).parent.parent / "timeline.js").read_text(); T = json.loads(s[s.index("{"):s.rindex("}") + 1])
at = {b["key"]: b["start"] for b in T["beats"]}; out = np.zeros(int(T["duration"] * SR))
def add(t, x, g):
    i = int(t * SR); x = x[:max(0, len(out) - i)]
    if i >= 0: out[i:i + len(x)] += g * x
def band(x, lo, hi): return sosfilt(butter(2, [lo, hi], "bandpass", fs=SR, output="sos"), x)
def click(t, g=.16):                                   # membrane key: short tick plus a dull body
    n = np.arange(int(.09 * SR)) / SR; add(t, band(rng.normal(size=len(n)), 900, 4200) * np.exp(-n * 160) + .8 * np.sin(2 * np.pi * 210 * n) * np.exp(-n * 70), g)
def beep(t, d=.11, g=.045):
    n = np.arange(int(d * SR)) / SR; add(t, np.sin(2 * np.pi * 2050 * n) * np.minimum(1, np.minimum(n, d - n) / .008), g)
def drop(t, f, g):
    n = np.arange(int(.12 * SR)) / SR; add(t, np.sin(2 * np.pi * f * n) * np.exp(-n * 55) + .4 * band(rng.normal(size=len(n)), 300, 1800) * np.exp(-n * 90), g)
# same key presses as index.html
order = "eco plain premium quick limited long brown porridge bporridge gaba multi sweet mixed sushi soup cake clean".split(); cur = 1; n = len(order)
for i in range(4): click(at["arrows"] + .75 + i * .55)
for i in range(4): click(at["arrows"] + 3.05 + i * .3)
for b in T["beats"]:
    k = b["key"]
    if k in order and k != "plain":
        d = (order.index(k) - cur) % n; d = d - n if d > n / 2 else d; c = abs(d); gap = min(.3, .75 / c)
        for i in range(c): click(b["start"] - .15 - gap * (c - 1 - i), .16 if i == c - 1 else .09)
        cur = order.index(k)
for t in (at["start"] + .25, at["start"] + 1.45, at["timer"] + .25, at["timer"] + 1.35): click(t); beep(t + .03)
for key, m, span, lo in (("mixed", 41, 1.0, 330), ("porridge", 16, .9, 620), ("soup", 54, 1.3, 170)):
    for i in range(m): drop(at[key] - .02 + .42 + span * i / m, lo * (1 + .5 * rng.random()), .05 if key != "porridge" else .03)
d = 5.2; n_ = int(d * SR); env = np.clip(np.minimum(np.arange(n_), n_ - np.arange(n_)) / (.8 * SR), 0, 1); x = .05 * band(rng.normal(size=n_), 150, 900)
for t in np.cumsum(rng.exponential(.045, 110)):
    if t < d - .1: k = np.arange(int(.05 * SR)) / SR; f = 260 + 500 * rng.random(); i = int(t * SR); x[i:i + len(k)] += .22 * rng.random() * np.sin(2 * np.pi * (f + 1800 * k) * k) * np.exp(-k * 75)
add(at["soup"] + .2, x * env, .55)
wavfile.write(sys.argv[1], SR, (np.clip(out, -1, 1) * 32767).astype(np.int16))
