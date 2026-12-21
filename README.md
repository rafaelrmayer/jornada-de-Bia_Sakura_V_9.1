# 🌸 Jornada de Bia — Sakura

**Comunicação, autonomia e tecnologia assistiva.**

A Jornada de Bia é um projeto independente de Comunicação Aumentativa e Alternativa (CAA), criado por **Rafael Ricardo Mayer** a partir de uma necessidade pessoal: apoiar sua filha Bia a expressar desejos, necessidades, sentimentos e escolhas.

O aplicativo respeita diferentes formas de comunicação, incluindo símbolos, frases e gestos. Está publicado e em evolução, com testes técnicos e validação prática contínua. Não substitui acompanhamento profissional nem realiza avaliação clínica.

**[Abrir a Jornada de Bia](https://rafaelrmayer.github.io/jornada-de-Bia_Sakura_V_9.1/)**

**Para começar:** abra **Comunicação**, escolha o cartão **Quero água** e toque para ouvir a mensagem. As funções locais estão disponíveis sem conta.

## Começar a usar

1. Abra o aplicativo e explore **Comunicação**. As funções locais não exigem conta Google.
2. Personalize frases, categorias, símbolos e preferências conforme as necessidades da pessoa.
3. Em **Apoio**, ajuste aparência, acessibilidade e voz. A administração utiliza um PIN local.
4. No piloto, desbloqueie a administração e abra **Apoio → Backup e troca de aparelho → Exportar aprendizado protegido**. Transfira por cabo e escolha **Importar backup** no destino. Para usar o Google Drive, escolha **Salvar no Drive ou compartilhar**, crie uma senha e toque em **Preparar arquivo → Escolher aplicativo**. Se o Drive não estiver disponível, use **Baixar arquivo** e faça o upload pelo Drive. Confira a conta e a pasta privada. A Jornada não verifica a conclusão do upload. A senha é indispensável. O arquivo leva apenas faixas de uso de cartões e pares permitidos e respostas dos sete exercícios. Mantém o progresso já existente no destino. A cópia completa privada pode conter mensagens, frases aprendidas e contatos.

A aplicação é uma PWA: pode ser instalada em navegadores compatíveis. Após o carregamento e cache dos recursos, as funções locais podem ser usadas offline. A disponibilidade da voz offline depende das vozes instaladas no dispositivo. O acesso por conta e o laboratório externo estão desativados nesta versão; serviços externos autorizados exigem conexão.

## O que o aplicativo oferece

| Área | Recursos |
|---|---|
| **Comunicação** | Frases e símbolos, categorias, reprodução por voz, criação de conteúdo, atalhos das frases mais usadas e lixeira local recuperável. |
| **Rotina** | Atividades por período, horários opcionais e organização pelo responsável. |
| **Música e atividades** | Desenho, sons, jogos visuais e atividades de exploração. |
| **Jardim da Bia** | Até cinco expressões em acompanhamento, flores, registros do adulto, contextos, apoio observado e variedade de funções comunicativas. |
| **Relatório para a fono** | Resumo semanal visual, contagens por expressão, contexto e função, observações e revisão antes de imprimir em PDF ou compartilhar texto. |
| **Modo Calmo** | Ambiente e recursos voltados ao conforto sensorial. |
| **Apoio** | Quatro blocos: Aparência e acessibilidade, Voz, Backup e troca de aparelho e Família e responsáveis. |

Cartões, símbolos e frases estão reunidos em Comunicação.

### Jardim e relatórios

O adulto registra se houve apoio, o contexto e a função comunicativa: pedir, recusar, comentar ou chamar atenção, entre as opções disponíveis. A captura opcional de um acionamento no aplicativo **não identifica espontaneidade**; o adulto revisa antes de a observação entrar no resumo.

As flores representam o acompanhamento, sem ranking ou notas. A consolidação de uma expressão é uma decisão manual com o responsável e a fono, não uma conclusão automática baseada em frequência.

Os relatórios não consultam fichas médicas antigas.

## Conta e compartilhamento

A conta Google, a sincronização e o laboratório de API externa foram desativados na versão pública; o código histórico fica restrito a testes explícitos em ambiente local. O PIN administrativo não exige login. Para transferir dados, use a exportação por arquivo criptografado; não há acesso direto à conta Drive. Registros legados de serviços anteriores exigem atendimento específico de privacidade.

## APIs e arquitetura

| Componente | Papel e limites |
|---|---|
| **Aplicativo web / GitHub Pages** | HTML, CSS e JavaScript; interface, dados locais e cache PWA. |
| **Data API / Render** | Backend histórico, desativado na versão pública: autenticação Google, famílias, categorias, cartões, revisão de edições, lixeira, convites, permissões e histórico. |
| **PostgreSQL / Neon** | Persistência histórica dos dados da conta. A conexão do banco existe somente no backend. |
| **Google Identity Services** | Login desativado na versão pública; a API valida a credencial antes de emitir a sessão própria do aplicativo. |
| **Web Speech API** | Vozes disponíveis no navegador/dispositivo. |
| **Serviço Edge TTS** | Opção de voz online; o texto solicitado é enviado ao serviço de voz. |
| **Neural API** | Demonstração externa desativada na versão pública. |

**Data API:** https://jornada-de-bia-data-api.onrender.com

**Repositório do backend:** [jornada-de-bia-data-api](https://github.com/rafaelrmayer/jornada-de-bia-data-api) — acesso conforme as permissões do repositório.

O navegador não recebe credenciais PostgreSQL, segredo JWT ou chaves privadas de serviços. CORS restringe as origens permitidas; autenticação e permissões são verificadas pela API. Hospedagens gratuitas podem apresentar espera ao reativar serviços após inatividade.

### Aprendizado e laboratório

O projeto contém aprendizado local, sugestões contextuais e experimentos com Random Forest e rede neural. A demonstração neural usa pesos sintéticos e pode executar no navegador; a consulta externa fica desativada na versão pública. Não é um modelo clinicamente validado nem determina a intenção da pessoa.

O laboratório fica desativado fora dos testes locais explícitos e depende da autorização específica do backend. Essa restrição da interface não torna o JavaScript público privado nem substitui controles próprios da API externa.

## Privacidade, saúde e backups

A [minuta de RIPD](docs/ripd-piloto.md) e a [matriz de bases legais](docs/bases-legais.md) registram riscos, alternativas e pendências para revisão pelo controlador.

Consulte o [registro de privacidade do piloto](docs/privacidade-piloto.md) para revisar o uso de dados fictícios, o atendimento de pedidos e a resposta a incidentes.

A [Política de Privacidade](privacy.html) e os [Termos de Uso](terms.html) explicam
quais dados ficam no aparelho, quais serviços recebem dados e como apagar ou exportar informações.
O código e os materiais próprios usam a [PolyForm Noncommercial 1.0.0](LICENSE),
com [aviso de autoria](NOTICE). Pictogramas e demais componentes de terceiros
mantêm suas condições próprias.

- A ficha médica foi retirada até a avaliação jurídica. Para conferir e remover dados anteriores, desbloqueie a administração e abra Apoio → Família e responsáveis → Conferir e remover dados antigos.
- O importador descarta saúde de backups antigos. Arquivos já exportados anteriormente não são alterados por uma atualização do app.
- O backup local por arquivo é protegido com senha e criptografia. Essa senha não é o PIN e não é recuperada pelo Google.
- Registros de contas de versões anteriores e backups externos não são apagados pela limpeza local; fale com o controlador pelo contato da política.
- O PIN protege a interface, mas não criptografa os dados locais do navegador. Limpar o navegador ou perder o aparelho pode eliminar informações locais, inclusive saúde, que não entra no backup geral.
- Um PDF ou texto exportado fica fora do controle do aplicativo. Compartilhe apenas o necessário com pessoas escolhidas pelo responsável.

Esses mecanismos não constituem, por si só, certificação de conformidade com a LGPD. O tratamento real dos dados e a proteção do dispositivo também precisam ser considerados.

## Acessibilidade e voz

A voz local é o padrão. Francisca (Edge TTS) está disponível no piloto para testes com textos fictícios e exige desbloqueio e confirmação a cada abertura. Bloqueie a administração, volte à voz local ou saia da página para interromper novos envios. A busca online de pictogramas ARASAAC é explícita, na edição administrativa de símbolos; use termos genéricos, sem dados pessoais. A fonte Nunito Latin vem do pacote @fontsource-variable/nunito 5.2.6 e acompanha a [licença OFL](assets/fonts/OFL.txt).

Opções de texto ampliado, contraste, redução de movimento, alvos de toque e aparência ajudam a adaptar a experiência. A voz guiada opcional permite explorar e confirmar separadamente: a prévia não registra comunicação nem aprendizado.

O anúncio por foco vem desligado e deve ser avaliado junto com TalkBack ou VoiceOver para evitar falas sobrepostas. Compatibilidade com leitores de tela e uso em celulares continuam sujeitos a testes práticos; não há declaração de conformidade integral com WCAG.

## Executar localmente

O frontend não exige instalação de dependências ou compilação. Com Python 3 instalado, na pasta do repositório:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Abra **http://localhost:8000**. Evite abrir `index.html` diretamente por `file://`, pois recursos de segurança e PWA dependem de um contexto apropriado.

Os recursos locais não precisam do backend. O acesso Google em desenvolvimento exige configuração da origem e do cliente OAuth correspondente; não habilite origens indiscriminadamente na API de produção.

### Verificação técnica

Com Node.js instalado:

```bash
node --test tests/*.test.cjs
```

O fluxo de navegador em `tests/browser/simpler-phrases.cjs` exige Playwright, Chromium e o site servido localmente:

```bash
BIA_TEST_SITE=http://127.0.0.1:8000 node tests/browser/simpler-phrases.cjs
```

Se necessário, informe o executável em `BIA_CHROMIUM_PATH`. O teste usa API, Google e vozes simulados, sem validar entrega de serviços reais. A suíte Node atual possui 95 testes; validação automatizada não substitui os testes de uso.

## Documentação por assunto

| Assunto | Guia |
|---|---|
| Comunicação unificada e frases mais usadas | [COMUNICACAO_UNIFICADA.md](COMUNICACAO_UNIFICADA.md) |
| Lixeira local e recuperação | [FRASES_E_LIXEIRA.md](FRASES_E_LIXEIRA.md) |
| Entrada com Google | [ACESSO_GOOGLE.md](ACESSO_GOOGLE.md) |
| Convites e permissões | [COMPARTILHAR_FAMILIA.md](COMPARTILHAR_FAMILIA.md) |
| Organização do Apoio | [APOIO_ORGANIZADO.md](APOIO_ORGANIZADO.md) |
| Saúde local e inclusão no relatório | [SAUDE_E_CUIDADOS.md](SAUDE_E_CUIDADOS.md) |
| Voz guiada e testes | [VOZ_GUIADA_E_TESTES.md](VOZ_GUIADA_E_TESTES.md) |
| Laboratório administrativo | [LABORATORIO_ADMIN.md](LABORATORIO_ADMIN.md) |
| Texto de apresentação para redes sociais | [DIVULGACAO_REDES_SOCIAIS.md](DIVULGACAO_REDES_SOCIAIS.md) |

Arquivos `CHANGELOG_*`, `NOTAS_*` e documentos de versões anteriores registram a evolução do projeto. Algumas instruções históricas, como login por senha, foram substituídas pelos fluxos descritos neste README.

## Próximas validações

- Conferir permissões de consulta e edição com uma segunda conta real.
- Repetir o teste de lixeira e restauração na interface simplificada.
- Verificar ausência da aba médica e dos campos de saúde nos relatórios.
- Continuar os testes de voz, navegação e acessibilidade em dispositivos reais.

## Autor

**Rafael Ricardo Mayer** — desenvolvedor e pesquisador independente, com interesse em inteligência artificial, acessibilidade, educação e tecnologia assistiva.

[GitHub](https://github.com/rafaelrmayer) · [LinkedIn](https://www.linkedin.com/in/rafael-ricardo-mayer-478647a4/) · [Portfólio](https://rafaelrmayer.github.io/)

**Comunicação é um direito. A tecnologia deve ajudar a torná-lo acessível.**

## Versão de testes no Render

O piloto usa um site estático separado. Configure o comando de build como
`python3 scripts/build-render-pilot.py` e o diretório publicado como
`dist-render-pilot`. Use uma branch de homologação com deploy manual.

A compilação adiciona um aviso de teste e restringe conexões do aplicativo à
origem do piloto e aos endereços HTTPS específicos do Edge TTS e do ARASAAC. Conta, compartilhamento por conta e laboratório continuam desativados. Faça os
testes com dados fictícios. O piloto é acessível por URL pública.

A homologação cobre comunicação por cartões, composição de frases,
preferências, voz local, Francisca opcional, busca ARASAAC e funcionamento da PWA. Após o
deploy, confira esses fluxos no Android, incluindo navegação com TalkBack.

## Versão definitiva (produção)

Para gerar a versão definitiva separada do piloto e do candidato de homologação:

```sh
python3 scripts/build-render-pilot.py --production
```

Publique somente `dist-production` em um site estático separado. O comando
padrão do piloto não mudou. A produção mantém a voz local como padrão,
solicita autorização expressa para a Francisca Neural online e disponibiliza
links para Política de Privacidade e Termos de Uso sem login.
Veja [o procedimento de release e os testes](docs/release-production.md).
