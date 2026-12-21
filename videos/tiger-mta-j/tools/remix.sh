#!/usr/bin/env bash
# Mix voice + music + sound effects to -14 LUFS and put the audio into both MP4s.
# Reads out/tiger-mta-j-*.silent.mp4 (picture from build-film) and writes out/tiger-jpw-g-*.mp4.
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

python3 "$ENGINE/core/audio/mix_master.py" --duration "$DUR" --bgm editorial_pulse \
  --events-json "$TMP/events.json" --voice "$VOICE" --out "$TMP/mix.wav"

for f in tiger-mta-j-9x16 tiger-mta-j-16x9; do
  src="$DIR/out/$f.silent.mp4"; [ -f "$src" ] || src="$DIR/out/$f.mp4"
  ffmpeg -loglevel error -y -i "$src" -i "$TMP/mix.wav" \
    -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$TMP/$f.mp4"
  mv "$TMP/$f.mp4" "$DIR/out/$f.mp4"
  echo "wrote out/$f.mp4"
done
