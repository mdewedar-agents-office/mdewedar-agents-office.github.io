#!/bin/sh
# Publish office updates by git push. Needs a GitHub token file (never commit it):
#   TOKEN_FILE=/path/to/token sh publish.sh [--video SRC.mp4 --id v1] [--data new.json]
# Steps: compress video to ~8MB H.264/AAC faststart -> videos/<id>.mp4, merge new.json into office.json,
# prune videos older than 14 days, commit, push.
set -e
cd "$(dirname "$0")"
: "${TOKEN_FILE:?set TOKEN_FILE}"
A=$(mktemp); printf '#!/bin/sh\ncase "$1" in Username*) echo mdewedar-agents-office;; *) cat %s;; esac\n' "$TOKEN_FILE" > "$A"; chmod 700 "$A"
export GIT_ASKPASS="$A" GIT_TERMINAL_PROMPT=0
git pull -q --rebase origin main
while [ $# -gt 0 ]; do case "$1" in --video) V=$2; shift 2;; --id) ID=$2; shift 2;; --data) D=$2; shift 2;; *) shift;; esac; done
if [ -n "$V" ]; then mkdir -p videos
  DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V"); BR=$(python3 -c "print(max(300,int(8*8192/ max(1,float('$DUR')) - 96)))")
  ffmpeg -loglevel error -y -i "$V" -c:v libx264 -preset medium -b:v ${BR}k -maxrate ${BR}k -bufsize $((BR*2))k -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart "videos/$ID.mp4"; fi
if [ -n "$D" ]; then python3 merge_events.py office.json "$D" > /tmp/office_out.json && cp /tmp/office_out.json office.json; fi
find videos -name '*.mp4' -mtime +14 -delete 2>/dev/null || true
git add -A; git commit -qm "office update $(date -u +%FT%TZ)" || true
git push -q origin main; rm -f "$A"; echo pushed
