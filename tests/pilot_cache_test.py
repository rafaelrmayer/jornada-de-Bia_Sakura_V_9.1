"""Verifica o cache do piloto sem alterar a pasta publicada."""
import runpy
import json
import struct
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
                ".git", "node_modules", "dist-render-pilot", "dist-store-candidate", "dist-production", ".env*"))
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
            self.assertEqual(directives['script-src'], ["'self'"])
            self.assertEqual(directives['script-src-attr'], ["'none'"])
            self.assertNotRegex(html, r'\sonclick=')
            self.assertIn('./assets/sakura-ramo-limpo.png', first.decode())
            manifest=json.loads((project / 'dist-render-pilot/manifest.json').read_text())
            for icon in manifest['icons']:
                if icon['type']!='image/png': continue
                icon_path=project / 'dist-render-pilot' / icon['src']
                self.assertIn(icon['src'], first.decode())
                size=struct.unpack('>II',icon_path.read_bytes()[16:24])
                self.assertEqual(icon['sizes'], f'{size[0]}x{size[1]}')
            self.assertEqual(directives['connect-src'], [
                "'self'", "https://servi-o-edge-tts.onrender.com/api/tts",
                "https://api.arasaac.org/v1/pictograms/pt/search/",
                "https://static.arasaac.org/pictograms/"])
            self.assertEqual(directives['img-src'], ["'self'", "data:", "blob:", "https://static.arasaac.org/pictograms/"])
            self.assertNotIn('id="dataGoogleStart"', html)
            self.assertNotIn('id="dataSharingConnect"', html)
            for path in ['google-access','data-api-client','data-account','card-suggestions']:
                self.assertFalse((project / f"dist-render-pilot/js/{path}.js").exists())
                self.assertNotIn(f'./js/{path}.js', first.decode())
            self.assertNotIn('https://servi-o-edge-tts', first.decode())
            self.assertNotIn('https://api.arasaac.org', first.decode())
            for marker in ['id="experimentalCardsAdmin"', 'id="neuralApiUrl"', 'id="neuralCardsMode"']:
                self.assertNotIn(marker, html)
            self.assertIn('Versão de testes. Use dados fictícios.', html)
            build(store_candidate=True)
            candidate = project / 'dist-store-candidate'
            final_html = (candidate / 'index.html').read_text()
            final_privacy = (candidate / 'privacy.html').read_text()
            self.assertIn('data-release-store="true"', final_html)
            for marker in ['data-release-pilot', 'Versão de testes.', 'ETAPA DE TESTE', 'id="neuralApiUrl"', 'id="experimentalCardsAdmin"']:
                self.assertNotIn(marker, final_html)
            self.assertIn('Política de Privacidade</a> · <a href="terms.html">Termos de Uso', final_html)
            external_notice = (
                'A voz online e a busca ARASAAC são opcionais e enviam dados somente quando utilizadas. '
                'O WhatsApp pode receber o texto ao abrir. '
            )
            self.assertIn('<p class="settings-group">' + external_notice + '<a href="privacy.html">', final_html)
            self.assertIn('Versão de testes. Use dados fictícios. Conta Google desativada. ' + external_notice, html)
            self.assertIn('Notificações manuais no dispositivo', final_html)
            self.assertIn('sem validação por servidor', final_html)
            self.assertIn('Microsoft Edge TTS', final_privacy)
            self.assertIn('Governo de Aragão, Espanha', final_privacy)
            self.assertIn('somente com frases fictícias', final_privacy)
            self.assertIn('WhatsApp', final_privacy)
            self.assertNotIn('Antes de testar no piloto do Render', final_privacy)
            self.assertFalse((candidate / 'js/card-suggestions.js').exists())
            self.assertFalse((candidate / 'js/data-account.js').exists())
            self.assertEqual(first, worker.read_bytes())


            build(production=True)
            production = project / 'dist-production'
            prod_html = (production / 'index.html').read_text()
            prod_privacy = (production / 'privacy.html').read_text()
            prod_terms = (production / 'terms.html').read_text()
            self.assertIn('data-release-store="true" data-release-production="true"', prod_html)
            self.assertIn('<p class="settings-group">' + external_notice + '<a href="privacy.html">', prod_html)
            for marker in ['data-release-pilot', 'Versão de testes.', 'onlineVoiceTestNotice',
                           'noindex', 'id="experimentalCardsAdmin"', 'id="dataAccountTitle"', 'id="dataSharingConnect"']:
                self.assertNotIn(marker, prod_html)
            for document in [prod_privacy, prod_terms]:
                self.assertNotIn('fictícias', document)
                self.assertNotIn('piloto do Render', document)
                self.assertIn('Francisca Neural', document)
                self.assertIn('ARASAAC', document)
                self.assertIn('WhatsApp', document)
            self.assertIn('autorização expressa', prod_privacy)
            self.assertIn('não é possível garantir a ausência de retenção', prod_privacy)
            self.assertFalse((production / 'js/card-suggestions.js').exists())
            self.assertFalse((production / 'js/data-account.js').exists())
            self.assertNotEqual((production / 'sw.js').read_bytes(), (candidate / 'sw.js').read_bytes())
            self.assertEqual(first, worker.read_bytes())
            with self.assertRaises(ValueError):
                build(store_candidate=True, production=True)

            build()
            self.assertEqual(first, worker.read_bytes())
            with (project / "css/sakura-friendly.css").open("a") as css:
                css.write("\n/* ajuste */\n")
            build()
            self.assertNotEqual(first, worker.read_bytes())


if __name__ == "__main__":
    unittest.main()
