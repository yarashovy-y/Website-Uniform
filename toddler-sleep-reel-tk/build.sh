#!/bin/sh
# Rebuild the Turkmen-subtitle cut: no narration; music bed from the Sorama mp3, then the Miras logo.
# Needs the Lemo-Opuscar library (LIB). SONG = path to the Çary Hekimow "Sorama" mp3 (not kept in the repo).
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 30 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
ffmpeg -y -loglevel error -i "$HERE/out/video.mp4" -f lavfi -i anullsrc=r=48000:cl=stereo \
  -map 0:v -map 1:a -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -vf "noise=alls=3:allf=t" -r 30 \
  -c:a aac -b:a 128k -shortest -movflags +faststart "$HERE/out/silent.mp4"
ffmpeg -y -loglevel error -ss 35 -i "$HERE/out/silent.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
# song from 0:21, faded to silence on the bar at 1:01.48; then the Miras logo with its own sound
"$LIB/.venv/bin/python" "$HERE/../miras/finish_reel.py" "$HERE/out/silent.mp4" "$HERE/toddler-sleep-reel-tk-miras.mp4" \
  --music "${SONG:?set SONG to the Sorama mp3}" --music-start 21 --music-end 61.48
