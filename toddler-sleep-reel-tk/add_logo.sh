#!/bin/sh
# Add the Miras logo animation, with its own sound, to the Turkmen reel.
#   ./add_logo.sh LOGO [SOUND]
# LOGO  : the logo animation (mp4/mov/webm/gif) - its own audio track is used - or a still image (png/jpg).
# SOUND : optional sound file (wav/mp3/m4a) when the logo file has no sound of its own, or is an image.
# Env   : POS=end (default) or start - where the logo plays; BG=black - colour around a non-9:16 logo;
#         HOLD=3 - seconds a still image is shown when no SOUND is given.
# The reel itself stays silent; the logo's sound is the only audio. Output: toddler-sleep-reel-tk-miras.mp4
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
REEL="$HERE/toddler-sleep-reel-tk.mp4"
LOGO="$1"; SOUND="$2"; POS=${POS:-end}; BG=${BG:-black}; HOLD=${HOLD:-3}
OUT="$HERE/toddler-sleep-reel-tk-miras.mp4"
[ -f "$LOGO" ] || { echo "usage: $0 LOGO [SOUND]"; exit 1; }
RD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$REEL")
case "$(echo "$LOGO" | tr 'A-Z' 'a-z')" in *.png|*.jpg|*.jpeg|*.webp) STILL=1 ;; *) STILL=0 ;; esac
if [ -n "$SOUND" ]; then LD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$SOUND")
elif [ "$STILL" = 1 ]; then LD=$HOLD
else LD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$LOGO"); fi
if [ "$STILL" = 1 ]; then LIN="-loop 1 -t $LD -i"; else LIN="-i"; fi
# logo audio: the separate SOUND, else the logo file's own track, else silence
if [ -n "$SOUND" ]; then AIN="-i $SOUND"; LA="[2:a]"
elif ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$LOGO" | grep -q .; then AIN=""; LA="[1:a]"
else echo "note: the logo file has no sound; pass the sound file as the 2nd argument"; AIN="-f lavfi -t $LD -i anullsrc=r=48000:cl=stereo"; LA="[2:a]"; fi
F="[0:v]fps=30,setsar=1,format=yuv420p[rv];\
[1:v]fps=30,scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=$BG,setsar=1,format=yuv420p,trim=duration=$LD,setpts=PTS-STARTPTS[lv];\
anullsrc=r=48000:cl=stereo,atrim=duration=$RD[ra];\
${LA}aformat=sample_rates=48000:channel_layouts=stereo,atrim=duration=$LD,asetpts=PTS-STARTPTS[la];"
if [ "$POS" = start ]; then F="$F[lv][la][rv][ra]concat=n=2:v=1:a=1[v][a]"; else F="$F[rv][ra][lv][la]concat=n=2:v=1:a=1[v][a]"; fi
ffmpeg -y -loglevel error -i "$REEL" $LIN "$LOGO" $AIN -filter_complex "$F" -map "[v]" -map "[a]" \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "built $OUT ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s)"
