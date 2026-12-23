#!/usr/bin/env bash
# Mix voice + music + sound effects to -14 LUFS and put the audio into both MP4s.
# Reads out/tiger-hop-com-*.silent.mp4 (picture from build-film) and writes out/tiger-hop-com-*.mp4.
# Usage: tools/remix.sh [voice.wav]   (default: out/voice.wav)
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENGINE="${EXPLAINER_ROOT:-$HOME/.cache/doorlessai/explainer-video}"
VOICE="${1:-$DIR/out/voice.wav}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

DUR=$(node -e '
  const s = require("fs").readFileSync(process.argv[1], "utf8");
  const t = JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1));
  require("fs").writeFileSync(process.argv[2], JSON.stringify(t.events));
  console.log(t.duration);
' "$DIR/timeline.js" "$TMP/events.json")

python3 "$DIR/tools/mix.py" "$ENGINE/core/audio/mix_master.py" --duration "$DUR" --bgm minimal_pad --bgm-gain .22 \
  --events-json "$TMP/events.json" --voice "$VOICE" --out "$TMP/mix.wav"

# Lay the natural sounds (pouring, drips, lids) under the voice, then set the level again
python3 "$DIR/tools/foley.py" "$TMP/foley.wav"
ffmpeg -loglevel error -y -i "$TMP/mix.wav" -i "$TMP/foley.wav" -filter_complex \
  "[1:a]volume=0.75,pan=stereo|c0=c0|c1=c0[f];[0:a][f]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]" \
  -map "[a]" "$TMP/mix2.wav"
mv "$TMP/mix2.wav" "$TMP/mix.wav"

for f in tiger-hop-com-9x16 tiger-hop-com-16x9; do
  src="$DIR/out/$f.silent.mp4"; [ -f "$src" ] || src="$DIR/out/$f.mp4"
  [ -f "$src" ] || { echo "skip $f (no picture yet)"; continue; }
  ffmpeg -loglevel error -y -i "$src" -i "$TMP/mix.wav" \
    -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$TMP/$f.mp4"
  mv "$TMP/$f.mp4" "$DIR/out/$f.mp4"
  echo "wrote out/$f.mp4"
done
