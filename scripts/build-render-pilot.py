"""Build the isolated static pilot served by Render."""

from pathlib import Path
import shutil
import hashlib


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "dist-render-pilot"
FILES = ("icon.svg", "manifest.json", "sw.js", "privacy.html", "terms.html", "LICENSE", "NOTICE")
DIRECTORIES = ("assets", "css", "icons", "js")


def build():
    source = (ROOT / "index.html").read_text(encoding="utf-8")
    policy = (
        '    <meta http-equiv="Content-Security-Policy" '
        'content="connect-src \'self\' https://servi-o-edge-tts.onrender.com/api/tts '
        'https://api.arasaac.org/v1/pictograms/pt/search/ https://static.arasaac.org/pictograms/; '
        'script-src \'self\' \'unsafe-inline\'; '
        'img-src \'self\' data: blob: https://static.arasaac.org/pictograms/; media-src \'self\' blob: data:; font-src \'self\' data:; '
        'style-src \'self\' \'unsafe-inline\'; object-src \'none\'; '
        'frame-src \'none\'; form-action \'self\'; base-uri \'self\'">\n'
        '    <meta name="robots" content="noindex, nofollow">\n'
        '    <style>\n'
        '        [aria-labelledby="dataAccountTitle"], .support-sharing, #experimentalCardsAdmin { display: none !important; }\n'
        '    </style>\n'
    )
    notice = (
        '\n        <p class="settings-group">Versão de testes. Use dados fictícios. '
        'Conta Google desativada. A voz online e a busca ARASAAC são opcionais e enviam dados somente quando utilizadas. O WhatsApp pode receber o texto ao abrir. '
        '<a href="privacy.html">Política de Privacidade</a> · <a href="terms.html">Termos de Uso</a></p>'
    )
    head = '    <meta charset="UTF-8">\n'
    main = '<main class="main-content" id="mainContent" tabindex="-1">'
    if source.count(head) != 1 or source.count(main) != 1:
        raise RuntimeError("Revise os pontos de inserção do piloto no index.html.")
    html = source.replace(head, head + policy).replace(main, main + notice)
    # Marcador de pacote independente da seleção de voz: nem em loopback o
    # pacote publicado pode iniciar a conta ou o laboratório experimental.
    html = html.replace('<html lang="pt-BR">', '<html lang="pt-BR" data-release-pilot="true">', 1)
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
    html = html.replace('Conta e backup', 'Backup e troca de aparelho').replace('Contatos de apoio, PIN e convites.', 'Contatos de apoio e PIN.')
    html = html.replace('Guardar frases e recuperar cópias.', 'Desbloqueie a administração para transferir o aprendizado.')
    offline = (ROOT / "sw.js").read_text(encoding="utf-8")
    account_modules = ('google-access', 'data-api-client', 'data-account')
    for module in account_modules:
        html = html.replace(f'<script src="js/{module}.js"></script>', '')
        offline = offline.replace(f"'./js/{module}.js', ", '')
    if 'dataAccountTitle">' in html or 'dataSharingConnect' in html:
        raise RuntimeError("Revisar remoção da conta no piloto.")

    OUTPUT.mkdir(exist_ok=True)
    (OUTPUT / "index.html").write_text(html, encoding="utf-8")
    for name in FILES:
        shutil.copy2(ROOT / name, OUTPUT / name)
    (OUTPUT / "sw.js").write_text(offline, encoding="utf-8")
    for name in DIRECTORIES:
        shutil.copytree(ROOT / name, OUTPUT / name, dirs_exist_ok=True)
    for module in account_modules:
        (OUTPUT / "js" / f"{module}.js").unlink(missing_ok=True)


    # A atualização do worker depende de uma mudança nos seus bytes.
    digest = hashlib.sha256()
    for path in sorted(OUTPUT.rglob("*")):
        if path.is_file() and path != OUTPUT / "sw.js":
            digest.update(path.relative_to(OUTPUT).as_posix().encode() + b"\0")
            digest.update(hashlib.sha256(path.read_bytes()).digest())
    worker = OUTPUT / "sw.js"
    source = worker.read_text(encoding="utf-8")
    worker.write_text(source.replace("jornada-bia-sakura-", "jornada-bia-sakura-" +
                                     digest.hexdigest()[:16] + "-", 1), encoding="utf-8")


if __name__ == "__main__":
    build()
