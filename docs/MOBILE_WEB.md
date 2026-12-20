# Touch editor on the website and board servers

## Editor version and browser behavior

The mobile package uses the [MicroBlocks 3.0.5 pilot](MICROBLOCKS_3_0_5.md)
and the shared iPhone touch controls. The editor reads the local version file
and the integration tests use SmallVM 430. GitHub Pages embeds styles and
startup scripts in the touch editor document, retaining each source name
and content hash. A missing stylesheet request can no longer stop Safari
at the loading screen. Embedded HTTP servers retain their existing plain
paths and sequential loader.
Generated entry points omit the upstream service worker and usage reporting.
Only the public touch editor registers the scoped offline worker described below.
See [Touch workspace and offline simulation](TOUCH_WORKSPACE.md) for the
current touch controls and simulator behavior.

- Detect a touch/mobile device and offer the optimized editor. Provide an
  explicit desktop/touch choice and remember an explicit choice when storage
  is available. Desktop visitors retain their normal editor. Mode changes
  protect unsaved work and do not overwrite existing GP project storage.
- Publish a self-contained `mobile/` subtree alongside the JavaScript desktop
  profiles. Adding mobile support changes the landing document and preserves
  the existing desktop files. All startup assets are local.
- Retain the 44-pixel targets, collapsible controls, anchored 50–250% pinch,
  panning, block dragging and insertion of the tested touch UI.
- Board-hosted touch mode can explicitly open the same-origin `/ws/vm` on
  supported RLCD, Fruit Jam and XRP firmware. Use the real browser WebSocket
  API, its real Origin, readiness marker, bounded queues and existing compiler.
  Do not impersonate an iOS native bridge or automatically connect to a board.
- GitHub Pages touch mode supports editing and local simulation. Its HTTPS origin cannot
  directly use the current plain-HTTP board endpoint or its exact board Origin.
  Offer the board's local website instead. Safari on iPhone has no Web Serial
  or Web Bluetooth path here. Propeller 2 stays desktop USB; P4 wireless stays
  unavailable. BLE, origin/security changes and remote WSS provisioning are
  outside this change.
- Board packaging adds verified compressed mobile assets only when a reviewed
  mobile source cache is supplied. Preserve legacy packaging when it is absent.
  Report flash/resource size changes and preserve bounded HTTP streaming. New
  installed board assets require rebuilding/updating firmware; this task does
  not authorize flashing or erasing a board.

Acceptance:

1. Verify source pins, local/offline assets, allowed landing-page differences,
   existing desktop asset hashes, routes including encoded library filenames,
   and board asset manifests. Never silently omit missing mobile assets.
2. Exercise mobile detection, explicit overrides, repeated mode/menu changes,
   project protection, six phone sizes/orientations, real gestures and browser
   connection limitations. Distinguish browser emulation and physical testing.
3. Check real same-origin browser WebSocket programming against the actual
   SmallVM over a loopback fixture, including version/ping, compiled result,
   CRC, stop/reconnect, interrupted links and a rejected foreign origin.
4. Run the repository validator and exact-head CI. For firmware changes, retain
   actual build evidence or state **not compiled**. Do not claim physical PASS.
5. Deploy Pages only through the existing supported workflow after confirming
   the live/default source has not advanced. Do not merge unrelated work,
   change repository/environment security, acquire credentials or overwrite a
   newer live version. Report any such blocker precisely. Verify the live
   entry points and retain screenshots if deployment succeeds.

## Installing the touch editor on iPhone

1. Open [the touch editor](https://speccy88.github.io/microblocks-zephyr/mobile/)
   in Safari while online. The editor menu includes **Install the app** with
   instructions and the current offline status.
2. Choose **Share**, then **Add to Home Screen**. Enable **Open as Web App**
   if shown, then tap **Add**. See [Apple’s instructions](https://support.apple.com/guide/iphone/iphea86e5236/ios).
3. Open MicroBlocks from the Home Screen once while online so that the app
   can prepare its own local copy. The editor, sample projects, translations,
   libraries and simulator can then load without a network connection.

The app opens the touch workspace in a standalone window. Safari and the
installed app can have separate storage. Export an important project as a
`.ubp` file before switching contexts or clearing browser data. The offline
cache contains only application files and does not back up projects.

### Offline build, updates and checks

`tools/mobile_pwa.py` includes the launcher manifest and icons under
`mobile/`. The app scope and start URL resolve relative to that manifest so
a Pages repository prefix is preserved. The app ID retains the original
published `/microblocks-zephyr/mobile/microblocks.html` identity. The icon source is
`web/mobile/pwa/blocks.svg`. Export it as square 180, 192 and 512 pixel PNGs
with Inkscape when changing the design.

The worker downloads one gzip bundle, verifies its SHA-256 against the build
index, and stores it in a versioned cache. Only exact static file paths under
the touch editor are served. The worker leaves other URLs, device traffic and
the desktop workspace alone. Board-hosted packages exclude the worker, offline
bundle and virtual board. If service workers, storage or gzip decompression
are unavailable, the editor remains usable online. A failed install leaves
the previous worker in place. Close all touch editor tabs and the installed
app, then reopen to activate a downloaded update without interrupting edits.
If an older offline copy stops at the loading screen, open
[the recovery entry](https://speccy88.github.io/microblocks-zephyr/mobile/start.html)
online. Its path bypasses the original worker's cached entry points while
preserving the app identity, local storage and project files. The worker
checks the cached archive length before serving slices and falls back to
the network when the previous archive can no longer be restored.

`tests/mobile_pwa_smoke.py` uses a Pages-style nested path. It checks the
installation sheet, shuts down the HTTP server, reopens the app, loads a
sample project file and library, starts the virtual board and rejects a
device URL. CI runs this test in Chromium and WebKit. Browser emulation
does not establish installation or device behavior on a physical iPhone.

## Mobile usability follow-up - 2026-11-01

Start from published `a651529d24c3f7ae10c6f9f5acd884c1dda57641`.
The supplied screenshots show French selected while mobile chrome stays English,
and clipped palette blocks with truncated category names. Keep the pinned engine,
desktop editor, transport and security policy unchanged. Bind mobile text and
accessible labels to the existing locale lifecycle; use official translations
where available and supplementary French, German and Spanish phone strings,
with an English fallback for missing translations. Preserve project text and
language preference across reloads.

Provide a visible 44-pixel palette resize grip, keyboard resizing, a temporary
wide palette, and readable category/library names. Retain workspace space and
collapse the palette after a successful block drop. Clamp widths after rotation.
During pinch, change the scene scale continuously using cached block drawings;
relayout text once on lift. Do not reset an unchanged canvas or present a cleared
bitmap between scale and pan. Navigation must not sync code to the VM.

Acceptance: actual browser language switching/reload, long names and blocks,
resize gestures, six phone sizes/orientations, continuous pinch frames, anchor
accuracy, limits, cancellation, one-finger continuation, and block drag/insertion
at several scales. Run the validator, existing browser/transport tests and
exact-head CI before publishing through the existing main-only Pages workflow.
Verify public asset hashes and behaviors after publication. Browser emulation
does not establish physical iPhone frame rate or Safari device behavior.

## Build and use

The touch controls live in `web/js-editor/iphone-*`. The `web/mobile/` directory
adds browser transport, local loading and layout choice. Prepare the source
cache in a new output directory. The build checks the Git snapshot and the
official release scripts against [the editor manifest](../dependencies/editor-js.json).

```sh
python tools/prepare_mobile_editor.py --archive build-artifacts/reviewed.zip --output build-artifacts/mobile-source --fetch
```

For offline builds, replace `--fetch` with `--upstream /path/to/smallvm-git`.
The [iPhone build instructions](IPHONE_APP.md#build-on-macos) show how to
fetch the pinned Git object. The archive is read only in `--full-site` mode.
That mode also verifies the historical ZIP to recover the desktop board
overlays. With `--fetch` it downloads the ZIP when missing.

For board firmware, either place that verified cache at
`IDE_SOURCE_DIR/mobile-editor`, or add
`-DMOBILE_EDITOR_SOURCE_DIR=/absolute/path/to/mobile-source` to the existing
board's documented `west build` command. The three packager CLIs also accept
`--mobile-source`. They never fetch assets themselves. An explicitly missing or
corrupt cache fails packaging. With no cache the existing desktop payloads and
root entry remain intact. `/mobile/` and `/mobile/index.html` open touch mode;
`/?layout=mobile` and `/?layout=desktop` explicitly choose a layout. On a board,
`/microblocks.html` retains the desktop editor and offers a touch-mode link.
Private browsing may prevent remembering a choice, so the explicit URLs work
without local storage. Editors keep their own project stores; export/import a
project to carry work between them. Cancelling a switch keeps the current work.

For GitHub Pages, the workflow composes all eight JavaScript profiles before
adding the mobile files. Use the following commands to inspect a local build.

```sh
python3 tools/prepare_mobile_editor.py --archive build-artifacts/reviewed.zip --output build-artifacts/site --full-site --fetch
python3 tools/promote_js_portal.py --site build-artifacts/site
python3 tools/add_mobile_web.py --site build-artifacts/site
```

The mobile route is `/mobile/index.html`. The landing page offers a layout
choice, and `?layout=desktop` opens the desktop portal. P2, P4 and Linux
profiles retain their own connection guidance.

Reproduce the asset sizes for RLCD, Fruit Jam and XRP with the verified
mobile cache. The report lists compressed sizes and HTTP descriptor counts.

```sh
python3 tools/check_mobile_board_packages.py --source build-artifacts/ide-source --mobile-source build-artifacts/mobile-source --output build-artifacts/board-packages --fetch
```

The December 20 cloud check for 3.0.5 added 605 files per board and about
2.98 MB of compressed touch assets. Each combined package used about 6.49 MB
for the desktop and touch files, with 752 to 754 HTTP descriptors. Board
firmware was **not compiled** for this check. Final flash and RAM usage require
a firmware build. The 2 KiB streaming limits and WebSocket Origin checks remain
in place.

## Publication gate

Historical gate before the owner's publication approval: the initial mobile
release was subsequently published on main at `a651529`. The consolidated
JavaScript-first entry now runs `promote_js_portal.py` before `add_mobile_web.py`.
The mobile manifest preserves that input; the JS portal manifest separately
audits the explicit desktop/legacy entry changes. Board firmware installation
still requires separate authorization.

On 2026-11-01, read-only inspection of the existing `github-pages` environment
showed **Selected branches and tags: main, one branch allowed**. Feature-branch
deployment is therefore blocked by that existing policy. No deployment was
attempted, no environment/security setting changed, and no merge was performed.
After approval to merge this isolated mobile change, the normal main-push Pages
workflow can publish it. Recheck the live/default source before doing so; do not
replace a newer release. Board firmware still needs a separate build and
explicit authorization before any installation.

## Browser and native VM test

`tools/prepare_mobile_vm_test.py` builds the pinned Linux VM with its
existing headless display cleanup. A `deleteAllCodeMsg` operation may call
`primMBDisplayOff(0, NULL)` outside a task. Explicit display operations
remain unsupported on the headless target. The test uses the actual browser
compiler, WebSocket and VM to execute an arithmetic block, check the uploaded
CRC and reconnect. Physical board testing remains separate.
