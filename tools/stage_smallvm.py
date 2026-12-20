#!/usr/bin/env python3
"""Stage SmallVM from the exact Git source used by the Linux and Zephyr ports."""
# SPDX-License-Identifier: MIT
import argparse
from contextlib import contextmanager
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
PIN = ROOT / 'dependencies/smallvm-v430.json'


@contextmanager
def source_tree(upstream, fetch=False):
    """Fetch only when explicitly requested. Never run code from the checkout."""
    if upstream is not None:
        yield Path(upstream)
        return
    if not fetch:
        raise ValueError('Supply --upstream with the pinned Git repository or use --fetch')
    pin = json.loads(PIN.read_bytes())
    with tempfile.TemporaryDirectory(prefix='smallvm-source-') as folder:
        subprocess.run(['git', 'init', '-q', folder], check=True)
        subprocess.run(['git', '-C', folder, 'fetch', '--no-tags', '--depth=1',
                        pin['source_repository'] + '.git', pin['source_commit']], check=True, timeout=300)
        yield Path(folder)


def stage(upstream, output):
    output = Path(output)
    pin = json.loads(PIN.read_bytes())
    data = {'provenance.json': PIN.read_bytes()}
    for record in [*pin['files'], {'path': 'LICENSE', 'sha256': pin['license_sha256']}]:
        name = record['path']
        if name != 'LICENSE' and (Path(name).parent != Path('vm') or '\\' in name or '..' in name):
            raise ValueError('Invalid SmallVM source path')
        raw = subprocess.check_output(['git', '-C', upstream, 'show', pin['source_commit'] + ':' + name])
        if hashlib.sha256(raw).hexdigest() != record['sha256']:
            raise ValueError('SmallVM source hash mismatch: ' + name)
        data[name] = raw
    if output.is_symlink() or (output.exists() and any(output.iterdir())):
        if not output.is_symlink() and all((output / name).is_file() and not (output / name).is_symlink()
                and (output / name).read_bytes() == raw for name, raw in data.items()) and not (output/'vm').is_symlink():
            return
        raise ValueError('Use an empty directory for the new SmallVM snapshot')
    (output / 'vm').mkdir(parents=True)
    for name, raw in data.items():
        (output / name).write_bytes(raw)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--upstream', type=Path)
    parser.add_argument('--fetch', action='store_true')
    args = parser.parse_args()
    with source_tree(args.upstream, args.fetch) as source:
        stage(source, args.output)
