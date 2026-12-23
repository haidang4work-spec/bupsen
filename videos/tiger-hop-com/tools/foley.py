#!/usr/bin/env python3
"""Synthesised natural sounds (pouring, dripping, rice, lids) timed from timeline.js -> foley wav."""
import json, sys, wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt
ROOT = Path(__file__).resolve().parents[1]; SR = 48000; rng = np.random.default_rng(7)
s = (ROOT / "timeline.js").read_text(encoding="utf-8"); TL = json.loads(s[s.index("{"):s.rindex("}") + 1])
at = {b["key"]: b["start"] for b in TL["beats"]}; out = np.zeros(int(TL["duration"] * SR))
def add(t, x, g):
    i = int(t * SR); n = min(len(x), len(out) - i)
    if n > 0: out[i:i + n] += g * x[:n]
def band(x, lo, hi): return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
def env(n, a, r):
    e = np.ones(n); a, r = int(a * SR), int(r * SR); e[:a] = np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r); return e
def bubble(f, d=.05):
    t = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * (f * t + f * 2.2 * t * t)) * np.exp(-t * 70) * np.minimum(1, t * 900)
def water(t, d, g, f0=500, f1=900, rate=70):
    n = int(d * SR); w = band(rng.standard_normal(n), 350, 2600) * .22 * (1 + .4 * np.interp(np.arange(n), np.linspace(0, n, 40), rng.standard_normal(40)))
    for _ in range(int(d * rate)):
        p = rng.random(); i = int(p * (n - 3000)); b = bubble((f0 + (f1 - f0) * p) * rng.uniform(.7, 1.6)); w[i:i + len(b)] += b * rng.uniform(.1, .5)
    add(t, w * env(n, .12, .3), g)
def drips(t, d, g, rate=11):
    for _ in range(int(d * rate)): add(t + rng.random() * d, bubble(rng.uniform(900, 1900), .06), g * rng.uniform(.4, 1))
def thud(t, g, f=170):                                     # plastic lid seating
    x = np.arange(int(.16 * SR)) / SR; add(t, np.sin(2 * np.pi * f * x) * np.exp(-x * 45) + .5 * band(rng.standard_normal(len(x)), 700, 3200) * np.exp(-x * 110), g)
def click(t, g):
    for k, q in ((0, 1), (.035, .6)): x = np.arange(int(.05 * SR)) / SR; add(t + k, band(rng.standard_normal(len(x)), 1500, 6500) * np.exp(-x * 160), g * q)
def twist(t, d, g):
    n = int(d * SR); add(t, band(rng.standard_normal(n), 500, 1900) * (.55 + .45 * np.sin(np.arange(n) / SR * 2 * np.pi * 7)) * env(n, .15, .2), g)
def grains(t, d, g):
    n = int(d * SR); w = np.zeros(n)
    for _ in range(int(d * 420)):
        i = rng.integers(0, n - 900); x = np.arange(700) / SR; w[i:i + 700] += np.sin(2 * np.pi * rng.uniform(1400, 3800) * x) * np.exp(-x * 420) * rng.uniform(.1, .5)
    add(t, w * env(n, .3, .5), g)
L, R, C, F = at["leak"], at["reason"], at["ricecut"], at["fillsoup"]
water(.6, L - .4 - .6, .5); thud(L + .95, .4); water(L + 2.1, R - L - 1.9, .16, 700, 700, 30); drips(L + 2.2, R - L - 1.8, .22)
o = at["open"]; click(o + .7, .3); thud(o + 2.8, .28, 130)
for i in range(4): thud(o + 1.75 + i * .82 + 1.38, .26, 160 + 12 * i)
water(C + 3.2, 2.2, .16, 700, 700, 30); drips(C + 3.4, 2.1, .2)
twist(at["soupcut"] + .15, 1.7, .12)
f = at["fillrice"]; grains(f + .6, 2.4, .2); thud(f + 3.95, .4)
water(F + .3, 1.95, .5, 650, 950); twist(F + 3.2, 1.6, .13)
d = at["filldish"]
for k in (.5, .85, 1.2, 1.6, 2.0): thud(d + k, .15, 120)
thud(d + 3.4, .28); thud(d + 3.7, .28)
k = at["stack"]
for i in range(4): thud(k + 1.0 + i * .9, .34, 150 + 10 * i)
thud(k + 4.85, .4, 120); click(k + 6.1, .5)
thud(at["upright"] + 3.35, .3, 95); thud(at["r1"] + 2.15, .3); twist(at["r2"] + 1.15, 1.4, .11)
x = (np.clip(out, -1, 1) * 32767 * .8).astype("<i2")
with wave.open(sys.argv[1], "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(x.tobytes())
