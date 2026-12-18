#!/bin/sh
# Rebuild the Turkmen-subtitle cut (no voice, no music): picture only, with a silent audio track.
# Needs the Lemo-Opuscar library (LIB). Add the logo afterwards with ./add_logo.sh.
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 30 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
ffmpeg -y -loglevel error -i "$HERE/out/video.mp4" -f lavfi -i anullsrc=r=48000:cl=stereo \
  -map 0:v -map 1:a -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -vf "noise=alls=3:allf=t" -r 30 \
  -c:a aac -b:a 128k -shortest -movflags +faststart "$HERE/toddler-sleep-reel-tk.mp4"
ffmpeg -y -loglevel error -ss 35 -i "$HERE/toddler-sleep-reel-tk.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "built $HERE/toddler-sleep-reel-tk.mp4"
