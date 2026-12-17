"""Verifica o cache do piloto sem alterar a pasta publicada."""
import runpy
import shutil
import tempfile
import unittest
from pathlib import Path


class PilotCacheTest(unittest.TestCase):
    def test_version_follows_assets(self):
        root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as directory:
            project = Path(directory) / "project"
            shutil.copytree(root, project, ignore=shutil.ignore_patterns(
                ".git", "node_modules", "dist-render-pilot", ".env*"))
            build = runpy.run_path(str(project / "scripts/build-render-pilot.py"))["build"]
            worker = project / "dist-render-pilot/sw.js"
            build()
            first = worker.read_bytes()
            build()
            self.assertEqual(first, worker.read_bytes())
            with (project / "css/sakura-friendly.css").open("a") as css:
                css.write("\n/* ajuste */\n")
            build()
            self.assertNotEqual(first, worker.read_bytes())


if __name__ == "__main__":
    unittest.main()
