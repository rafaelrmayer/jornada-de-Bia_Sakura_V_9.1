"""Build the isolated pilot, internal store candidate, or public production package."""

from pathlib import Path
import shutil
import hashlib
import argparse


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "dist-render-pilot"
FILES = ("icon.svg", "manifest.json", "sw.js", "privacy.html", "terms.html", "LICENSE", "NOTICE")
DIRECTORIES = ("assets", "css", "icons", "js")


def build(store_candidate=False, production=False):
    # The default Render command must always keep the pilot and its warning.
    if store_candidate and production:
        raise ValueError("Selecione apenas um modo de build.")
    public_package = store_candidate or production
    output = ROOT / "dist-production" if production else ROOT / "dist-store-candidate" if store_candidate else OUTPUT
    source = (ROOT / "index.html").read_text(encoding="utf-8")
    policy = (
        '    <meta http-equiv="Content-Security-Policy" '
        'content="connect-src \'self\' https://servi-o-edge-tts.onrender.com/api/tts '
        'https://api.arasaac.org/v1/pictograms/pt/search/ https://static.arasaac.org/pictograms/; '
        'script-src \'self\'; script-src-attr \'none\'; '
        'img-src \'self\' data: blob: https://static.arasaac.org/pictograms/; media-src \'self\' blob: data:; font-src \'self\' data:; '
        'style-src \'self\' \'unsafe-inline\'; object-src \'none\'; '
        'frame-src \'none\'; form-action \'self\'; base-uri \'self\'">\n'
        '    <meta name="robots" content="noindex, nofollow">\n'
        '    <style>\n'
        '        [aria-labelledby="dataAccountTitle"], .support-sharing, #experimentalCardsAdmin { display: none !important; }\n'
        '    </style>\n'
    )
    if production:
        policy = policy.replace('    <meta name="robots" content="noindex, nofollow">\n', "")
    legal_links = '<a href="privacy.html">Política de Privacidade</a> · <a href="terms.html">Termos de Uso</a></p>'
    external_notice = (
        'A voz online e a busca ARASAAC são opcionais e enviam dados somente quando utilizadas. '
        'O WhatsApp pode receber o texto ao abrir. '
    )
    pilot_notice = '' if public_package else 'Versão de testes. Use dados fictícios. Conta Google desativada. '
    notice = '\n        <p class="settings-group">' + pilot_notice + external_notice + legal_links
    head = '    <meta charset="UTF-8">\n'
    main = '<main class="main-content" id="mainContent" tabindex="-1">'
    if source.count(head) != 1 or source.count(main) != 1:
        raise RuntimeError("Revise os pontos de inserção do piloto no index.html.")
    html = source.replace(head, head + policy).replace(main, main + notice)
    # Marcador de pacote independente da seleção de voz: nem em loopback o
    # pacote publicado pode iniciar a conta ou o laboratório experimental.
    marker = 'data-release-store="true"' if public_package else 'data-release-pilot="true"'
    if production:
        marker += ' data-release-production="true"'
    if production:
        html = html.replace('        <p id="onlineVoiceTestNotice"><strong>Use somente frases fictícias nesta versão de testes.</strong></p>\n', '')
    html = html.replace('<html lang="pt-BR">', f'<html lang="pt-BR" {marker}>', 1)
    html = "\n".join(
        line for line in html.split("\n")
        if 'fonts.googleapis.com' not in line and 'fonts.gstatic.com' not in line
    )

    # O pacote público não carrega login, convites ou sincronização.
    for start, end in [
        ('<section class="settings-group data-account" aria-labelledby="dataAccountTitle" hidden inert>', '<div class="settings-group backup-section'),
        ('<div class="data-account support-sharing" hidden inert>', '<details class="support-option admin-protected" hidden><summary>Biometria'),
    ]:
        left = html.index(start)
        right = html.index(end, left)
        # O intervalo já inclui todos os fechamentos da seção removida.
        # Não fechar o contêiner de Apoio, que contém as opções finais.
        html = html[:left] + html[right:]
    # Remove all lab markup, including its arbitrary HTTPS endpoint field;
    # keep the closing details of the surrounding support section.
    lab_start = '<section id="experimentalCardsAdmin"'
    lab_end = '</section></details>\n<details id="supportDanger"'
    left = html.index(lab_start)
    right = html.index(lab_end, left)
    html = html[:left] + html[right + len('</section>'):]
    if any(value in html for value in ('id="experimentalCardsAdmin"', 'id="neuralApiUrl"', 'id="neuralCardsMode"')):
        raise RuntimeError("Revisar remoção do laboratório.")
    html = html.replace('Conta e backup', 'Backup e troca de aparelho').replace('Contatos de apoio, PIN e convites.', 'Contatos de apoio e PIN.')
    html = html.replace('Guardar frases e recuperar cópias.', 'Desbloqueie a administração para transferir o aprendizado.')
    offline = (ROOT / "sw.js").read_text(encoding="utf-8")
    excluded_modules = ('google-access', 'data-api-client', 'data-account', 'card-suggestions')
    for module in excluded_modules:
        html = html.replace(f'<script src="js/{module}.js"></script>', '')
        offline = offline.replace(f"'./js/{module}.js', ", '').replace(f"  './js/{module}.js',\n", '')
    if 'dataAccountTitle">' in html or 'dataSharingConnect' in html:
        raise RuntimeError("Revisar remoção da conta no piloto.")

    if output.exists():
        shutil.rmtree(output)
    output.mkdir(exist_ok=True)
    (output / "index.html").write_text(html, encoding="utf-8")
    for name in FILES:
        shutil.copy2(ROOT / name, output / name)
    if public_package:
        # Only the explicit production build removes the fictional-data restriction.
        # Pilot and store candidate retain their distinct review instructions.
        privacy = (output / "privacy.html").read_text(encoding="utf-8")
        privacy = privacy.replace(
            'Na versão de teste, invente\n        nomes e histórias. Não coloque sua foto, seu telefone ou informações sobre sua saúde.',
            'Evite incluir sua foto, seu telefone ou informações sobre sua saúde nos cartões e frases.')
        left = privacy.index('    <h2>Antes de testar no piloto do Render</h2>')
        right = privacy.index('    <h2>O que fica neste aparelho</h2>', left)
        privacy = privacy[:left] + (
            '    <h2>Sobre a versão sem conta</h2>\n'
            '    <p>A conta Google, a sincronização familiar e o laboratório de API externa não estão disponíveis. '
            'A voz Francisca e a busca online de pictogramas são opcionais e requerem ação do responsável. '
            'A voz online ainda deve ser usada somente com frases fictícias até a validação das condições dos fornecedores. '
            'Ao acessar o site, a hospedagem pode receber seu IP e dados técnicos do navegador.</p>\n'
            '    <p>Rafael Ricardo Mayer, em nome próprio, é o controlador das operações que decide. '
            '<a href="#direitos">Veja como fazer um pedido de privacidade</a>.</p>\n\n'
        ) + privacy[right:]
        if production:
            privacy = privacy.replace(
                'A voz online ainda deve ser usada somente com frases fictícias até a validação das condições dos fornecedores. ',
                'A voz online fica desativada por padrão e requer autorização expressa do responsável nesta sessão. ')
            privacy = privacy.replace(
                'Use somente frases fictícias enquanto as condições dos fornecedores não forem validadas.',
                'Evite enviar nomes, dados de saúde ou outras informações pessoais desnecessárias. '
                'Autorize a transferência internacional de forma expressa na confirmação da voz online.')
            privacy = privacy.replace(
                'a retenção, os logs, as condições de processamento e transferências internacionais pelos fornecedores ainda precisam ser verificados antes de permitir textos reais.',
                'não é possível garantir a ausência de retenção ou registros nos serviços externos.')
            privacy = privacy.replace('17 de dezembro de 2026.', '21 de dezembro de 2026.', 1)
            privacy = privacy.replace('<meta name="robots" content="noindex, nofollow">', '')
            terms = (output / "terms.html").read_text(encoding="utf-8")
            terms = terms.replace(
                'Use a voz online apenas com frases fictícias enquanto suas condições de tratamento não forem validadas.',
                'A voz online é opcional e depende da autorização expressa do responsável; evite enviar informações pessoais desnecessárias. '
                'Para encerrar a autorização, selecione uma voz local, bloqueie a administração ou saia da página.')
            terms = terms.replace('17 de dezembro de 2026.', '21 de dezembro de 2026.', 1)
            terms = terms.replace('<meta name="robots" content="noindex, nofollow">', '')
            (output / "terms.html").write_text(terms, encoding="utf-8")
        (output / "privacy.html").write_text(privacy, encoding="utf-8")
    (output / "sw.js").write_text(offline, encoding="utf-8")
    for name in DIRECTORIES:
        shutil.copytree(ROOT / name, output / name, dirs_exist_ok=True)
    for module in excluded_modules:
        (output / "js" / f"{module}.js").unlink(missing_ok=True)


    # A atualização do worker depende de uma mudança nos seus bytes.
    digest = hashlib.sha256()
    for path in sorted(output.rglob("*")):
        if path.is_file() and path != output / "sw.js":
            digest.update(path.relative_to(output).as_posix().encode() + b"\0")
            digest.update(hashlib.sha256(path.read_bytes()).digest())
    worker = output / "sw.js"
    source = worker.read_text(encoding="utf-8")
    worker.write_text(source.replace("jornada-bia-sakura-", "jornada-bia-sakura-" +
                                     digest.hexdigest()[:16] + "-", 1), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--store-candidate", action="store_true",
                        help="Gera candidato de loja separado, somente para homologação interna.")
    mode.add_argument("--production", action="store_true",
                      help="Gera o pacote definitivo em dist-production, sem alterar o piloto.")
    args = parser.parse_args()
    build(store_candidate=args.store_candidate, production=args.production)
