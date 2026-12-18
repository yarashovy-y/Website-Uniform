#!/bin/sh
# One command: rebuild the film from source. Needs the Lemo-Opuscar library (LIB) with its core + voice packages.
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
cd "$LIB"
"$PY" core/tts/tts.py "$HERE/lines.json" "$HERE/voice"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 30 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
"$PY" "$HERE/mix.py"
"$PY" "$HERE/master.py" "$HERE/out/mix.wav" "$HERE/out/master.wav"
# mux (ffmpeg 6 compatible; core/render/mux.sh needs ffmpeg 7)
ffmpeg -y -loglevel error -i "$HERE/out/video.mp4" -i "$HERE/out/master.wav" -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -vf "noise=alls=3:allf=t" -r 30 \
  -c:a aac -b:a 192k -shortest -movflags +faststart "$HERE/toddler-sleep-reel.mp4"
ffmpeg -y -loglevel error -ss 35 -i "$HERE/toddler-sleep-reel.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "built $HERE/toddler-sleep-reel.mp4"
# end card: the Miras logo animation with its own sound
"$PY" "$HERE/../miras/finish_reel.py" "$HERE/toddler-sleep-reel.mp4" "$HERE/toddler-sleep-reel-miras.mp4"
