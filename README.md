# 🌸 Jornada de Bia — Sakura

**Comunicação, autonomia e tecnologia assistiva.**

A Jornada de Bia é um projeto independente de Comunicação Aumentativa e Alternativa (CAA), criado por **Rafael Ricardo Mayer** a partir de uma necessidade pessoal: apoiar sua filha Bia a expressar desejos, necessidades, sentimentos e escolhas.

O aplicativo respeita diferentes formas de comunicação, incluindo símbolos, frases e gestos. Está publicado e em evolução, com testes técnicos e validação prática contínua. Não substitui acompanhamento profissional nem realiza avaliação clínica.

**[Abrir a Jornada de Bia](https://rafaelrmayer.github.io/jornada-de-Bia_Sakura_V_9.1/)**

**Para começar:** abra **Comunicação**, escolha o cartão **Quero água** e toque para ouvir a mensagem. As funções locais estão disponíveis sem conta.

## Começar a usar

1. Abra o aplicativo e explore **Comunicação**. A versão pública não exige cadastro nem login.
2. Personalize frases, categorias, símbolos e preferências conforme as necessidades da pessoa.
3. Em **Apoio**, ajuste aparência, acessibilidade e voz. A administração utiliza um PIN local.
4. Se desejar guardar uma cópia dos dados, use **Apoio → Backup e restauração**, após desbloquear a administração.

A aplicação é uma PWA: pode ser instalada em navegadores compatíveis. Após o carregamento e cache dos recursos, as funções locais podem ser usadas offline. A disponibilidade da voz offline depende das vozes instaladas no dispositivo. Serviços externos opcionais exigem conexão.

## O que o aplicativo oferece

| Área | Recursos |
|---|---|
| **Comunicação** | Frases e símbolos, categorias, reprodução por voz, criação de conteúdo, atalhos das frases mais usadas e lixeira local recuperável. |
| **Rotina** | Atividades por período, horários opcionais e organização pelo responsável. |
| **Música e atividades** | Desenho, sons, jogos visuais e atividades de exploração. |
| **Jardim da Bia** | Até cinco expressões em acompanhamento, flores, registros do adulto, contextos, apoio observado e variedade de funções comunicativas. |
| **Relatório para a fono** | Resumo semanal visual, contagens por expressão, contexto e função, observações e revisão antes de imprimir em PDF ou compartilhar texto. |
| **Saúde e cuidados** | Alergias, nível de suporte informado, sensibilidades, gestos de dor ou desconforto e preferências de atendimento, apenas no aparelho. |
| **Modo Calmo** | Ambiente e recursos voltados ao conforto sensorial. |
| **Apoio** | Quatro blocos: Aparência e acessibilidade, Voz, Backup e restauração e Família e responsáveis. |

A navegação principal mantém Saúde e cuidados e Modo Calmo como destinos separados. Cartões, símbolos e frases estão reunidos em Comunicação.

### Jardim e relatórios

O adulto registra se houve apoio, o contexto e a função comunicativa: pedir, recusar, comentar ou chamar atenção, entre as opções disponíveis. A captura opcional de um acionamento no aplicativo **não identifica espontaneidade**; o adulto revisa antes de a observação entrar no resumo.

As flores representam o acompanhamento, sem ranking ou notas. A consolidação de uma expressão é uma decisão manual com o responsável e a fono, não uma conclusão automática baseada em frequência.

Na revisão do relatório, informações de Saúde e cuidados só são incluídas se o responsável selecionar os campos. Todos começam desmarcados. A prévia permite conferir o conteúdo antes de gerar uma cópia.

## Arquitetura e recursos experimentais

A versão pública usa HTML, CSS e JavaScript, armazenamento local e cache PWA.
A voz inicial é local; Francisca Neural online é opção do responsável após aviso e PIN, quando disponível.
A busca ARASAAC é explícita, administrativa e opcional.
A Data API, entrada Google, convites e laboratório remoto foram mantidos no código histórico para testes isolados
em loopback, mas não são carregados como funcionalidades da interface pública.
O aprendizado e as sugestões cotidianas executam no dispositivo e não são avaliações clínicas.

## Privacidade, saúde e backups

A [página de privacidade e licenças](https://rafaelrmayer.github.io/jornada-de-Bia_Sakura_V_9.1/privacy.html) explica
quais dados ficam no aparelho, quais serviços recebem dados e como apagar ou exportar informações. Consulte também [Termos de Uso](terms.html).
O código e os materiais próprios usam a [PolyForm Noncommercial 1.0.0](LICENSE),
com [aviso de autoria](NOTICE). Pictogramas e demais componentes de terceiros
mantêm suas condições próprias.

- Não há campos de CPF, endereço ou documentos no formulário de Saúde e cuidados.
- Saúde permanece no aparelho e exige desbloqueio administrativo para acesso pela interface. Não é incluída nos novos backups gerais.
- O importador descarta saúde de backups antigos. Arquivos já exportados anteriormente não são alterados por uma atualização do app.
- O backup local por arquivo é protegido com senha e criptografia. Essa senha não é o PIN; guarde-a separadamente.
- O PIN protege a interface, mas não criptografa os dados locais do navegador. Limpar o navegador ou perder o aparelho pode eliminar informações locais, inclusive saúde, que não entra no backup geral.
- Um PDF ou texto exportado fica fora do controle do aplicativo. Compartilhe apenas o necessário com pessoas escolhidas pelo responsável.

Esses mecanismos não constituem, por si só, certificação de conformidade com a LGPD. O tratamento real dos dados e a proteção do dispositivo também precisam ser considerados.

## Acessibilidade e voz

Opções de texto ampliado, contraste, redução de movimento, alvos de toque e aparência ajudam a adaptar a experiência. A voz guiada opcional permite explorar e confirmar separadamente: a prévia não registra comunicação nem aprendizado.

O anúncio por foco vem desligado e deve ser avaliado junto com TalkBack ou VoiceOver para evitar falas sobrepostas. Compatibilidade com leitores de tela e uso em celulares continuam sujeitos a testes práticos; não há declaração de conformidade integral com WCAG.

## Executar localmente

O frontend não exige instalação de dependências ou compilação. Com Python 3 instalado, na pasta do repositório:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Abra **http://localhost:8000**. Evite abrir `index.html` diretamente por `file://`, pois recursos de segurança e PWA dependem de um contexto apropriado.

Os recursos locais não precisam do backend. O fluxo legado de conta e laboratório é exclusivo de teste explícito em loopback; não o habilite em sites públicos.

### Verificação técnica

Com Node.js instalado:

```bash
node --test tests/*.test.cjs
```

O fluxo de navegador em `tests/browser/simpler-phrases.cjs` exige Playwright, Chromium e o site servido localmente:

```bash
BIA_TEST_SITE=http://127.0.0.1:8000 node tests/browser/simpler-phrases.cjs
```

Se necessário, informe o executável em `BIA_CHROMIUM_PATH`. O teste usa API, Google e vozes simulados, sem validar entrega de serviços reais. A suíte Node possui testes automatizados; validação automatizada não substitui os testes de uso.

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

- Confirmar as condições do serviço externo Edge TTS, inclusive logs e localização, antes da homologação da distribuição.
- Repetir o teste de lixeira e restauração na interface simplificada.
- Conferir Saúde e cuidados e a seleção no relatório após publicar.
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
origem do piloto. Conta, compartilhamento, laboratório e chamadas externas de voz e busca ficam desativados. Faça os
testes com dados fictícios. O piloto é acessível por URL pública.

A homologação cobre comunicação por cartões, composição de frases,
preferências, voz disponível no dispositivo e funcionamento da PWA. Após o
deploy, confira esses fluxos no Android, incluindo navegação com TalkBack.
