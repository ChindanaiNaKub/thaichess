#!/usr/bin/env bash
# Synthesizes the license-clean promo audio bed from scratch with ffmpeg:
# a warm ambient pad (D add9 sines), soft wood clicks on each demo move,
# and a soft chime on the Play now tap. Output: public/audio/promo-bed.wav
set -euo pipefail

cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p public/audio

ffmpeg -hide_banner -loglevel error -y \
  -f lavfi -i "sine=frequency=73.42:duration=15:sample_rate=48000" \
  -f lavfi -i "sine=frequency=110:duration=15:sample_rate=48000" \
  -f lavfi -i "sine=frequency=146.83:duration=15:sample_rate=48000" \
  -f lavfi -i "sine=frequency=185:duration=15:sample_rate=48000" \
  -f lavfi -i "sine=frequency=220:duration=15:sample_rate=48000" \
  -f lavfi -i "sine=frequency=329.63:duration=15:sample_rate=48000" \
  -filter_complex "[0]volume=0.30,tremolo=f=0.12:d=0.25[a0];[1]volume=0.22,tremolo=f=0.17:d=0.3[a1];[2]volume=0.16,tremolo=f=0.11:d=0.35[a2];[3]volume=0.10,tremolo=f=0.21:d=0.4[a3];[4]volume=0.09,tremolo=f=0.15:d=0.4[a4];[5]volume=0.045,tremolo=f=0.1:d=0.5[a5];[a0][a1][a2][a3][a4][a5]amix=inputs=6:normalize=0,lowpass=f=1400,aecho=0.8:0.6:70|140:0.25|0.15,volume=0.45,afade=t=in:st=0:d=1.2,afade=t=out:st=13.4:d=1.6,pan=stereo|c0=c0|c1=c0[bed]" \
  -map "[bed]" "$tmp/bed.wav"

ffmpeg -hide_banner -loglevel error -y \
  -f lavfi -i "sine=frequency=520:duration=0.08:sample_rate=48000" \
  -af "afade=t=out:st=0:d=0.08:curve=exp,lowpass=f=2400,volume=0.30" "$tmp/click.wav"

ffmpeg -hide_banner -loglevel error -y \
  -f lavfi -i "sine=frequency=659.25:duration=0.9:sample_rate=48000" \
  -af "afade=t=out:st=0:d=0.9:curve=exp,lowpass=f=3000,volume=0.16" "$tmp/chime.wav"

fc="[1]asplit=11[c0][c1][c2][c3][c4][c5][c6][c7][c8][c9][c10];[2]asplit=2[ch0][ch1];"
mix="[0]"
i=0
# Hook assemble tick (0.45s) + 10 demo move clicks (frames 85, 96, ... 184 at 30 fps).
for ms in 450 2833 3200 3567 3933 4300 4667 5033 5400 5767 6133; do
  fc="${fc}[c${i}]adelay=${ms}|${ms}[d${i}];"
  mix="${mix}[d${i}]"
  i=$((i + 1))
done
# CTA chime on the Play now tap (13.13s) and a soft accent when the URL lands (2.85s).
fc="${fc}[ch0]adelay=13133|13133[dc0];[ch1]adelay=2850|2850[dc1];"
mix="${mix}[dc0][dc1]amix=inputs=14:normalize=0,volume=5,alimiter=limit=0.8,afade=t=in:st=0:d=0.1,afade=t=out:st=14.3:d=0.7[aout]"

ffmpeg -hide_banner -loglevel error -y \
  -i "$tmp/bed.wav" -i "$tmp/click.wav" -i "$tmp/chime.wav" \
  -filter_complex "$fc$mix" -map "[aout]" -t 15 \
  -ar 48000 -ac 2 -c:a pcm_s16le public/audio/promo-bed.wav

echo "Wrote public/audio/promo-bed.wav"
