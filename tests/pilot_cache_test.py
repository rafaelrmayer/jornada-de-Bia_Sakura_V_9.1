"""Verifica o cache do piloto sem alterar a pasta publicada."""
import runpy
import re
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
            html = (project / "dist-render-pilot/index.html").read_text()
            self.assertIn('data-release-pilot="true"', html)
            self.assertIn('<a href="privacy.html">Política de Privacidade</a> · <a href="terms.html">Termos de Uso</a></p>', html)
            self.assertNotIn('data-local-only="true"', html)
            self.assertIn('value="edge-francisca"', html)
            self.assertIn('id="arasaacSearch"', html)
            self.assertNotIn('#arasaacSearch', re.search(r'<style>(.*?)</style>', html, re.S).group(1))
            csp = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', html).group(1)
            directives = dict((parts[0], parts[1:]) for line in csp.split(';') if (parts := line.split()))
            self.assertEqual(directives['connect-src'], [
                "'self'", "https://servi-o-edge-tts.onrender.com/api/tts",
                "https://api.arasaac.org/v1/pictograms/pt/search/",
                "https://static.arasaac.org/pictograms/"])
            self.assertEqual(directives['img-src'], ["'self'", "data:", "blob:", "https://static.arasaac.org/pictograms/"])
            self.assertNotIn('id="dataGoogleStart"', html)
            self.assertNotIn('id="dataSharingConnect"', html)
            for path in ['google-access','data-api-client','data-account']:
                self.assertFalse((project / f"dist-render-pilot/js/{path}.js").exists())
                self.assertNotIn(f'./js/{path}.js', first.decode())
            self.assertNotIn('https://servi-o-edge-tts', first.decode())
            self.assertNotIn('https://api.arasaac.org', first.decode())

            build()
            self.assertEqual(first, worker.read_bytes())
            with (project / "css/sakura-friendly.css").open("a") as css:
                css.write("\n/* ajuste */\n")
            build()
            self.assertNotEqual(first, worker.read_bytes())


if __name__ == "__main__":
    unittest.main()
