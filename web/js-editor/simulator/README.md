# Boardie browser simulator

The touch editor on Pages can use the existing MicroBlocks Boardie port in
place of a physical connection. The editor owns compilation, program sync and
execution controls. The iframe runs a local WebAssembly build of SmallVM v430.
It must never take over another connection, import a link into a board, expose
the site's storage or silently add example code. A session ends on close.
Minimizing or enlarging the panel must preserve its current program.

Verify the VM's handshake, the display after Run, A and B presses, Stop,
close/reopen and offline reload in a browser. Verify that a user explicitly
choosing the example on an empty workspace gets editable, undoable blocks.
The virtual 240 × 240 display supports MicroBlocks' 5 × 5 matrix and user LED.
GPIO, real sensors, networking and physical target extensions are out of scope.

## Runtime sources and notices

Boardie and SmallVM by John Maloney, Bernat Romagosa, Jens Mönig and the
MicroBlocks contributors. MPL-2.0. See the accompanying upstream license under
`../licenses/upstream/`. Source and license headers for this build are at
https://github.com/djzrs/smallvm-frok/tree/b8b0b5ab18e74a36ae76962f0eb43ca30d644325
in the `boardie` and `vm` directories. The simulator's reproducible build recipe
and local modifications are included in `build.sh`. From this directory with
Emscripten 4.0.23 on PATH and that exact source checkout, run
`sh build.sh /path/to/smallvm`. The generated files are `run_boardie.js` and
`run_boardie.wasm`. The Emscripten runtime is MIT / UIUC licensed, see
https://github.com/emscripten-core/emscripten/blob/4.0.23/LICENSE.

`boardie.js` and `adafruit_font.ttf` are copied unchanged from
`boardie/webfiles` and `boardie/font` in the same revision.
`boardieOutputPrims.c` includes Lancaster University's MIT-licensed
micro:bit font, see its source comment and https://github.com/lancaster-university/microbit-dal.

### MicroBitFont.cpp notice

The MIT License (MIT)

Copyright (c) 2016 British Broadcasting Corporation.
This software is provided by Lancaster University by arrangement with the BBC.

Permission is hereby granted, free of charge, to any person obtaining a
copy of this software and associated documentation files (the "Software"),
to deal in the Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, sublicense,
and/or sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL
THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.
