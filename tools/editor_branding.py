"""Main-owned plain wordmark; keep upstream engine and image bytes intact."""
# SPDX-License-Identifier: MPL-2.0
import re


def plain_wordmark(html):
    # The stock service worker caches upstream resources across versions.
    # Our generated entry points use local overlays and their own file index.
    if 'registerServiceWorker' in html:
        block = r'\t{3}registerServiceWorker = async function \(\) \{.*?\n\t{3}\};\n'
        call = '\t' * 4 + 'registerServiceWorker();\n'
        html, count = re.subn(block, '', html, flags=re.DOTALL)
        if count != 1 or html.count(call) != 1:
            raise ValueError('Review changed upstream service worker registration')
        html = html.replace(call, '')
    if 'serviceWorker.register' in html or 'registerServiceWorker' in html:
        raise ValueError('Unexpected service worker registration')
    # Read the local pilot and VM versions without sending a usage request.
    html = html.replace('MB_editor.logUsage();', 'MB_editor.readVersionFile();')
    for filename, markup in [
        ('microblocks-ide-logo.svg', '<span class="editor-wordmark" style="display:block;color:#ecedf1;font:700 20px/36px system-ui,sans-serif">MicroBlocks</span>'),
        ('logo-preloader.svg', '<span class="preloader-wordmark" style="font:700 28px system-ui,sans-serif">MicroBlocks</span>'),
    ]:
        html, count = re.subn(r'<img\b(?=[^>]*\bsrc="img/' + re.escape(filename) + r'")[^>]*>', lambda _: markup, html)
        if count != 1:
            raise ValueError('Review changed editor branding anchor: ' + filename)
    return html
