# Etapa 4 — Prática adaptativa no Jardim da Bia

Em **Jardim da Bia → Praticar com cartões**, escolha um dos sete exercícios. Cada exercício tem uma pergunta e três alternativas em ordem aleatória. A sugestão de revisão é opcional e nunca inicia a atividade sozinha.

## O que é registrado

Cada exercício guarda até 50 respostas booleanas no navegador. A chave da água continua a mesma. Escolher uma alternativa encerra a rodada. Dicas, cancelamento, troca de página, pausa do aprendizado, modo com ajuda e a opção de praticar sem salvar não acrescentam tentativas. A prática não altera frases, sequência de símbolos ou ordem da prancha.

O responsável pode desbloquear a administração em Apoio e abrir o acompanhamento para ver quantas respostas coincidiram com o gabarito nas últimas cinco tentativas e nas cinco anteriores quando disponíveis. Para excluir os sete históricos, use **Assistente Inteligente → Tentativas da prática de cartões**. Assim como o histórico anterior de água, os dados da prática ficam separados do backup de comunicação.

## Critérios experimentais

O modelo bayesiano BKT é calculado separadamente por exercício, com os parâmetros originais. Após pelo menos três respostas registradas, um valor inferior a 0,65 torna o exercício elegível para revisão. Entre vários elegíveis, o menor valor tem prioridade. O modelo serve apenas para oferecer uma nova prática. Os pesos ainda não foram validados individualmente. Uma resposta a uma pergunta fixa não permite avaliar capacidade cognitiva, comunicação espontânea ou domínio geral de uma habilidade.

## Testes

Execute `node --test tests/*.cjs`, gere o piloto com `python3 scripts/build-render-pilot.py` e sirva a pasta dist-render-pilot na porta 8151. Execute `node tests/browser/practice.cjs` com Playwright e Chromium. O teste usa dados fictícios e verifica as sete atividades offline, a separação do aprendizado, os controles de registro e a exclusão.
