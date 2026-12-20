"""Package only the Pages touch editor as a scoped, installable offline app.

Acceptance: launch at a nested path, disconnect, then reopen the editor and
load any bundled library, example, translation or simulator without a network.
Keep board firmware, device routes and desktop profiles outside the worker.
The cache contains immutable build output only, never user data or requests.
"""
# SPDX-License-Identifier: MIT
import gzip
from hashlib import sha256
import json
from pathlib import Path
import re

PWA = Path(__file__).resolve().parents[1] / 'web/mobile/pwa'


def inline_asset(tag, url, text):
    if f'</{tag}' in text.lower():
        raise ValueError(f'Unexpected closing {tag} in {url}')
    return f'<{tag} data-source="{url}">{text}</{tag}>'


def install_tags(prefix=''):
    return (f'<link rel="manifest" href="{prefix}manifest.json">\n'
            f'<link rel="apple-touch-icon" sizes="180x180" href="{prefix}icons/blocks-180.png">\n'
            '<meta name="apple-mobile-web-app-title" content="MicroBlocks">\n'
            '<meta name="apple-mobile-web-app-capable" content="yes">\n'
            '<meta name="mobile-web-app-capable" content="yes">\n')


def add_pwa(files):
    for name in ('blocks.svg', 'blocks-180.png', 'blocks-192.png', 'blocks-512.png'):
        files['icons/' + name] = (PWA / name).read_bytes()
    for name in ('manifest.json', 'mobile-install.js', 'mobile-install.css'):
        files[name] = (PWA / name).read_bytes()

    def embed(tag, name):
        url = name + '?v=' + sha256(files[name]).hexdigest()[:16]
        return inline_asset(tag, url, files[name].decode('utf-8'))

    # Replace the upstream Bunny icons and duplicate Apple meta tags together.
    html = files['index.html'].decode()
    tags = (install_tags() +
            '<meta name="theme-color" content="#16233b">\n'
            '<meta name="apple-mobile-web-app-status-bar-style" content="black">\n'
            '<link rel="icon" type="image/svg+xml" href="icons/blocks.svg">\n'
            + embed('style', 'mobile-install.css') + '\n'
            + embed('script', 'mobile-install.js'))
    html, count = re.subn(r'<meta name="apple-mobile-web-app-capable".*?<meta name="msapplication-TileColor"[^>]*>',
                          lambda _: tags, html, flags=re.S)
    if count != 1 or html.count('rel="manifest"') != 1:
        raise ValueError('Review changed mobile app metadata')
    # Earlier workers serve their cached index even for new query strings.
    # Provide a fresh entry path without changing the existing app identity.
    files['start.html'] = files['microblocks.html'] = files['index.html'] = html.encode()

    # One bounded transfer avoids hundreds of individual requests to Pages.
    # The index is part of the worker, so mismatched deployments fail install
    # before replacing a working offline copy.
    data = bytearray()
    index = {}
    offsets = {}
    for path, content in sorted(files.items()):
        if path in ('purejs.html', 'source-manifest.json') or path.startswith('licenses/'):
            continue
        # Aliases of the self-contained document share one archive slice.
        if content not in offsets:
            offsets[content] = [len(data), len(data) + len(content)]
            data.extend(content)
        index[path] = offsets[content]
    packed = files['mobile-offline.pack'] = gzip.compress(bytes(data), compresslevel=6, mtime=0)
    worker = (PWA / 'mobile-worker.js').read_text(encoding='utf-8')
    worker = worker.replace('__PACK_SHA256__', sha256(packed).hexdigest())
    worker = worker.replace('/* FILE_INDEX */ {}', json.dumps(index, separators=(',', ':')))
    files['mobile-worker.js'] = worker.encode()
