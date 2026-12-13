import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("build_site", Path(__file__).resolve().parents[1] / "scripts/build_site.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class BuildTest(unittest.TestCase):
    def test_public_boundary(self):
        for name in ["index.html", "contribuir.html", "assets/vendor/leaflet.js", "data/fcus/123.geojson"]:
            self.assertTrue(module.is_public(name), name)
        for name in [".nojekyll", "queue/2026-11.json", "scripts/ingestion.py", ".git/config", "assets/brand/logo.svg", "assets/.env", "docs/a.pdf", "docs/superpowers/plans/private.md", "docs/superpowers/specs/private.md", "../data/a.json"]:
            self.assertFalse(module.is_public(name), name)

    def test_fails_before_overwriting_output_or_missing_entries(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)/"source"
            root.mkdir()
            with self.assertRaises(ValueError):
                module.build(root, root/"output")
            with self.assertRaises(ValueError):
                module.build(root, Path(tmp)/"output")

if __name__ == '__main__':
    unittest.main()
