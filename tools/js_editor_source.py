#!/usr/bin/env python3
"""Read pinned JavaScript editor Git blobs and local pilot source files.

No checkout, network, upstream build script, or filesystem symlink is used.
"""
# SPDX-License-Identifier: MIT
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import subprocess

UPSTREAM = 'https://codeberg.org/MicroBlocks/smallvm'
REPOSITORY = 'https://github.com/djzrs/smallvm-frok'
WEB = 'app/'
ALIASES = {'Examples': '../Examples/', 'Libraries': '../Libraries',
           'translations': '../translations/'}
FIRMWARE = {'esp32': '../esp32/', 'precompiled': '../precompiled/'}
OMITTED = {'files.txt', 'sw.js', 'TODO.md', 'jsconfig.json'}
# This mirror imported two post-release scripts under the same version number.
# Only this exact snapshot gets the official pilot copies. A future sync must
# review its own sources instead of inheriting these replacements.
PILOT_COMMIT = 'b8b0b5ab18e74a36ae76962f0eb43ca30d644325'
PILOT_SCRIPTS = {'engine/mb-compiler.js', 'engine/mb-editor.js'}
PILOT_DIR = Path(__file__).resolve().parents[1] / 'third_party/microblocks-3.0.5'
MAX_FILE = 32 * 1024 * 1024
MAX_TOTAL = 64 * 1024 * 1024


def safe_path(name):
    parts = PurePosixPath(name).parts
    if (not name or '\\' in name or ':' in name or name.startswith('/') or
            any(p in ('', '.', '..') for p in name.split('/')) or
            any(ord(c) < 32 for c in name) or not parts):
        raise ValueError('Unsafe source path')
    return name


def git(source, *args):
    return subprocess.check_output(['git', '-C', str(source), *args], timeout=60)


def tree(source, commit):
    if not re.fullmatch('[0-9a-f]{40}', commit):
        raise ValueError('An exact lowercase Git commit is required')
    if git(source, 'rev-parse', '--verify', commit + '^{commit}').decode().strip() != commit:
        raise ValueError('Commit mismatch')
    result = {}
    for record in git(source, 'ls-tree', '-rz', commit).split(b'\0'):
        if not record:
            continue
        meta, name = record.split(b'\t', 1)
        mode, kind, blob = meta.decode('ascii').split()
        result[safe_path(name.decode('utf-8'))] = (mode, kind, blob)
    return result


def blobs(source, objects):
    # A single batch avoids hundreds of git subprocesses. Read only Git objects.
    ids = sorted(set(objects))
    raw = subprocess.run(['git', '-C', str(source), 'cat-file', '--batch'],
                         input=('\n'.join(ids) + '\n').encode(),
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                         check=True, timeout=60).stdout
    result, offset, total = {}, 0, 0
    for blob in ids:
        end = raw.index(b'\n', offset)
        actual, kind, size = raw[offset:end].decode().split()
        size = int(size)
        total += size
        if actual != blob or kind != 'blob' or size > MAX_FILE or total > MAX_TOTAL:
            raise ValueError('Invalid or excessive Git blob')
        offset = end + 1
        data = raw[offset:offset + size]
        offset += size + 1
        if len(data) != size or raw[offset - 1:offset] != b'\n':
            raise ValueError('Truncated Git object')
        result[blob] = data
    if offset != len(raw):
        raise ValueError('Unexpected Git object data')
    return result


def _snapshot(source, commit):
    # Return bytes and their inventory together, so verified_files never
    # reads a second (potentially different) copy of a local release script.
    entries = tree(source, commit)
    aliases = {**ALIASES, **FIRMWARE}
    data = blobs(source, [v[2] for k, v in entries.items()
                         if k.startswith(WEB) or k in ('LICENSE', 'Mozilla Public License, version 2.0.html')
                         or any(k == p or k.startswith(p + '/') for p in ALIASES)])
    selected, files = {}, {}
    for path, (mode, kind, blob) in entries.items():
        destination = None
        if path.startswith(WEB):
            destination = path[len(WEB):]
            # The mirror stores upstream symlink targets as text. Verify their
            # exact contents and read approved root trees directly from Git.
            if destination in aliases:
                if mode not in ('120000', '100644') or data[blob] != aliases[destination].encode():
                    raise ValueError('Changed upstream alias: ' + path)
                continue
            if destination in OMITTED:
                continue
            if destination == 'microblocks.html':
                destination = 'purejs.html'  # preserved source, separate from generated entries
        elif path in ('LICENSE', 'Mozilla Public License, version 2.0.html'):
            destination = 'licenses/upstream/' + path
        elif path.split('/', 1)[0] in ALIASES:
            destination = path
        if destination is None:
            continue
        if mode not in ('100644', '100755') or kind != 'blob':
            raise ValueError('Only regular upstream blobs are allowed')
        if destination in selected or destination.split('/', 1)[0] in FIRMWARE:
            raise ValueError('Unexpected upstream destination: ' + destination)
        raw = data[blob]
        record = {'source_path': path, 'git_blob': blob}
        if commit == PILOT_COMMIT and destination in PILOT_SCRIPTS:
            local = PILOT_DIR / PurePosixPath(destination).name
            if local.is_symlink() or local.stat().st_size > MAX_FILE:
                raise ValueError('Invalid pilot source file')
            record = {'mirror': dict(record, bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest()),
                      'source_url': 'https://microblocks.fun/run-pilot/' + destination,
                      'source_path': 'third_party/microblocks-3.0.5/' + local.name}
            raw = local.read_bytes()
        selected[safe_path(destination)] = dict(record, bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest())
        files[destination] = raw
    if not {'versions', 'purejs.html', 'licenses/upstream/LICENSE', *PILOT_SCRIPTS} <= selected.keys():
        raise ValueError('Missing required JavaScript editor assets')
    return {'schema': 1, 'upstream_repository': UPSTREAM, 'source_repository': REPOSITORY,
            'source_commit': commit, 'source_ref_hint': 'dev', 'status': 'pilot',
            'files': [dict(path=p, **entry) for p, entry in sorted(selected.items())]}, files


def candidate(source, commit):
    return _snapshot(source, commit)[0]


def verified_files(source, manifest):
    if manifest.get('schema') != 1 or manifest.get('source_repository') != REPOSITORY:
        raise ValueError('Unrecognized JS source manifest')
    expected, files = _snapshot(source, manifest['source_commit'])
    if expected != manifest:
        raise ValueError('Source manifest differs from the Git tree or the local release scripts')
    return files


def load_manifest(path):
    return json.loads(path.read_text(encoding='utf-8'))
