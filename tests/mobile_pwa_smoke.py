#!/usr/bin/env python3
"""Check the packaged Pages editor and its scope without a physical device."""
# SPDX-License-Identifier: MIT
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright


class Pages(SimpleHTTPRequestHandler):
    def do_GET(self):
        prefix = '/microblocks-zephyr/'
        if not self.path.startswith(prefix):
            self.send_error(404)
            return
        self.path = self.path[len(prefix) - 1:]
        super().do_GET()

    def log_message(self, *args):
        pass


def verify(page, base, output, server):
    mobile = base + 'mobile/'
    page.goto(base)
    manifest_link = page.locator('link[rel=manifest]').evaluate('e => e.href')
    assert manifest_link == mobile + 'manifest.json'
    assert not page.evaluate('Boolean(navigator.serviceWorker.controller)')
    page.goto(mobile + '?board=fruit-jam')
    page.wait_for_function('typeof world !== "undefined" && world && MicroBlocksIPhone.gestures')
    manifest = page.evaluate('fetch("manifest.json").then(r => r.json())')
    assert urljoin(manifest_link, manifest['scope']) == mobile
    assert urljoin(base, manifest['id']) == mobile + 'microblocks.html'
    assert manifest['display'] == 'standalone'
    assert page.locator('link[rel="apple-touch-icon"]').get_attribute('sizes') == '180x180'
    assert {'192x192', '512x512'} <= {i['sizes'] for i in manifest['icons']}
    page.wait_for_function('document.documentElement.dataset.pwa !== "pending"')
    assert page.evaluate('document.documentElement.dataset.pwa') == 'ready'
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    assert page.evaluate('navigator.serviceWorker.ready.then(r => r.scope)') == mobile
    page.evaluate('GetText.setLocale("fr")')
    page.wait_for_function('document.documentElement.lang === "fr"')
    page.locator('#iphone-menu').click()
    page.locator('#iphone-install').click()
    sheet = page.locator('#pwa-install')
    sheet.wait_for()
    assert 'Sur l’écran d’accueil' in sheet.inner_text()
    assert 'Éditeur disponible hors ligne' in sheet.inner_text()
    page.screenshot(path=str(output / 'install.png'))
    sheet.get_by_role('button', name='Fermer').click()
    sheet.wait_for(state='detached')
    # WebKit's Playwright offline flag blocks navigations before service
    # workers run. Close the socket so no network fallback can succeed.
    server.shutdown()
    server.server_close()
    page.goto(urljoin(manifest_link, manifest['start_url']))
    page.wait_for_function('typeof world !== "undefined" && world && MicroBlocksIPhone.gestures')
    page.wait_for_function('document.documentElement.lang === "fr" && MB_Files.fileNames?.length')
    page.wait_for_function('document.documentElement.dataset.pwa === "ready"')
    page.locator('[data-ide="app-preloader"]').wait_for(state='hidden')
    page.screenshot(path=str(output / 'offline-editor.png'))
    # Check a library, an example, UTF-8 locale resources and optional simulator
    # assets. An arbitrary device endpoint must never resolve from the cache.
    result = page.evaluate("""async () => {
        const example = MB_Files.allFilesIn("Examples").find(name => name.includes(' '));
        const names = ['Libraries/Zephyr/Fruit Jam.ubl', example, 'translations/fr.po', 'versions',
                       ...MB_Files.fileNames.filter(name => /\\.(wasm|ttf)$/.test(name))];
        const assets = {};
        for (const name of names) {
            const response = await fetch(name);
            if (!response.ok) throw new Error(name);
            const type = response.headers.get('content-type');
            if (name.endsWith('.wasm') && type !== 'application/wasm') throw new Error(type);
            assets[name] = (await response.arrayBuffer()).byteLength;
        }
        const device = await fetch('device/status').then(r => r.ok, () => false);
        return {assets, device};
    }""")
    assert not result['device'] and all(result['assets'].values()), result
    assert page.evaluate('MicroBlocksSimulator.open()')
    assert page.evaluate('MicroBlocksSimulator.ready()')
    page.screenshot(path=str(output / 'offline-simulator.png'))
    page.evaluate('MicroBlocksSimulator.close()')
    page.goto(mobile + 'microblocks.html?board=waveshare')
    page.wait_for_function('typeof world !== "undefined" && world && MicroBlocksIPhone.gestures')
    assert page.evaluate('MicroBlocksBrowser.board') == 'rlcd'
    return result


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
                device = pw.devices['iPhone 13']
                context = browser.new_context(**device, locale='fr-CA')
                # Test the manual iOS path even if desktop Chromium offers its prompt.
                context.add_init_script("window.addEventListener('beforeinstallprompt', e => {e.preventDefault();e.stopImmediatePropagation();});")
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                result = verify(page, f'http://127.0.0.1:{server.server_port}/microblocks-zephyr/', args.output, server)
                assert not errors, errors
                print(json.dumps(dict(result, engine=args.engine, browser=browser.version, physical_iphone=False)))
                browser.close()
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
