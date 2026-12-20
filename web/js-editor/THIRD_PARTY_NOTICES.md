# Pinned JavaScript editor: notices and source

MicroBlocks 3.0.5-pilot is developed at https://codeberg.org/MicroBlocks/smallvm.
This package uses a pinned snapshot from https://github.com/djzrs/smallvm-frok.
Two files in the snapshot differ from the published pilot. The package uses
the official 3.0.5 copies of `engine/mb-compiler.js` and `engine/mb-editor.js`
from https://microblocks.fun/run-pilot/engine/. Each engine file is included
unchanged in source form. `source-manifest.json` records the exact snapshot,
original Git blob IDs, download URLs for the two separate files, sizes and
SHA-256 digests. Local editor adaptations are in `web/js-editor/` on the
MicroBlocks-Zephyr main branch. Keep these notices with redistributed files.

- MicroBlocks editor engine and relevant local adaptations: MPL-2.0; preserve
  each source header. The upstream notice and full MPL text are under
  `licenses/upstream/`.
- `engine/mb-blocks.js`: Jens Moenig's source header explicitly licenses this
  Snap-derived file for MicroBlocks under MIT (26 August 2026) and contains the
  complete permission notice.
- `engine/morphic.js`: its source header explicitly records Jens Moenig's
  MIT license for use in MicroBlocks (17 October 2026), alongside the original
  Snap AGPL notice. Preserve the complete header, including both statements.
- `lib/marked.umd.js`: MarkedJS / Christopher Jeffrey, MIT, with its upstream
  copyright header retained.
- `lib/FileSaver.js`: Eli Grey, MIT, with its upstream copyright header and
  license source link retained.
- `lib/usbDfuDevice.js`: Silicon Witchery AB, ISC; full notice in that source.
- `lib/webUSBSerial.js` is Google's Web Serial polyfill under Apache-2.0.
  The full license accompanies this package in `licenses/Apache-2.0.txt`.
- `lib/webUSBBridges.js` is distributed under MPL-2.0.
- Local packaging tools: MIT, see `licenses/LOCAL-MIT.txt`.

Source headers and individual asset notices govern their respective files;
the repository's root MPL notice does not replace third-party notices. The
Pages touch editor additionally bundles Boardie, a browser build of SmallVM
430. Its source reference, reproducible build instructions and notices are
in `simulator/README.md`. It does not install firmware on a physical device.
