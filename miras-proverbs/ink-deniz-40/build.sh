#!/bin/sh
# Rebuild the 40 s "Ýüz eşidenden, bir gören ýagşy.": render the picture, add a silent track, then the Sorama bed and the Miras logo.
# Needs the Lemo-Opuscar library (LIB). SONG = path to the Çary Hekimow "Sorama" mp3 (not kept in the repo).
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 30 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
ffmpeg -y -loglevel error -i "$HERE/out/video.mp4" -f lavfi -i anullsrc=r=48000:cl=stereo \
  -map 0:v -map 1:a -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -shortest "$HERE/out/silent.mp4"
ffmpeg -y -loglevel error -ss 38.5 -i "$HERE/out/silent.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
# song from 0:21, silent on the bar at 1:01.48 (under the logo); then the Miras logo with its own sound
"$LIB/.venv/bin/python" "$HERE/../../miras/finish_reel.py" "$HERE/out/silent.mp4" "$HERE/ink-deniz-40-miras.mp4" \
  --music "${SONG:?set SONG to the Sorama mp3}" --music-start 21 --music-end 61.48
