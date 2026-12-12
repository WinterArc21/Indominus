#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export OPENBLAS_NUM_THREADS=1 LP_NUM_THREADS=2
python3 sound.py
W=1600 python3 -u film.py movie | ffmpeg -y -loglevel warning \
  -f rawvideo -pixel_format rgb24 -video_size 1600x900 -framerate 24 -i - \
  -i track.wav -vf 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' \
  -c:v libx264 -threads 2 -preset veryfast -crf 15 \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 \
  -c:a aac -b:a 256k -metadata title="Forest Crossing — Indominus rex & Indoraptor" \
  -movflags +faststart "${1:-rendered.mp4}"
