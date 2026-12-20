"""Rebuild the eight reviewed board profiles with the current JavaScript IDE."""
# SPDX-License-Identifier: MIT
import hashlib
import json
from pathlib import Path

from js_editor_source import safe_path
from package_js_editor import ANCHOR, LOCAL_REDIRECT, REDIRECT

ROOT = Path(__file__).resolve().parents[1]
PROFILES = ['fruit-jam', 'waveshare', 'esp32p4', 'propeller2', 'xrp-rp2350', 'raspberry-pi5', 'microduck', 'unoq']
ZEPHYR = {'waveshare', 'esp32p4', 'fruit-jam', 'xrp-rp2350'}


def encoded(obj):
    return (json.dumps(obj, indent=2) + '\n').encode()


def config_js(targets, profile):
    def compact(obj):
        return json.dumps(obj, separators=(',', ':'))
    return ('// Generated local profile; upstream files remain unchanged.\n'
            'const MicroBlocksJSTargets = ' + compact(targets) + ';\n'
            'const MicroBlocksJSProfile = Object.freeze(' + compact(profile) + ');\n').encode()


def upgrade_profile(files, name, engine, pin, archive_pin):
    """Use only board-specific overlays from the hash-verified old package."""
    old = json.loads(files.pop('source-manifest.json'))
    if old['source_commit'] != archive_pin['editor_source_commit']:
        raise ValueError('Unexpected archived editor source')
    for record in old['files']:
        if record['path'] != 'purejs.html':
            files.pop(record['path'])
    raw_template = engine['purejs.html']
    entry = raw_template.decode()
    if entry.count(ANCHOR) != 1 or entry.count(REDIRECT) != 1:
        raise ValueError('Review upstream portal startup')
    # The reviewed entries differ only in their board scripts and stylesheets.
    old_entry = files['index.html'].decode()
    start = old_entry.index('\t\t<script src="target-config.js">')
    scripts = old_entry[start:old_entry.index(ANCHOR)]
    if not scripts.endswith('\t\t<script src="linux-bootstrap.js"></script>\n'):
        raise ValueError('Review target startup order')
    entry = entry.replace(REDIRECT, LOCAL_REDIRECT).replace(ANCHOR, scripts + ANCHOR)
    if files.keys() & engine.keys():
        raise ValueError('Upstream and board-specific paths collide')
    files.update({path: raw for path, raw in engine.items() if path != 'purejs.html'})
    files['index.html'] = files['microblocks.html'] = entry.encode()
    files['sources/upstream-entry/purejs.html.txt'] = raw_template
    files['source-manifest.json'] = pin
    for local in ('THIRD_PARTY_NOTICES.md', 'legacy-slots.js'):
        files[local] = (ROOT / 'web/js-editor' / local).read_bytes()

    profile = json.loads(files['target-profile.json'])
    catalog = json.loads(files['editor-targets.json'])
    if profile['id'] != name:
        raise ValueError('Target identity mismatch')
    for target in ZEPHYR:
        board = catalog['targets'][target]
        if board['vm_versions'] != [417]:
            raise ValueError('Review target VM versions')
        board['vm_versions'] = [417, 430]
        if name == target:
            profile['vm_versions'] = board['vm_versions']
    targets = {k:dict(v, id=k) for k,v in catalog['targets'].items()}
    files['editor-targets.json'] = encoded(catalog)
    files['target-profile.json'] = encoded(profile)
    files['target-config.js'] = config_js(targets, profile)
    receipt = json.loads(files.pop('build-manifest.json'))
    files.pop('files.txt')
    files['files.txt'] = ('\n'.join(sorted(files)) + '\n').encode()
    receipt.update(source_commit=json.loads(pin)['source_commit'], target=profile,
                   files={path: {'bytes':len(data), 'sha256':hashlib.sha256(data).hexdigest()}
                          for path, data in sorted(files.items())})
    files['build-manifest.json'] = encoded(receipt)
    return files


def refresh_site(archive, engine, pin, archive_pin):
    """The input has passed the archive, member and site manifest checks."""
    result = {}
    for name in PROFILES:
        prefix = 'js-preview/' + name + '/'
        original = {n[len(prefix):]: archive.read(n) for n in archive.namelist() if n.startswith(prefix)}
        files = upgrade_profile(original, name, engine, pin, archive_pin)
        result.update({prefix + safe_path(n): raw for n, raw in files.items()})
    for path in archive.namelist():
        if not path.startswith('js-preview/') or path == 'js-preview/index.html':
            result[path] = archive.read(path)
    # The archived review receipt and file hashes apply only to the old IDE.
    # promote_js_portal records the final inventory after applying local assets.
    result['js-preview/site-manifest.json'] = encoded({
        'schema': 2, 'profiles': PROFILES, 'source_commit': json.loads(pin)['source_commit'],
        'profile_archive_sha256': archive_pin['archive_sha256'], 'versions': engine['versions'].decode().splitlines()
    })
    return result
