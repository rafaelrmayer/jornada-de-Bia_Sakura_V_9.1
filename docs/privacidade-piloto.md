# Jornada de Bia — registro de privacidade do piloto

**Decisão recomendada para esta etapa** — manter os testes com dados fictícios. Este documento registra o que foi verificado na versão de homologação atualizada após o PR #93 e as decisões pendentes. É uma minuta de trabalho para revisão jurídica e operacional. Não atesta conformidade nem substitui um relatório de impacto completo.

**Controlador das operações que decide no piloto** — Rafael Ricardo Mayer, em nome próprio. Canal confirmado para pedidos de privacidade — rafael10mayer@gmail.com. Esse contato não equivale à nomeação formal de encarregado. Verificar a obrigação de indicação e documentação de eventual dispensa. Reavaliar os papéis de escolas, clínicas e outros parceiros antes de cada implantação.

## Inventário e decisões por finalidade

| Operação e finalidade | Dados, acesso e retenção | Decisão necessária |
|---|---|---|
| Servir o piloto e manter disponibilidade | Render pode receber IP, horário e informações do navegador mesmo com conteúdo fictício. Cache de arquivos do aplicativo no navegador. | Conferir contrato, papéis, registros, países, suboperadores, exclusão e prazos do provedor. Documentar a hipótese do art. 7º para os dados técnicos. |
| Atender pedidos de titulares | E-mail, relato e resposta no Gmail. O contato pode conter dados pessoais mesmo sem cadastro no app. | Avaliar o art. 7º, II, para obrigações legais efetivas. Restringir acesso, ativar autenticação em dois fatores, definir guarda e descarte. Não pedir informações sensíveis por padrão. |
| Comunicar e personalizar no aparelho | Cartões, frases, contatos e rotina no navegador. Até 50 mensagens e 30 registros de emoções. Hábitos e contagens podem durar até a exclusão. | Separar uso doméstico e operações sob decisão do projeto. Analisar arts. 7º, 11 e 14 conforme o conteúdo e a finalidade. Frases e inferências também podem revelar saúde. |
| Sugerir frases e acompanhar atividades | Padrões locais de até 240 confirmações em 90 dias. Outros históricos têm limites próprios descritos no aviso. Pausar não apaga o histórico. | Justificar cada campo e prazo. Conferir se a criança consegue rejeitar sugestões, pedir ajuda e usar a comunicação sem aceitar uso secundário. |
| Remover fichas antigas | Ficha desativada. Registros anteriores permanecem até exclusão confirmada. O PIN restringe a interface. Não cifra o armazenamento do navegador. | Determinar a hipótese específica do art. 11 e aplicar o art. 14 antes de qualquer tratamento real pelo projeto. Legítimo interesse não fundamenta o tratamento de dados sensíveis. |
| Exportar e recuperar | Backup geral cifrado por senha, sem fichas médicas. Importação e exportação de fichas desativadas. Relatórios podem sair sem senha. A exportação isolada de testes foi desativada. Cópias ficam com quem as recebe. | Avaliar necessidade, acesso e descarte. Não anexar cópias a pedidos de suporte. A ficha fica fora do backup geral, mas textos livres podem conter informação médica. |
| Contatar alguém | A abertura do WhatsApp pode transmitir número e texto antes do envio. O SOS usa uma mensagem sem o nome da criança. Telefonar aciona recursos do aparelho. | Avaliar exposição e destinatários, inclusive em aparelho compartilhado. Testar sem acionar destinatários reais. |
| Conta e laboratório | Conta Google, sincronização familiar e laboratório de API externa permanecem indisponíveis no piloto. | Antes de eventual ativação, mapear Google, Render, Neon e compartilhamento, permissões e exclusão. |
| Voz e busca online opcionais | Francisca e ARASAAC disponíveis no piloto somente para testes com conteúdo inventado. A voz exige desbloqueio e confirmação temporária; a busca ocorre na edição administrativa de símbolos. | Antes de uso de dados reais, mapear separadamente voz, imagens e fornecedores; verificar condições, revogação, retenção, transferências e direitos. |

Em cada linha registrar, fora do repositório público, responsável pela decisão, finalidade indispensável, dados mínimos, fundamento aprovado, evidência, prazo e critério de descarte. Para transferências internacionais efetivas, verificar os arts. 33 a 36 e a regulamentação da ANPD. Hospedagem e e-mail precisam dessa avaliação mesmo no piloto.

## Melhor interesse da criança e riscos

O benefício esperado é permitir expressão e autonomia. O maior dano previsível é expor comunicação ou saúde a outra pessoa, ou privar a criança de comunicação por uma perda de dados. A ausência de cadastro reduz a coleta. Ainda há risco em perfis de navegador compartilhados, arquivos exportados, links externos e registros de atendimento.

- Preferir perfil de teste separado, sem rosto, nome, telefone, diagnóstico ou relato identificável. Para testar voz e TalkBack, usar frases inventadas. Não gravar crianças nem publicar capturas com conteúdo pessoal.
- Verificar com famílias se o aviso é compreensível e acessível. Avaliar também recursos audiovisuais e comunicação alternativa conforme o art. 14, § 6º. Registrar barreiras e correções sem identificar participantes.
- Para cada operação real com crianças e adolescentes, demonstrar que o benefício supera o risco e documentar alternativa menos invasiva. A ANPD admite as hipóteses cabíveis dos arts. 7º e 11, sempre com prevalência do melhor interesse. Se a base escolhida para criança for consentimento, planejar consentimento específico e destacado de ao menos um dos pais ou responsável legal, verificação razoável, registro e revogação. Um PIN ou o acesso à página não comprovam consentimento.
- Avaliar a incidência do Estatuto Digital da Criança e do Adolescente e sua regulamentação. Preparar avaliação de impacto antes de ampliar o uso. A ANPD pode exigir RIPD conforme o art. 38.

## Como atender um pedido

1. Registrar em ambiente restrito o protocolo, data, versão, escopo, prazo e responsável. Nunca abrir uma issue pública com dados do titular.
2. Confirmar o recebimento. Solicitar o mínimo necessário para verificar identidade e representação, de forma proporcional ao risco. Não solicitar prontuário, PIN, arquivo completo ou fotos para a triagem.
3. Separar o que existe no dispositivo, no suporte, na hospedagem e na conta, quando aplicável. Orientar a família sobre a limpeza local sem exigir acesso ao aparelho. Não prometer apagar cópias de terceiros.
4. Para confirmação e acesso, observar o art. 19, com resposta simplificada imediata ou declaração completa em até 15 dias, conforme a modalidade e regras aplicáveis. Não estender esse prazo automaticamente a outros direitos. Documentar providências, eventual fundamento de retenção e comunicações aos destinatários quando exigíveis.
5. Responder em canal privado e registrar o encerramento. Descartar anexos desnecessários. Testar o processo com uma solicitação fictícia antes de convidar famílias.

**Resposta inicial sugerida** — “Recebi seu pedido sobre a Jornada de Bia. Para orientar você, preciso saber se usou o piloto ou a versão com conta e o que deseja resolver. Não envie documentos, senhas, fotos, backups nem informações de saúde. Se for necessário confirmar a representação, combinaremos uma forma segura.”

## Como agir diante de um incidente

1. Conter a exposição, registrar quando o controlador tomou conhecimento de que dados foram afetados e preservar evidência mínima com acesso restrito. Garantir alternativa de comunicação para a criança.
2. Identificar dados, volume, pessoas afetadas, destinatários, riscos e medidas de proteção. Priorizar crianças e dados sensíveis. Corrigir e verificar a contenção. Diferenciar uma falha reproduzida com dados fictícios de um incidente envolvendo dados pessoais reais.
3. Havendo risco ou dano relevante, comunicar à ANPD e aos titulares afetados. A regra geral é de três dias úteis a partir do conhecimento pelo controlador de que o incidente afetou dados pessoais, observada a regulamentação aplicável. Não aguardar o fim da investigação para iniciar a análise. Usar linguagem acessível e informar como reduzir danos.
4. Registrar também a decisão fundamentada de não comunicar, se aplicável. Manter o registro dos incidentes por pelo menos cinco anos conforme a Resolução CD/ANPD nº 15/2024, ressalvadas obrigações adicionais. Guardar registros e evidências fora do GitHub.

## Verificação e fontes

- Código — scripts/build-render-pilot.py, privacy.html, js/app.js, js/backup.js e js/backup-crypto.js. O teste tests/browser/pilot-privacy.cjs percorre as telas locais e verifica a política offline. Não avalia os registros internos do provedor, o sistema operacional ou serviços autenticados.
- [LGPD atualizada — Câmara dos Deputados](https://www2.camara.leg.br/legin/fed/lei/2018/lei-13709-14-agosto-2018-787077-normaatualizada-pl.html)
- [Enunciado da ANPD sobre crianças e adolescentes](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-divulga-enunciado-sobre-o-tratamento-de-dados-pessoais-de-criancas-e-adolescentes)
- [ANPD — comunicação de incidentes](https://www.gov.br/anpd/pt-br/assuntos/incidente-de-seguranca)
- [Lei nº 15.211/2025 — Estatuto Digital da Criança e do Adolescente](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm)

## Evidências para decidir sobre a voz conectada

O piloto estático restringe conexões à própria origem e aos endereços específicos da API de voz e do ARASAAC. Francisca permanece opcional, com voz local inicial. A confirmação na tela é uma escolha técnica e não comprova autorização legal. A opção local deve continuar disponível sem adesão ao serviço externo.

| Verificação | Evidência ou pendência |
|---|---|
| Dados enviados pelo navegador | POST para `https://servi-o-edge-tts.onrender.com/api/tts` com texto, voz, velocidade e tom. A conexão expõe metadados como IP e origem. Sem cookies, referência da página ou redirecionamento permitido pelo cliente. |
| Retenção no aplicativo | Até 16 frases e áudios em memória por aba. Limpeza ao trocar para voz local, bloquear administração ou sair da página. O cache offline só grava a lista estática da instalação. |
| Testes reproduzíveis | Executar `tests/browser/voice-privacy.cjs` no piloto ou na versão completa com interceptação e `tests/browser/pilot-privacy.cjs` no pacote estático. Testar apenas conteúdo inventado. |
| Antes de permitir textos reais | Rafael deve documentar quem opera a API e os serviços seguintes, regiões de processamento, contratos, acesso a logs e conteúdo, retenção, exclusão, eventual uso para treino e mecanismo de transferência internacional quando aplicável. Validar com assessoria a base legal por finalidade, melhor interesse, dados sensíveis e aplicação do ECA Digital. |
| Retirada da escolha | Interromper novos envios e orientar como solicitar exclusão de conteúdo já enviado. Validar o procedimento com o operador antes da liberação. |

As verificações do navegador não comprovam o comportamento interno do fornecedor. Registrar decisões e comprovantes em ambiente restrito, sem inserir frases reais no repositório.

## Troca de aparelho sem conta

A distribuição estática omite as telas e os scripts de Google, convites e sincronização. A versão completa conserva as integrações para avaliação separada. Esta alteração não apaga dados anteriores de provedores. Antes de reativar a conta, avaliar os fluxos de login e sincronização separadamente, inclusive escopos, destinatários, retenção, transferência internacional, exclusão e revogação.

O arquivo protegido usa AES-GCM com senha. O modelo é reconstruído com sete cartões originais e oito pares permitidos. As faixas 1–4, 5–9, 10–19 e 20 ou mais são representadas pelo limite inferior. Não há texto livre, sequência de eventos de comunicação ou horários. Cada exercício pode levar até 50 respostas booleanas em ordem. Os padrões ainda podem revelar preferências e desempenho. Não presumir anonimização.

A importação preenche somente os itens compatíveis sem progresso local. Arquivos antigos de aprendizado sem essa filtragem exigem nova exportação na origem. Backups completos e cópias gerais anteriores à restauração continuam privados e podem conter frases e contatos. Usar dispositivos protegidos, conferir a sincronização da pasta de downloads, preferir cabo e guardar a senha separadamente. Excluir cópias de transporte após conferir a restauração. A limpeza do aplicativo não alcança arquivos externos.

Teste com dados fictícios em dois perfis independentes do Chromium em tests/browser/learning-transfer.cjs. Pendente a validação de transferência em aparelhos físicos e com leitor de tela.

### Destino escolhido pela família

A opção de armazenamento externo usa o menu de compartilhamento do aparelho e mantém o download local como alternativa. O piloto não solicita permissões do Drive nem credenciais Google. A família escolhe o destino após a criptografia. A cópia privada completa exige confirmação específica. O serviço selecionado pode reter o arquivo e metadados. Apagar os dados da Jornada não apaga essas cópias.

Antes da liberação, testar com arquivo fictício em aparelho físico e TalkBack. Conferir conta, pasta privada, término do envio, download e restauração. Testar também a ausência do Drive e o cancelamento. A resposta da Web Share API não comprova que o arquivo foi salvo.

## Revisão de retenção e voz

| Registro | Limite e decisão para o piloto |
|---|---|
| Testes manuais dos modelos | Até 200 indicadores sem frases ou horários. A tela pode mostrar o último teste até o bloqueio. Registros anteriores no aparelho são resumidos ao salvar outro teste. A cópia completa e a restauração resumem esse campo. Arquivos antigos e outras memórias são independentes. |
| Comunicação e emoções | Até 50 mensagens e 30 emoções. Limite por quantidade, sem expiração por idade. Avaliar com famílias o período necessário antes de adotar descarte automático. |
| Padrões e uso | Janela de 90 dias para a memória de padrões. As contagens acumuladas não têm expiração automática. Revisar a necessidade por finalidade antes do uso real. |
| Cópias externas | A exclusão no app não alcança relatórios, arquivos de teste antigos, downloads e Drive. Conferir destino, permissões, lixeira e descarte. |

### Evidência da API de voz

O deploy Render dep-dbidqo67bikc73al7m3g corresponde ao [código da API](https://github.com/rafaelrmayer/Servi-o-Edge-TTS/blob/1e0efa05ae0d468d8ab31e7d77605565de598295/edge-tts-service/main.py). A rota recebe o texto por POST e chama edge_tts.Communicate. Monta o áudio em memória e responde com Cache-Control no-store. Não foi encontrada gravação explícita do texto em arquivo ou banco nessa rota. Não foram enviados textos de teste ao serviço.

O projeto usa uma interface não oficial. A API intermediária está configurada no Render na região Oregon (EUA). A análise do código não estabelece retenção, registros de infraestrutura, termos de uso ou garantias do provedor. Por decisão do responsável pelo projeto, a voz externa e a busca ARASAAC voltam ao piloto para testes exclusivamente com dados fictícios. Antes de permitir dados reais, documentar fornecedores, países e mecanismo de transferência aplicável, finalidade, condições de uso infantil, retenção de texto e metadados e resposta a pedidos de exclusão. A revisão técnica não substitui a avaliação jurídica.
