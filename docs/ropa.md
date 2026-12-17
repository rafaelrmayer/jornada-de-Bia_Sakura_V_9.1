# Jornada de Bia — Registro Simplificado de Operações de Tratamento (ROPA)

**Aplicativo:** Jornada de Bia — Comunicação Aumentativa e Alternativa (CAA)  
**Versão do registro:** 0.1 — 17 de dezembro de 2026  
**Estado:** minuta para validação do controlador e da assessoria jurídica.  
**Escopo:** versão de homologação e candidato de loja sem conta. O candidato não está autorizado para publicação ou uso com dados reais antes das validações pendentes. A versão com conta desativada não apaga automaticamente dados históricos.

Este registro complementa o [inventário de privacidade](privacidade-piloto.md), a [matriz de bases legais e fornecedores](bases-legais.md) e a [minuta de RIPD](ripd-piloto.md). Não é certificação de conformidade. A documentação pública descreve categorias, fluxos e decisões; protocolos de atendimento, credenciais, contratos, evidências internas e dados dos titulares devem ser mantidos fora do GitHub, com acesso restrito.

## 1. Identificação do controlador e enquadramento

- **Controlador das operações que decide:** Rafael Ricardo Mayer (pessoa física, desenvolvedor independente).
- **Canal de atendimento e direitos:** rafael10mayer@gmail.com.
- **Enquadramento a confirmar:** agente de tratamento de pequeno porte, nos termos do art. 2º, I, da Resolução CD/ANPD nº 2/2022. Pessoas naturais podem enquadrar-se, observadas as condições e exclusões do art. 3º.
- **Encarregado (DPO):** a eventual dispensa de indicação formal (art. 11) depende da avaliação documentada de elegibilidade, incluindo os critérios gerais e específicos de alto risco do art. 4º. O armazenamento predominantemente local reduz risco e centralização, mas não basta para excluir impactos significativos sobre direitos fundamentais de crianças. O canal de atendimento permanece necessário.
- **Proteção infantil:** melhor interesse da criança (art. 14 da LGPD), minimização e privacidade por padrão. Avaliar a incidência concreta do ECA Digital e da orientação da ANPD sobre aferição etária baseada em risco, sem exigir documentos ou biometria infantil desnecessariamente.
- **Aviso sobre bases legais:** as bases abaixo são propostas de avaliação por finalidade e agente. A assistência à comunicação não constitui, por si só, hipótese legal autônoma. O melhor interesse é requisito adicional; para dados sensíveis, examinar as hipóteses específicas do art. 11. O uso do PIN ou de um botão não comprova consentimento jurídico válido.

## 2. Mapeamento das operações

| Operação | Dados e titulares | Finalidade | Hipótese legal em avaliação | Destinatários e transferências | Armazenamento, prazo e exclusão |
|---|---|---|---|---|---|
| 1. Comunicação, rotina, atividades, emoções e aprendizado local | Cartões, frases, escolhas, horários, símbolos, históricos e preferências. Crianças, adolescentes e demais usuários. Textos ou inferências podem revelar saúde. | Comunicação alternativa, organização, personalização local e prática. | Art. 7º, V, quando cabível para dados comuns; art. 11 para dados sensíveis e art. 14 para menores. Distinguir uso doméstico de operações decididas pelo projeto. | Processamento local, sem envio de histórico à API de IA. Recursos de voz ou compartilhamento têm fluxos próprios abaixo. | Até 50 mensagens e 30 registros de emoções. Memória de padrões: até 240 confirmações dos últimos 90 dias; outros históricos têm limites próprios e contagens sem expiração automática. Exclusão granular e total conforme recurso. |
| 2. Contatos de apoio | Nome de referência ou apelido, número, identificador local e contato principal. Adultos e outros contatos cadastrados. | Possibilitar comunicação e solicitação de ajuda. | Art. 7º, V, se preenchidos os requisitos; avaliar identificação do titular e fundamento aplicável aos contatos de terceiros. | Cadastro local; WhatsApp ou telefonia apenas quando acionados. | No navegador/dispositivo, até alteração ou exclusão; edição protegida por administração. O PIN não cifra dados armazenados. |
| 3. Voz neural online opcional | Texto escolhido ou lido automaticamente, voz, velocidade, tom e metadados técnicos. Usuários e pessoas eventualmente referidas no conteúdo. | Converter texto em áudio. | Avaliar consentimento específico e destacado (arts. 7º, I, 11, I e 14, quando cabíveis), e separadamente o mecanismo de transferência internacional (arts. 33–36, incluindo a hipótese do art. 33, VIII). | HTTPS para API intermediária no Render (Oregon, EUA), que usa a biblioteca não oficial edge-tts para solicitar áudio ao serviço Microsoft Edge TTS. Provedores podem receber metadados; processamento posterior e papéis contratuais a verificar. Não é Azure Speech. | Até 16 pares de frase e áudio em memória da aba. Troca para voz local, bloqueio ou fechamento limpa essa memória e interrompe novos envios. Código da API não grava explicitamente texto/áudio em arquivo ou banco; logs, retenção de provedores e exclusão externa não comprovados. **Somente frases fictícias até validação.** |
| 4. Busca opcional ARASAAC | Termo pesquisado e IP/metadados de conexão. Responsáveis ou pessoas que operam a área administrativa. O texto digitado pode conter dados pessoais. | Pesquisar pictogramas e criar cartões. | Avaliar art. 7º, I ou V conforme a finalidade, art. 11 se houver dados sensíveis e art. 14 quando aplicável; ação ativa não equivale automaticamente a consentimento. | ARASAAC, Governo de Aragão (Espanha): busca e carregamento de imagens. Avaliar termos, registros e eventual transferência internacional. A decisão de adequação da UE não elimina os demais deveres da LGPD. | Imagem escolhida fica local após salvar. Retenção dos pedidos pelo serviço não verificada. Usar termos genéricos, sem nomes ou informações pessoais. |
| 5. Backup, restauração, relatórios e exportação | Símbolos, contatos, mensagens, preferências, aprendizado e registros conforme modalidade; relatórios podem conter observações livres. Crianças e responsáveis. | Cópia de segurança, portabilidade prática e transferência entre aparelhos. | Art. 7º, V, se aplicável; art. 11 para dados sensíveis e art. 14 para menores. | Arquivos entregues ao destino escolhido (armazenamento, sistema de compartilhamento ou Drive), que pode receber metadados próprios. Avaliar transferências conforme destino. | Backups atuais de configuração, completo privado e aprendizado protegido: AES-GCM-256 e PBKDF2-SHA-256; senha mínima de 8 caracteres. Sem ficha médica antiga nos novos backups. Relatórios impressos, PDFs e textos compartilhados podem não ter criptografia própria. Cópias externas permanecem até descarte pelo responsável/destinatário. Sem retenção própria de cópias de backup pelo app. |
| 6. WhatsApp, ligações e SOS | Telefone do destinatário e mensagem preparada; operadores recebem metadados. Crianças, usuários e contatos. | Comunicação cotidiana e pedido de ajuda. | Avaliar art. 7º e, conforme conteúdo, art. 11 e art. 14; proteção da vida quando efetivamente aplicável. | Ao abrir WhatsApp, telefone e texto podem chegar ao serviço antes da confirmação de envio. Ligações seguem o discador/operadora. Os destinatários podem receber e conservar mensagens. | Contatos ficam localmente. Mensagens enviadas e registros de terceiros têm retenção própria. SOS não inclui nome cadastral da criança. |
| 7. Hospedagem, entrega do app e segurança | IP, horário, informações técnicas de navegador/conexão; visitantes e usuários, inclusive testes. | Entregar arquivos da PWA, manter segurança e disponibilidade. | Avaliar art. 7º, IX, com necessidade e balanceamento; obrigação legal quando efetivamente aplicável. | Render e subprocessadores, a confirmar contratualmente; localização, registros e eventual transferência a verificar. | Cache de arquivos estáticos no navegador; registros técnicos da hospedagem e duração a conferir. Não presumir ausência de logs. |
| 8. Suporte, direitos e incidentes | E-mail, conteúdo, protocolo e resposta; responsáveis e outros titulares. Conteúdo sensível pode aparecer voluntariamente. | Atender solicitações, suporte e obrigações de privacidade e segurança. | Art. 7º, II, para deveres legais concretos; art. 7º, IX, para suporte comum, quando cabível; art. 11 se dados sensíveis forem indispensáveis. | Gmail/Google, destinatários estritamente necessários e ANPD quando exigível. Conferir contratação, retenção e eventual transferência. | Guarda necessária ao atendimento e às obrigações aplicáveis; excluir anexos desnecessários e justificar conservação posterior. Incidentes: registro separado conforme Resolução nº 15/2024. |
| 9. Registros legados | Campos de perfil/ficha antigos no dispositivo e eventual informação historicamente sincronizada na Data API/Neon. | Revisar, restringir acesso, atender titulares e descartar de forma autorizada. | Fundamento a confirmar conforme origem, finalidade, natureza sensível e deveres legais. | A conta Google, sincronização e laboratório externo não estão disponíveis no pacote atual. Serviços históricos precisam de verificação individual. | Registros antigos podem persistir no aparelho até exclusão confirmada. A retirada de login não prova eliminação em nuvem; inventariar dados, retenção e backups sem apagamento indiscriminado. |

## 3. Medidas de segurança e governança

- Não exigir login, nome, foto ou ficha cadastral da criança no pacote sem conta; manter aprendizado local e desativar sincronização e laboratório externo. Isso reduz, mas não elimina, risco de incidentes.
- PIN e biometria local WebAuthn protegem a entrada na administração; sem acesso do app à imagem facial ou impressão digital. Armazenamento local do navegador não é cifrado pelo PIN. Recomendar bloqueio de tela e perfil separado.
- TLS/HTTPS para conexões do pacote e backups criptografados, com advertências sobre relatórios e cópias externas. Validar condições efetivas de infraestrutura, inclusive da API intermediária.
- Voz local como padrão; Francisca requer desbloqueio e confirmação temporária. Busca ARASAAC acionada na edição de símbolos. Não confundir essas escolhas técnicas com comprovação de representação, consentimento ou mecanismo de transferência.
- Manter comunicação essencial e SOS disponíveis, com supervisão proporcional e sem bloqueio indiscriminado. Permitir pausa/exclusão de aprendizado sem impedir a comunicação.
- Manter política pública e canal funcional de direitos, revisar antigas abas e backups antes de exclusões, preservar somente evidências necessárias em ambiente restrito.
- Restringir credenciais de hospedagem, publicação, conta de e-mail e repositório; ativar autenticação multifator e testar restauração e procedimento de atualização. Confirmar medidas e evidências antes da liberação.

## 4. Plano simplificado de resposta a incidentes

A falta de banco central não limita incidentes ao e-mail e à hospedagem: considerar comprometimento do código distribuído, dependências, fornecedores, acessos ou backups sob controle do projeto e falhas que exponham dados locais ou prejudiquem a comunicação.

1. **Conter e preservar:** bloquear ou revogar acessos comprometidos, suspender o fluxo externo afetado quando necessário, corrigir e preservar evidências mínimas de forma restrita. Garantir alternativa de comunicação.
2. **Avaliar:** registrar data de conhecimento, categorias, volume, titulares afetados, riscos e medidas. Priorizar crianças e dados sensíveis, e avaliar se houve risco ou dano relevante.
3. **Comunicar:** quando exigível, comunicar à ANPD e aos titulares afetados. Adotar internamente a regra geral de três dias úteis a partir do conhecimento de que dados pessoais foram afetados, conforme arts. 6º e 9º da Resolução nº 15/2024; não depender de eventual prazo diferenciado sem confirmar enquadramento.
4. **Registrar e revisar:** manter registro restrito inclusive da decisão fundamentada de não comunicar, por pelo menos cinco anos, ressalvada obrigação adicional. Documentar ações corretivas, responsáveis, evidências e prevenção de recorrência.

## 5. Aprovação e atualização

- [ ] Confirmar papéis e bases legais definitivas de cada finalidade (incluindo dados sensíveis e melhor interesse).
- [ ] Documentar eventual dispensa de encarregado e avaliação de risco de aferição etária.
- [ ] Verificar fornecedores, transferências, retenção, logs, canais de direitos e situação de dados legados. Decidir manutenção ou migração da voz externa.
- [ ] Validar a autorização específica de recursos online e, se a base escolhida for consentimento, sua prova mínima e revogação.
- [ ] Testar procedimentos de atendimento e incidente com dados fictícios, e homologar o pacote final em dispositivos.
- [ ] Registrar aprovação e evidências em ambiente restrito antes de publicar.

**Responsável pela revisão:** Rafael Ricardo Mayer. **Data de aprovação:** pendente. Revisar em alterações de finalidade, dados, arquitetura, fornecedor, público, licenciamento ou incidente e periodicamente.

## Referências

- [LGPD — Lei nº 13.709/2018, arts. 7º, 11, 14, 18, 33–37 e 46–48](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)
- [ANPD — Resolução nº 2/2022, arts. 2º–4º, 9º e 11](https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-2-de-27-de-janeiro-de-2022)
- [Enunciado CD/ANPD nº 1/2023 — crianças e adolescentes](https://bibliotecadigital.mj.gov.br/bitstream/1/10215/2/Enunciado_ANPD_2023_1.html)
- [ANPD — transferências internacionais e decisão de adequação da UE](https://www.gov.br/anpd/pt-br/assuntos/assuntos-internacionais/transferencia-internacional-de-dados)
- [ANPD — comunicação de incidentes](https://www.gov.br/anpd/pt-br/anpd/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis)
- [ANPD — ECA Digital e guia de aferição de idade](https://www.gov.br/anpd/pt-br/assuntos/eca-digital)
- [Política de Privacidade](../privacy.html) e [Termos de Uso](../terms.html)
