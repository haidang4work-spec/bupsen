#!/usr/bin/env bash
# Mix voice + music + sound effects to -14 LUFS and swap the audio in both MP4s.
# The picture is copied as is, so no re-render is needed.
# Usage: tools/remix.sh [voice.wav]   (default: out/voice.wav)
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENGINE="${EXPLAINER_ROOT:-$HOME/.cache/doorlessai/explainer-video}"
VOICE="${1:-$DIR/out/voice.wav}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Sound-effect events, taken from the scene file.
node -e '
  const s = require("fs").readFileSync(process.argv[1], "utf8");
  const b = s.slice(s.indexOf("events: ["), s.indexOf("]\n});", s.indexOf("events: [")) + 1);
  const ev = eval("(" + b.slice(8) + ")");
  require("fs").writeFileSync(process.argv[2], JSON.stringify(ev));
' "$DIR/index.html" "$TMP/events.json"

python3 "$ENGINE/core/audio/mix_master.py" --duration 48 --bgm editorial_pulse \
  --events-json "$TMP/events.json" --voice "$VOICE" --out "$TMP/mix.wav"

for f in tiger-ih-16x9 tiger-ih-9x16; do
  ffmpeg -loglevel error -y -i "$DIR/out/$f.mp4" -i "$TMP/mix.wav" \
    -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$TMP/$f.mp4"
  mv "$TMP/$f.mp4" "$DIR/out/$f.mp4"
  echo "updated out/$f.mp4"
done
