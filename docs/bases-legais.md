# Jornada de Bia — matriz de bases legais e fornecedores

**Minuta para validação.** Complementa o [RIPD](ripd-piloto.md) e o [inventário](privacidade-piloto.md). As hipóteses abaixo são alternativas para exame conforme os fatos de cada operação. Não constituem uma escolha definitiva de fundamento. Registrar a decisão separadamente para cada finalidade e agente antes do tratamento correspondente.

## Delimitar quem decide

O uso exclusivamente particular por pessoa natural e sem fim econômico pode enquadrar-se no art. 4º, I, da LGPD. Essa análise não se estende automaticamente à oferta do site, aos registros técnicos, ao suporte, a fornecedores ou a uma instituição. A gratuidade do projeto não basta para concluir pela dispensa. Identificar quem escolhe finalidade e meios essenciais em cada contexto e documentar as instruções dadas a eventuais operadores.

## Hipóteses a avaliar

| Finalidade e titular | Fundamento em análise | Condição ou pendência |
|---|---|---|
| Entregar arquivos e proteger o site, visitantes | Art. 7º, IX, e art. 10, para dados comuns estritamente necessários, se cabível | Apurar registros reais, finalidade, expectativas, necessidade e balanceamento. Não presumir que legítimo interesse prevalece sobre direitos de crianças. Distinguir obrigação legal específica, se houver. |
| Atender direitos ou comunicar incidente | Art. 7º, II, e art. 11, II, a, quando indispensável ao cumprimento de dever legal | Identificar o dever concreto. Separar atendimento de direitos, suporte comum e defesa em processo. Não conservar integralmente anexos por rotina. |
| Suporte voluntário por e-mail | Art. 7º, I ou V, conforme existência de escolha livre ou relação contratual necessária | Separar mensagens de adultos de pedidos sobre menores. Encaminhar apenas o mínimo ao provedor e rever o prazo após encerramento. Não reutilizar para divulgação. |
| Manter referência e telefone de apoio | Art. 7º, I, para escolhas opcionais sobre dados comuns, observado o art. 14 | Examinar autorização e transparência também para o contato de terceiro. |
| Registrar saúde, relatos de dor, emoções ou inferências sensíveis | Art. 11, I, se o consentimento for válido, específico e destacado. Art. 14 para menores | Não presumir tutela da saúde. A hipótese do art. 11, II, f, tem requisitos próprios. Legítimo interesse e simples execução contratual não bastam para dado sensível. |
| Aprendizado, histórico e sugestões | Analisar separadamente dados comuns e sensíveis pelos arts. 7º, 11 e 14 | Demonstrar benefício à criança, necessidade, prazo e possibilidade de rejeição. Distinguir sugestão de decisão automatizada que afete interesses e avaliar art. 20. Não autorizar treinamento externo por analogia. |
| SOS e compartilhamento voluntário | Avaliar escolha informada do titular ou representante. Arts. 7º, VII, e 11, II, e, somente se necessários à proteção da vida ou integridade física | O nome “SOS” não justifica tratamento rotineiro por emergência. Avaliar separadamente número, texto, serviço, relatório e dados do destinatário. |
| Sincronização, pesquisa de imagens e voz por terceiros | Art. 7º, I, ou V se estritamente necessário e aplicável, e art. 11 para conteúdo sensível | Conta e sincronização desativadas. Voz e pesquisa online reativadas para testes somente com dados fictícios. Validar cada fluxo antes de uso de dados reais. Definir fundamento nacional e, em separado, eventual mecanismo de transferência internacional. |

## Se a decisão for usar consentimento

1. Identificar a atividade opcional, os dados, finalidade, prazo, destinatários e alternativa ao recusar. Separar ficha, voz, conta e demais usos. Evitar condicionamento da comunicação ao fornecimento de dados excessivos.
2. Para criança, quando esta for a base, obter consentimento específico e destacado de pelo menos um dos pais ou responsável legal. Documentar esforços razoáveis para verificar a representação sem recolher documentos excessivos. Avaliar separadamente a situação do adolescente e ouvir a criança de forma acessível.
3. Definir prova mínima da escolha, versão do aviso, finalidade, autor legitimado, data e forma de revogação simples e gratuita. Testar interrupção de novos usos e resposta sobre cópias anteriores. O aplicativo não implementa um registro jurídico de consentimento. O PIN e a escolha da voz são controles técnicos.
4. Se a hipótese não for aplicável ou a proteção não puder ser demonstrada, retirar a operação do escopo ou mantê-la desativada para os dados em questão.

## Fornecedores e evidências pendentes

| Serviço | Evidência no projeto | O que obter ou testar |
|---|---|---|
| Render | Hospedagem do piloto. API e serviço de voz são fluxos distintos | Contrato, localização, subprocessadores, registros de IP e corpo, prazo, exclusão e incidente por serviço. |
| Gmail | Caixa de privacidade informada pelo controlador | Acesso individual, segundo fator, recuperação, encaminhamentos, retenção e descarte de anexos. |
| GitHub e GitHub Pages | Código, documentação e distribuição pública distinta | Revisar logs e termos da hospedagem. Manter tickets, arquivos e evidências identificáveis fora do repositório. |
| Google e Neon | Autenticação e banco na versão conectada | Escopos, credenciais, permissões, revogação, restauração e eliminação em backups. Nunito é servida localmente. |
| WhatsApp e telefonia | Abertura voluntária de links e chamadas | Conferir texto e destinatário com dados fictícios, inclusive conteúdo em URLs e histórico do navegador. |
| Edge TTS, ARASAAC e laboratório experimental | Texto fictício para síntese (relay Render em Oregon, EUA), termo genérico para busca no ARASAAC; laboratório externo desativado no piloto | Identificar a cadeia real, retenção, treinamento secundário e países. Não enviar termos com dados reais nas verificações. |

Para cada prestador, registrar em controle privado a versão contratual, a data, papéis, instruções, prestação de contas, subcontratados, segurança, comunicação de incidente e descarte. País da empresa não determina por si só a ocorrência ou o destino de uma transferência. Se aplicável, verificar arts. 33 a 36 da LGPD e Resolução CD/ANPD nº 19/2024. Não assumir que o simples uso de HTTPS ou a aceitação dos termos do serviço resolve a questão.

## Retenção e revisão

- **No dispositivo** — aplicar os limites descritos em [Privacidade](../privacy.html). Limite de quantidade não garante expiração por data. Avaliar a necessidade de expiração por tempo para cada categoria e excluir a massa fictícia ao encerrar o teste.
- **No atendimento** — separar pedidos, evidências de resposta e anexos. Proposta para validação pelo controlador — revisar a necessidade ao encerrar o caso e mensalmente até a eliminação. Documentar a justificativa de guarda, inclusive quando houver obrigação de preservação.
- **Em serviços externos** — anotar prazo contratual, período de recuperação, tratamento após restauração e comprovação de expurgo. Permanecem desconhecidos até validação pelo controlador.
- **Em arquivos externos** — orientar remoção nas pastas de downloads, cópias sincronizadas e lixeira. Apagar dados no app não revoga automaticamente cópias externas.

**Ficha de decisão para cada linha** — versão e serviço, controlador e operador, dados e titulares, hipótese e justificativa, avaliação de necessidade e melhor interesse, evidências de informação e escolha, local de armazenamento, compartilhamento, prazo e descarte, medidas, pendências, responsável, data e próxima revisão. Usar identificadores internos e resguardar os registros.
