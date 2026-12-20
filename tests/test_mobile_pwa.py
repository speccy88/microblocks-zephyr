"""Validate the generated local archive, install identities and update key."""
# SPDX-License-Identifier: MIT
import gzip
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import struct
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from mobile_pwa import add_pwa, install_tags
from package_mobile_editor import mobile_files


class TouchApp(unittest.TestCase):
    @staticmethod
    def fixture(library=b'v1'):
        files = {'index.html': (ROOT / 'web/mobile/purejs-source.html').read_bytes(),
                 'files.txt': b'Libraries/Library.ubl\n', 'Libraries/Library.ubl': library}
        add_pwa(files)
        return files

    def test_public_scope_and_icon_sizes(self):
        files = self.fixture()
        manifest = json.loads(files['manifest.json'])
        self.assertEqual((manifest['id'], manifest['start_url'], manifest['scope']),
                         ('/microblocks-zephyr/mobile/microblocks.html', './index.html', './'))
        self.assertIn(install_tags(''), files['index.html'].decode())
        self.assertIn('mobile/manifest.json', install_tags('mobile/'))
        self.assertEqual(files['index.html'], files['microblocks.html'])
        self.assertEqual(files['index.html'], files['start.html'])
        self.assertNotIn(b'Bunny', files['index.html'])
        for size in (180, 192, 512):
            icon = files[f'icons/blocks-{size}.png']
            self.assertEqual(icon[:8], b'\x89PNG\r\n\x1a\n')
            self.assertEqual(struct.unpack('>II', icon[16:24]), (size, size))

    def test_same_input_reproduces_worker_and_asset_change_invalidates_it(self):
        original = self.fixture()
        self.assertEqual(original, self.fixture())
        self.assertNotEqual(original['mobile-worker.js'], self.fixture(b'v2')['mobile-worker.js'])
        self.check_pack(original)

    def check_pack(self, files):
        worker = files['mobile-worker.js'].decode()
        index = json.loads(re.search(r'^const files = (.+);$', worker, re.M)[1])
        packed = files['mobile-offline.pack']
        self.assertIn(sha256(packed).hexdigest(), worker)
        archive = gzip.decompress(packed)
        for path, (start, end) in index.items():
            self.assertEqual(archive[start:end], files[path], path)
        self.assertFalse({'mobile-offline.pack', 'mobile-worker.js', 'purejs.html'} & index.keys())
        self.assertTrue({'index.html', 'files.txt', 'manifest.json'} <= index.keys())
        self.assertEqual(index['index.html'], index['start.html'])
        self.assertEqual(index['index.html'], index['microblocks.html'])
        return index

    @unittest.skipUnless(os.environ.get('MOBILE_EDITOR_SOURCE'), 'needs reviewed source')
    def test_pages_only_offline_assets(self):
        source = Path(os.environ['MOBILE_EDITOR_SOURCE'])
        site, _ = mobile_files(source)
        index = self.check_pack(site)
        for file in ('simulator/run_boardie.wasm', 'translations/fr.po', 'Libraries/Zephyr/Fruit Jam.ubl'):
            self.assertIn(file, index)
        board, _ = mobile_files(source, runtime='board', board='waveshare')
        for file in ('mobile-worker.js', 'mobile-offline.pack', 'mobile-install.js', 'simulator/run_boardie.wasm'):
            self.assertNotIn(file, board)
        self.assertNotIn(b'mobile-install.js', board['index.html'])


if __name__ == '__main__':
    unittest.main()
