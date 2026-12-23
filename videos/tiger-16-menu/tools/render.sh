#!/usr/bin/env bash
# Render the picture in slices (3 at a time) -> out/tiger-16-menu-{9x16,16x9}.silent.mp4
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; PARTS="${1:?usage: render.sh <work dir>}"; mkdir -p "$PARTS"
FRAMES=$(node -e 'const s=require("fs").readFileSync(process.argv[1],"utf8");console.log(Math.round(JSON.parse(s.slice(s.indexOf("{"),s.lastIndexOf("}")+1)).duration*30))' "$DIR/timeline.js")
N=8
for a in 9:16 16:9; do for i in $(seq 0 $((N-1))); do
  s=$((FRAMES*i/N)); e=$((FRAMES*(i+1)/N))
  echo "$a $(node -p "$s/30") $(node -p "($e-$s)/30") $PARTS/${a/:/x}-$i.mp4"
done; done | xargs -P 3 -L 1 node "$DIR/tools/render_part.mjs"
for x in 9x16 16x9; do
  for i in $(seq 0 $((N-1))); do echo "file '$PARTS/$x-$i.mp4'"; done > "$PARTS/$x.txt"
  ffmpeg -loglevel error -y -f concat -safe 0 -i "$PARTS/$x.txt" -c copy "$DIR/out/tiger-16-menu-$x.silent.mp4"
done
