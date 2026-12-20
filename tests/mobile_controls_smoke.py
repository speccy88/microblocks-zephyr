#!/usr/bin/env python3
"""Check localized single-tap alternatives using real blocks and the real browser."""
# SPDX-License-Identifier: MIT
import argparse
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
import re
import threading
from playwright.sync_api import sync_playwright
from mobile_web_smoke import QuietHandler


def exercise(page, root, out):
    # Reproduce the iPhone cold-start failure with _body.css unavailable.
    # The public document must also tolerate all other startup CSS and JS
    # requests being blocked. A worker must not mask a network dependency.
    external = []
    def block(route):
        external.append(route.request.url)
        route.abort()
    page.route(re.compile(r'\.(css|js)(?:\?|$)'), block)
    page.goto(root + '/mobile/start.html')
    page.wait_for_function('window.MicroBlocksIPhone?.gestures')
    assert not external, external
    assert page.locator('link[rel="stylesheet"], script[src]').count() == 0
    page.wait_for_function('GetText.currentLocale === "fr" && document.documentElement.lang === "fr"')
    assert page.locator('#iphone-welcome').is_visible()
    page.locator('#iphone-choose').tap()
    buttons = page.locator('.categories__list .category-button:visible')
    for title in ['Sortie', 'Entrée', 'Broches', 'Contrôle']:
        button = page.get_by_role('button', name=title, exact=True)
        assert button.is_visible()
        assert button.bounding_box()['height'] >= 44
    assert buttons.count() >= 8
    page.locator('#iphone-categories').tap()
    grid = page.locator('.iphone-grid')
    grid.get_by_role('button', name='Entrée', exact=True).tap()
    assert page.evaluate('MB_editor.currentCategory()') == 'cat;Input'
    page.locator('#iphone-categories').tap()
    grid.get_by_role('button', name='Contrôle', exact=True).tap()
    page.locator('#iphone-add').tap()
    page.screenshot(path=str(out / 'tap-list.png'))
    page.get_by_role('button', name='au démarrage', exact=True).tap()
    page.wait_for_function('MB_editor.project.main.scripts.length === 1')
    assert page.evaluate('MB_editor.scripts.topBlocks()[0].selector') == 'whenStarted'
    assert not page.evaluate('MB_editor.palette.isVisible || MB_connection.port')
    source = page.evaluate('MB_editor.project.codeString()')
    page.locator('#iphone-minus').tap()
    smaller = page.evaluate('ZOOM')
    page.locator('#iphone-plus').tap()
    assert page.evaluate('ZOOM') > smaller
    page.locator('#iphone-view').tap()
    page.locator('#iphone-reset').tap()
    assert page.evaluate('ZOOM') == 1
    page.set_viewport_size({'width': 844, 'height': 390})
    page.wait_for_function('canvas.clientWidth > 800')
    page.locator('#iphone-fit').tap()
    assert page.evaluate('''() => {
        const r = MB_editor.scripts.topBlocks()[0].fullBounds();
        return Math.abs(r.center().x * ZOOM - canvas.clientWidth / 2) < 4 &&
            r.top() >= 0 && r.bottom() * ZOOM < canvas.clientHeight - 60;
    }''')
    assert source == page.evaluate('MB_editor.updateProject(); MB_editor.project.codeString()')
    page.locator('.scripts-pane-controls .--undo').tap()
    page.wait_for_function('!MB_editor.project.main.scripts.length')
    page.locator('.scripts-pane-controls .--redo').tap()
    page.wait_for_function('MB_editor.project.main.scripts.length === 1')
    assert source == page.evaluate('MB_editor.project.codeString()')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--engine', choices=['chromium', 'webkit'], default='chromium')
    parser.add_argument('--browser')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(args.site))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                options = {'headless': True}
                if args.engine == 'chromium':
                    options.update(executable_path=args.browser, chromium_sandbox=True)
                browser = getattr(pw, args.engine).launch(**options)
                page = browser.new_page(viewport={'width': 375, 'height': 667}, device_scale_factor=2,
                                        is_mobile=True, has_touch=True, locale='fr-CA', service_workers='block')
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                exercise(page, f'http://127.0.0.1:{server.server_port}', args.output)
                assert not errors, errors
                print(f'{args.engine} {browser.version}: French picker, tap insert, zoom, rotation, fit, undo and redo passed')
                browser.close()
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
