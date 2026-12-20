"""Mobile cache integrity and separation from the historical portal archive."""
# SPDX-License-Identifier: MIT
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import mobile_editor_source as source


class ReviewedSourceTests(unittest.TestCase):
    def test_source_only_uses_verified_git_files_and_checks_the_template_fallback(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            manifest = root / 'manifest.json'
            archive = root / 'absent.zip'
            output = root / 'mobile'
            git = root / 'upstream'
            template = root / 'web/mobile/purejs-source.html'
            template.parent.mkdir(parents=True)
            template.write_bytes(b'<html>reviewed entry</html>')
            assets = {'purejs.html': template.read_bytes(), 'engine/fixture.js': b'// reviewed engine'}
            value = {'source_commit': 'a' * 40, 'files': [
                {'path': name, 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)}
                for name, data in assets.items()]}
            manifest.write_text(json.dumps(value))
            with patch.object(source, 'MANIFEST', manifest), patch.object(
                    source, 'verified_files', return_value=assets) as verified:
                receipt = source.prepare_archive(archive, output, upstream=git)
                verified.assert_called_once_with(git, value)
                self.assertEqual(receipt['source_commit'], value['source_commit'])
                self.assertFalse(archive.exists())
                self.assertEqual(source.read_editor(output), assets)
                # Published profiles omit the raw entry, so only the exact
                # repository template may be substituted on that path.
                (output / 'purejs.html').unlink()
                with patch.object(source, 'ROOT', root):
                    self.assertEqual(source.read_editor(output), assets)
                    template.write_bytes(b'<html>modified</html>')
                    with self.assertRaisesRegex(ValueError, 'hash mismatch'):
                        source.read_editor(output)

    def test_full_site_rejects_an_unverified_archive_before_fetching_sources(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            archive = root / 'unreviewed.zip'
            archive.write_bytes(b'not the pinned archive')
            with patch.object(source, 'verified_files') as verified:
                with self.assertRaisesRegex(ValueError, 'archive hash/size mismatch'):
                    source.prepare_archive(archive, root / 'output', full_site=True, upstream=root)
                verified.assert_not_called()
                self.assertFalse((root / 'output').exists())


if __name__ == '__main__':
    unittest.main()
