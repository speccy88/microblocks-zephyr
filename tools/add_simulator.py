"""Bundle the local browser-only Boardie build. See web/js-editor/simulator/README.md."""
# SPDX-License-Identifier: MIT
import hashlib
from pathlib import Path

EDITOR = Path(__file__).resolve().parents[1] / 'web/js-editor'
PINNED = {
    'run_boardie.js': '25111c5596740799c5405c04d631d8a24cd0133e337bebc79a563c9dc1e1dc31',
    'run_boardie.wasm': '597d6275d970d65641b620b0c30936df9ab77232940aa71963f749a14451651a',
    'boardie.js': '916eb6d7b276349f44cf82fe8f76dc334d1c60326d8be2c6615dcfd4500617ea',
    'adafruit_font.ttf': '27d14606ec63400e00e8830bde9671d93ad6578a9d5c83ad961adef9a48cf9d1',
}


def simulator_assets():
    files = {name: (EDITOR / name).read_bytes() for name in ('simulator.js', 'simulator.css')}
    for name in (*PINNED, 'vm.html', 'host.js', 'build.sh', 'README.md', 'Emscripten-LICENSE.txt'):
        raw = (EDITOR / 'simulator' / name).read_bytes()
        if name in PINNED and hashlib.sha256(raw).hexdigest() != PINNED[name]:
            raise ValueError(f'Review changed Boardie runtime {name}')
        files['simulator/' + name] = raw
    return files
