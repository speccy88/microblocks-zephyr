# MicroBlocks 3.0.5 pilot and SmallVM 430 integration

The desktop portal, mobile and iPhone packages, Linux builds and embedded
source preparation should use the same reviewed release pair. Keep custom
libraries and transport adapters separate from the upstream editor. Preserve
the legacy GP inputs, archived test evidence and existing device data.
The cloud upgrade does not install on devices, flash boards, or certify
hardware. Treat pinned P2 installer images separately from source builds.

## Acceptance criteria

- Require a fixed Git object and verify all imported source hashes. Check
  version files against the published MicroBlocks pilot.
- Package all eight portal targets, mobile and iPhone. Exercise the real
  JavaScript compiler, browser startup, project handling and custom blocks.
- Prepare embedded sources with the existing bounds and storage guards.
  Build the Linux native test port and exercise bytecode and transport with
  the new editor. Run repository validation and record any unavailable checks.

## Sources and rebuild

The [pin and source inventory](JS_EDITOR_MIGRATION.md) records the mirror and
the two scripts from the official pilot. Codeberg blocked access from the
cloud build host. The import includes later Jacdac code under the same VM
number. The Linux and Zephyr ports keep their original primitive assignments,
including MicroDuck and P4 JSON at index 22 on their respective targets.

The reviewed October archive supplies target adapters, library bundles and
portal files. The build verifies the archive and replaces its old upstream
editor assets with the current manifest before applying shared local
extensions. It retains v417 as a recognized serial identity for earlier
Zephyr firmware. The separately maintained P2 browser installer retains
its hash-verified v405 images. The UNO Q firmware is a separate project.

Run from the repository root with fresh output paths.

```sh
python3 tools/prepare_mobile_editor.py --fetch --full-site \
  --archive build-artifacts/reviewed.zip --output build-artifacts/pages
python3 tools/promote_js_portal.py --site build-artifacts/pages
python3 tools/add_mobile_web.py --site build-artifacts/pages
python3 tools/prepare_p2_web_firmware.py --output build-artifacts/p2
python3 tools/add_p2_web_installer.py --site build-artifacts/pages --firmware build-artifacts/p2
python3 tools/stage_smallvm.py --fetch build-artifacts/reference/smallvm
python3 tools/prepare_smallvm.py build-artifacts/reference/smallvm build-artifacts/zephyr-core
```

For offline preparation, use the reviewed archive and replace `--fetch`
with `--upstream /path/to/smallvm-git`. The Linux commands are in the
[source inventory](JS_EDITOR_MIGRATION.md). The [Zephyr build instructions](BUILD_STANDALONE.md)
list the SDK and the separate GP 2.5.8 assets for the legacy on-board desktop.

## Cloud checks on 2026-12-20

- The native Linux x86-64 port passed its self-test, protocol, numeric,
  persistence, and sanitizer checks. Leak detection was unavailable on the
  cloud host. The cross-compiled Linux AArch64 package passed verification.
- Chromium loaded the pilot, connected to the host VM, ran arithmetic,
  checked the readback CRC, and reconnected. The phone, iPhone and SFC
  tests used emulated viewports. No physical phone or board was connected.
- The 32-bit WASI fixtures exercised the RLCD and Fruit Jam adapters with
  VM v430, 50 ordered outputs, fragmented uploads and recovery. P4 and XRP
  cores compiled for WASI. Full Zephyr images were not compiled locally.
- The cloud host denied Unix-domain socket creation. The full local Python
  suite encountered 130 errors in MicroDuck and Python service tests. The
  Linux CI checks retain these tests without exclusions.
- [GitHub's Linux runner](https://github.com/speccy88/microblocks-zephyr/actions/runs/50637257412)
  passed the full repository validator on commit `01e32d2`, including the
  service tests blocked on the local cloud host.
- Chromium opened the eight desktop editors and confirmed the 3.0.5 pilot
  and VM 430 version file. P2 compilation covered the automatic libraries
  and six optional libraries. All three pinned P2 installer image hashes
  matched. The installer browser test used a simulated serial device.
- The Pi installer downloaded the commit archive, verified its SHA-256 and
  completed a dry run for VM 430 with no installation or service changes.
