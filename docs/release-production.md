# Jornada de Bia — preparação da versão definitiva

Em 21/12/2026, a compilação definitiva foi separada do piloto. O responsável pelo
projeto informou a conclusão da revisão jurídica e escolheu manter a integração
opcional atual da voz Francisca Neural (Edge TTS), não Azure Speech. Esse registro
não substitui os documentos internos de validação e não certifica a conformidade
dos fornecedores.

## Compilar e publicar

| Ambiente | Comando | Diretório a publicar |
| --- | --- | --- |
| Piloto (dados fictícios) | `python3 scripts/build-render-pilot.py` | `dist-render-pilot` |
| Candidato de loja (homologação interna) | `python3 scripts/build-render-pilot.py --store-candidate` | `dist-store-candidate` |
| Produção definitiva | `python3 scripts/build-render-pilot.py --production` | `dist-production` |

Use um site estático separado no Render para a produção, HTTPS e deploy manual
da revisão aprovada. Não altere o comando nem o endereço do piloto. O endereço
público de produção ainda precisa ser definido e validado; informe os links
`privacy.html` e `terms.html` dessa origem na ficha da loja. O pacote de
produção não publica automaticamente, não cria conta na loja e não é um MSIX.

## Proteções e informações públicas

- Tema inicial rosa claro num perfil novo; escolhas posteriores são preservadas.
- A comunicação local não exige conta. Conta Google, sincronização familiar e
  laboratório de URL externa não fazem parte dos pacotes públicos.
- A voz do aparelho é o padrão. Francisca exige desbloqueio administrativo,
  leitura do aviso e marcação explícita da autorização, sem seleção prévia.
  O estado é apenas da sessão. Selecionar voz local, bloquear a administração
  ou sair da página encerra a autorização.
- A política explica o fluxo real: proxy Render (Oregon, EUA), biblioteca
  não oficial edge-tts, Microsoft Edge TTS, transferência internacional e
  possibilidade de tratamento do conteúdo e metadados por terceiros.
  Não se presume ausência de registros nos serviços externos.
- A busca ARASAAC e as saídas WhatsApp são explicitadas na política e no aviso
  de uso; os diálogos de segurança, exportação e exclusão locais são mantidos.
- A produção retira o aviso de dados fictícios; piloto e candidato interno
  preservam suas restrições. A política e os termos da produção são gerados
  no build sem alterar os documentos do piloto.

## Verificação e publicação

1. Executar `node --test tests/*.test.cjs` e `python3 tests/pilot_cache_test.py`.
2. Servir `dist-production` num ambiente de teste e rodar
   `BIA_TEST_PRODUCTION=true BIA_TEST_SITE=http://127.0.0.1:8177/ node tests/browser/voice-privacy.cjs`
   com Chromium instalado. O teste intercepta conexões externas, não usa dados reais.
3. Após publicar a revisão aprovada, confirmar política/termos acessíveis sem
   login, tema inicial, navegação por teclado e TalkBack, voz local e consentimento,
   ARASAAC, limpeza e backup, ausência de laboratório e conta, recarga offline.
4. Preparar a distribuição PWA na Microsoft Store com o endereço definitivo,
   preencher público-alvo, privacidade e demais declarações de acordo com o
   comportamento efetivo do pacote; submeter à revisão da loja.

## Reforços de segurança da auditoria de 21/12/2026

- Validar os registros internos dos backups antes de restaurar (inclusive o
  formato legado não criptografado). Identificadores de cartões são strings
  alfanuméricas com hífen/underscore; contatos e históricos têm IDs numéricos.
  Arquivos malformados são recusados, sem substituir os dados atuais.
- Os botões não contêm comandos JavaScript interpolados. O pacote público
  usa CSP com `script-src 'self'; script-src-attr 'none'`; estilos inline
  continuam permitidos para preservar o visual. Configurar também cabeçalhos
  HTTP na hospedagem (`Content-Security-Policy: frame-ancestors 'none'`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`).
  `frame-ancestors` não funciona via meta tag.
- Cinco erros do PIN iniciam bloqueio de 30 segundos; o ciclo seguinte de
  cinco erros inicia 60 segundos, depois 120, até 15 minutos. O PIN permanece
  uma barreira local de administração, não autenticação de servidor.
- O Modo Calmo interrompe efeitos sonoros e vibração, preservando a
  vocalização dos cartões solicitados. O cache inicial inclui o ramo da
  Sakura e ícones PNG de 192/512 px, inclusive variante maskable.
- Homologar importação de cópia própria e cópia de versão anterior com dados
  fictícios, verificar a aparência rosa clara em perfil novo e confirmar
  funcionamento offline, PIN, contatos e fala em navegador real antes de
  distribuir a versão definitiva. Não apagar dados reais para testar.
