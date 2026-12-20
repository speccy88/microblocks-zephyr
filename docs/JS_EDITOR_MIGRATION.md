# MicroBlocks JavaScript editor and SmallVM source updates

The 2026-12-20 update pairs **IDE 3.0.5-pilot** with **SmallVM v430**.
These are the versions published in the [pilot version file](https://microblocks.fun/run-pilot/versions)
on that date. The pilot is a preview release. A source or editor update
does not install firmware on any device.

## Source inventory

| Component | Source manifest | Source revision |
|---|---|---|
| JavaScript editor | [editor-js.json](../dependencies/editor-js.json) | `b8b0b5ab18e74a36ae76962f0eb43ca30d644325` plus two published scripts |
| SmallVM v430 | [smallvm-v430.json](../dependencies/smallvm-v430.json) | `b8b0b5ab18e74a36ae76962f0eb43ca30d644325` |
| Historical GP 2.5.8 assets | [ide-assets.json](../dependencies/ide-assets.json) | `70690291ac44a5c3a50dce572ee0c29ba99dc57f` |

The upstream project is [MicroBlocks/smallvm](https://codeberg.org/MicroBlocks/smallvm).
Codeberg denied the cloud environment access during this update. The commit
above for the editor and VM identifies a [GitHub mirror import](https://github.com/djzrs/smallvm-frok/commit/b8b0b5ab18e74a36ae76962f0eb43ca30d644325).
Its `app/versions` and `vm/version.h` agree with the pilot version numbers.

Two JavaScript files in that import differ from the published pilot. The build
uses the exact published [compiler](https://microblocks.fun/run-pilot/engine/mb-compiler.js)
and [editor](https://microblocks.fun/run-pilot/engine/mb-editor.js) stored in
[third_party/microblocks-3.0.5](../third_party/microblocks-3.0.5).
The mirror compiler assigns Jacdac to primitive set 22, which this port uses
for MicroDuck. The released compiler leaves that index free. Each replacement
record includes the download URL, local path, size and SHA-256 digest, plus
the original mirror blob ID, size, path and SHA-256 digest. Builds use the
pinned files even when the public pilot changes.

The package reads the editor from `app/` and includes the root `Examples`,
`Libraries` and `translations` trees. The original `app/microblocks.html`
is named `purejs.html` in the source inventory. The generated entries are
`index.html` and `microblocks.html`. They read versions locally, omit usage
reporting and skip the upstream service worker to avoid cached copies of
the wrong target assets. The build generates `files.txt` from packaged paths.
It excludes the upstream firmware directories and the GP WebAssembly runtime.

## Build and test the Linux editor

Run these commands from the repository root with Git, Python 3 and Node.js 24.
Use a new directory for the editor output. Only the fetch step needs network
access. Both the editor and runtime builders read Git objects directly.

```sh
src=build-artifacts/pilot-source
editor=build-artifacts/pilot-editor
git init "$src"
git -C "$src" fetch --no-tags --depth=1 https://github.com/djzrs/smallvm-frok.git \
  b8b0b5ab18e74a36ae76962f0eb43ca30d644325
python3 tools/package_js_editor.py --source "$src" --output "$editor"
JS_EDITOR_UPSTREAM="$src" NODE_BINARY=node \
  python3 -m unittest discover -s tests -p test_js_editor_migration.py -v
python3 linux/arm64/build.py --upstream "$src" --output build-artifacts/pilot-vm --test
```

For a private session on a Linux host with the bridge dependencies installed,
start the foreground supervisor with a new data directory.

```sh
python3 linux/arm64/session.py --binary build-artifacts/pilot-vm/smallvm \
  --editor build-artifacts/pilot-editor --data build-artifacts/pilot-session --port 18876
```

Open [the local editor](http://127.0.0.1:18876/) and select **Connect local VM**.
Use **Close local link** to close the connection without starting the program.
The Linux adapter only accepts the loopback origin and checks for the bridge's
`ready` message before accepting binary frames. Limits are 4 KiB per frame,
128 KiB buffered input and 32 KiB queued output.

The December cloud checks used a native x86-64 Linux build. They covered
compiler output, VM uploads, CRC checks, reconnects, project save and reopen,
a 13×8 matrix default, and the six MicroDuck libraries with 140 functions.
Chromium connected to the local VM and imported those libraries. Physical
ARM64, Zephyr and robot tests require their own evidence.

## Review a future update

1. Fetch an exact commit into a separate source cache. Verify its provenance,
   editor version and VM version against the intended release. If the source
   repository changes, update the source reader and both manifests together.
2. Generate the candidate in a new file. This command leaves the active
   manifest and all Git references unchanged.

   ```sh
   python3 tools/sync_js_editor.py --source /path/to/smallvm-git \
     --commit EXACT_COMMIT --candidate /new/path/editor-js.candidate.json
   ```

3. Compare the candidate with `dependencies/editor-js.json`. The two local
   replacements apply only to the December commit. Check engine differences
   against the intended distribution, including opcode numbers, primitive
   set assignments, custom slots, connection behavior and autosave.
4. Review the HTML startup anchors, asset aliases, notices and every changed
   license. Keep the mobile source template byte-identical to the pinned
   entry. Preserve [third-party notices](../web/js-editor/THIRD_PARTY_NOTICES.md).
5. Adopt reviewed pins on `main`, then run `python3 tools/validate.py`,
   the editor tests, native VM tests and browser checks for affected profiles.
   Preserve dated hardware results separately from new test results.

## Historical integration records

The October 2026 migration used an earlier development editor and SmallVM v417.
The [integration record](MAIN_CONSOLIDATION.md) describes the move to a single
`main` branch. The [source inventory](../evidence/2026-10-27/js-editor-migration/branch-inventory.json),
[project round trip](JS_PROJECT_ROUNDTRIP.md),
[matrix adapter](JS_MATRIX_ADAPTER.md),
[typed libraries](JS_TYPED_LIBRARIES.md) and
[Pi 5 lifecycle assessment](RASPBERRY_PI_5_STANDALONE.md) retain earlier evidence.
