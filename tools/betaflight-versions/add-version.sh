#!/bin/bash
# Add a Betaflight release to Drone DB.
# usage: tools/betaflight-versions/add-version.sh <betaflight tag, e.g. 2027.6.1>
# Needs: git, make, gcc, python3, node. Builds the firmware simulator (SITL), reads every CLI setting
# (value, range, allowed values), fills the few the simulator doesn't compile from the source code,
# checks the slider math against the firmware, and writes versions/<id>.json + versions/manifest.json.
set -e
TAG="$1"; [ -n "$TAG" ] || { echo "usage: $0 <betaflight tag>"; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"; WORK="$HERE/work"; mkdir -p "$WORK"
ID=$(echo "$TAG" | sed -E 's/^v?([0-9]+\.[0-9]+)\..*/\1/')
SRC="$WORK/bf-$TAG"
[ -d "$SRC" ] || git clone -q --depth 1 --branch "$TAG" https://github.com/betaflight/betaflight "$SRC"
mkdir -p /tmp/fakesdk/bin
( cd "$SRC" && make TARGET=SITL ARM_SDK_DIR=/tmp/fakesdk -j2 EXTRA_FLAGS="-Wno-error -fcommon" > "$WORK/build-$ID.log" 2>&1 )
python3 "$HERE/names.py" "$ID" "$SRC" "$WORK"
( cd "$SRC" && rm -f eeprom.bin && (./obj/main/betaflight_SITL.elf > "$WORK/sitl-$ID.log" 2>&1 &) && sleep 6
  python3 "$HERE/extract.py" . "$WORK/$ID.json"
  python3 "$HERE/valid_simp.py" "$ID" "$WORK/simp-$ID.json" 12 || true
  pkill -f betaflight_SITL || true; rm -f eeprom.bin )
python3 "$HERE/gen_versions.py" > /dev/null
MISS=$(python3 -c "import json;print(','.join(json.load(open('$HERE/../../versions/$ID.json'))['missing']))")
[ -n "$MISS" ] && python3 "$HERE/static_fill.py" "$SRC" "$WORK/$ID.json" "$MISS"
python3 "$HERE/gen_versions.py" | grep "^$ID "
node "$HERE/check_simp.js" "$ID" || true
echo "Done: versions/$ID.json. If new settings were renamed, add them to REN in gen_versions.py."
