#!/usr/bin/env python3
"""Exercise the actual Boardie WASM/SmallVM and compiled blocks in a touch browser."""
# SPDX-License-Identifier: MIT
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright


class Pages(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


# Read the real display, not the reported state of the simulator panel.
DISPLAY = """expected => {
    const screen = MB.boardie.iframe?.contentDocument?.querySelector('#screen');
    if (!screen) return false;
    const pixels = screen.getContext('2d').getImageData(0, 0, 240, 240).data;
    let bits = 0;
    for (let n = 0; n < 25; n++) {
        const x = 22 + (n % 5) * 47, y = 22 + Math.floor(n / 5) * 47;
        const p = 4 * (y * 240 + x);
        if (pixels[p] || pixels[p+1] || pixels[p+2]) bits |= 1 << n;
    }
    return bits === expected;
}"""


def verify(page, base, output):
    # Exercise the Safari download path even on a desktop Chromium host.
    page.add_init_script('window.showSaveFilePicker = undefined;')
    page.goto(base + '/mobile/?lang=fr')
    page.wait_for_function('typeof world !== "undefined" && world && MicroBlocksIPhone.gestures')
    assert not page.evaluate('MicroBlocksSimulator.active()')
    page.evaluate("localStorage.setItem('test-private-file', 'not for Boardie')")
    page.locator('#iphone-example').tap()
    page.wait_for_function('MicroBlocksSimulator.ready()')
    page.wait_for_function(DISPLAY, arg=4685802)
    assert page.evaluate('MB_connection.vmVersion === 430 && MB_connection.boardType === "Boardie"')
    assert page.evaluate('MB_connection.portName === "boardie" && !MB_connection.port.iphonePort')
    assert page.evaluate('MB_editor.project.main.scripts.length') == 3
    assert page.evaluate('MB.boardie.files["test-private-file"] === undefined')
    assert page.evaluate('!MB.boardie.iframe.contentWindow.localStorage["test-private-file"]')
    assert not page.evaluate('MicroBlocksSimulator.example()')  # never append over user scripts
    page.screenshot(path=str(output / 'simulator.png'))

    for button, pixels in [('a', 15237440), ('b', 18284864)]:
        page.locator(f'#mb-simulator [data-button="{button}"]').tap()
        page.wait_for_function(DISPLAY, arg=pixels)
    page.locator('#mb-simulator .sim-fold').tap()
    assert page.evaluate('MicroBlocksSimulator.ready() && !MicroBlocksSimulator.visible()')
    page.locator('#iphone-simulator').tap()
    page.locator('#mb-simulator .sim-size').tap()
    assert page.evaluate('MicroBlocksSimulator.visible()')
    page.wait_for_function(DISPLAY, arg=18284864)
    page.locator('.iphone-toolbar .top-bar__controls-stop').tap()
    page.locator('.iphone-toolbar .top-bar__controls-run').tap()
    page.wait_for_function(DISPLAY, arg=4685802)
    page.locator('#mb-simulator .sim-close').tap()
    assert page.evaluate('!MicroBlocksSimulator.active() && !MB_connection.port')

    page.evaluate('MB_editor.undo()')
    assert page.evaluate('MB_editor.project.main.scripts.length') == 0
    page.evaluate('MB_editor.redo()')
    assert page.evaluate('MB_editor.project.main.scripts.length') == 3
    with page.expect_download() as transfer:
        page.evaluate('MB_editor.saveProject()')
    assert transfer.value.suggested_filename.endswith('.ubp')
    saved = transfer.value.path().read_text(encoding='utf-8')
    assert "whenButtonPressed 'A'" in saved and "whenButtonPressed 'B'" in saved
    assert page.evaluate('text => new MB_Project().loadFromString(text).main.scripts.length', saved) == 3
    # Reconnecting with user code already present must preserve it.
    page.locator('#iphone-simulator').tap()
    page.wait_for_function('MicroBlocksSimulator.ready()')
    assert page.locator('#mb-simulator .sim-example').is_hidden()
    page.locator('.iphone-toolbar .top-bar__controls-run').tap()
    page.wait_for_function(DISPLAY, arg=4685802)
    page.evaluate('MicroBlocksSimulator.close()')
    assert page.evaluate('MB_editor.project.main.scripts.length') == 3


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--browser')
    parser.add_argument('--engine', choices=['chromium', 'webkit'], default='chromium')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Pages, directory=str(args.site))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                options = {'headless': True}
                if args.engine == 'chromium':
                    options.update(executable_path=args.browser, chromium_sandbox=True)
                browser = getattr(pw, args.engine).launch(**options)
                context = browser.new_context(viewport={'width': 390, 'height': 844},
                    device_scale_factor=2, is_mobile=True, has_touch=True, locale='fr-CA')
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.on('websocket', lambda ws: errors.append('Unexpected socket: ' + ws.url))
                verify(page, f'http://127.0.0.1:{server.server_port}', args.output)
                assert not errors, errors
                report = {'engine': args.engine, 'browser': browser.version, 'board': 'Boardie', 'vm': 430,
                          'verified_pixels': ['heart', 'happy', 'sad'], 'project_save_and_undo': True,
                          'physical_iphone': False, 'physical_board': False}
                (args.output / 'simulator.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
                print(json.dumps(report))
                browser.close()
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
