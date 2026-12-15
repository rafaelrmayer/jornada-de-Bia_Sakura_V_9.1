# Memória de frases — Etapa 2

Acesse **Assistente Inteligente → Memória de frases**. Desbloqueie a administração em Apoio para revisar padrões, apagar os de uma sequência, pausar o aprendizado ou iniciar uma prática com ajuda.

## Como as sugestões mudam

- **Imediata** — os símbolos na composição filtram as continuações pelo início exato da sequência. Desfazer atualiza o filtro. Apenas montar ou ouvir a leitura automática não alimenta a memória.
- **Curto prazo** — cada confirmação dos últimos sete dias dá um bônus que cai pela metade em dois dias. O bônus total tem teto de cinco pontos.
- **Longo prazo** — confirmações em pelo menos três dias locais distintos dão até seis pontos. Repetir no mesmo dia não cria um novo dia de uso.
- **Contexto** — uma coincidência de período e ambiente escolhido dá até quatro pontos. Em modo automático conta apenas o período. A última atividade aberta vale por 15 minutos e só acrescenta quatro pontos quando associada à sequência em pelo menos dois dias distintos. Não há uso de GPS.

A ordenação combina esses bônus com a frequência, o contexto e os votos da Etapa 1. O painel de contexto explica os fatores da sugestão. Os pontos não medem probabilidade, intenção ou autonomia. A prancha mantém o vocabulário disponível.

## Dados e controles

O novo histórico local registra identificadores de sequências confirmadas de dois ou mais símbolos, horário, período, ambiente e eventual atividade. Começa vazio e não reconstrói o passado. Identificadores podem revelar o conteúdo da comunicação. Trate o backup completo, que inclui esse histórico, como dado sensível.

O limite inicial é de 240 confirmações com menos de 90 dias. A leitura ignora entradas expiradas e a inicialização ou próxima gravação as remove. O limite vale para o histórico novo. As frequências e outras memórias anteriores continuam separadas. Apagar um padrão remove o bônus dessa sequência. A frase ainda pode aparecer por outros critérios. A limpeza geral também abrange os novos registros.

A pausa persiste neste navegador. A prática com ajuda dura até desmarcar ou recarregar a página. Ambas suspendem o aprendizado de frases, sequências e votos, mantendo a fala e as sugestões existentes. Rotinas, hábitos e registros manuais têm controles próprios. Nenhum uso é classificado automaticamente como espontâneo.

## Verificação

Execute `node --test tests/*.cjs`. Gere o piloto com `python3 scripts/build-render-pilot.py` e sirva a pasta dist-render-pilot na porta 8151. Com Playwright instalado, execute `node tests/browser/phrase-memory.cjs`. A variável BIA_CHROMIUM_PATH permite indicar o Chromium local.

Os períodos, limites e pesos são hipóteses de projeto. Verifique em aparelho físico se as sugestões ajudam e se a leitura das explicações fica confortável antes de promover a versão.
