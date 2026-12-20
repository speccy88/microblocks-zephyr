#!/bin/sh
# Build the two Boardie browser runtime files in the current directory.
# Use a clean MicroBlocks checkout and Emscripten 4.0.23 on PATH.
set -eu
src=${1:?usage: build.sh path/to/smallvm}
emcc --version | head -1 | grep -F '4.0.23' >/dev/null || { echo 'Expected Emscripten 4.0.23' >&2; exit 1; }
# Keep the simulated file system, display, buttons and tone playback.
# Exclude network and WebMIDI. Remove microphone access while retaining
# key-based touchRead and the upstream sensor stubs. Leave sources intact.
tmp=$(mktemp -d ./boardie.XXXXXXXX)
trap 'rm -f "$tmp/sensors.c"; rmdir "$tmp"' EXIT
sed -e '/^\/\/ Microphone input$/,/^\/\/ Stubs$/d' -e '/{"microphone", primMicrophone}/d' \
  "$src/boardie/boardieSensorPrims.c" > "$tmp/sensors.c"
printf '\nvoid addNetPrims(void) {}\nvoid addSerialPrims(void) {}\n' >> "$tmp/sensors.c"

emcc -std=gnu99 -Wall -O3 \
  -Wno-shift-negative-value -Wno-format -Wno-unused-function -Wno-macro-redefined \
  -DGNUBLOCKS -sENVIRONMENT=web \
  -sINITIAL_MEMORY=16MB -sALLOW_MEMORY_GROWTH=1 -sMAXIMUM_MEMORY=256MB \
  -sWASM=1 -sEXPORTED_FUNCTIONS=_main,_getScripts,_taskSleep \
  -I "$src/vm" "$src/boardie/boardie.c" "$src"/vm/*.c \
  "$src/boardie/boardieIOPrims.c" "$src/boardie/boardieOutputPrims.c" \
  "$src/boardie/boardieTftPrims.c" \
  "$tmp/sensors.c" "$src/boardie/boardieFilePrims.c" \
  -o run_boardie.js
