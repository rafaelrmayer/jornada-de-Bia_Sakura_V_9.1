# Etapa 3 — Comparação local em observação

## O que muda

O Assistente mostra quando a sugestão aprendida, a floresta aleatória e a rede neural coincidem. Frases genéricas de horário e texto gerado sem histórico não contam como evidência. Se os resultados divergem ou algum está ausente, a camada experimental não propõe uma frase conjunta. Mesmo com acordo, ela não muda a ordem, não seleciona cartões e não fala.

## Como testar

1. Desbloqueie a administração em Apoio e abra Assistente Inteligente.
2. Na comparação dos três modelos, selecione ambiente e período. Use apenas uma sessão de teste voluntária, com aprendizado ativo e sem o modo com ajuda.
3. Inicie e aguarde a confirmação. As previsões ficam congeladas e ocultas. Em Minha Comunicação, fale uma frase personalizada. Esse evento não entra no treino.
4. Volte ao Assistente para revisar o resultado e os totais. Para desistir antes da escolha, cancele o teste.

## Como interpretar

A comparação controlada cobre apenas frases personalizadas sem sequência. A referência de frequência considera o conjunto inteiro dessas frases. O componente contextual usa a pontuação de frequência e recência da etapa anterior, restrita ao ambiente e período escolhidos. Sem ocorrência ou com empate na liderança, ele se abstém. A floresta e a rede precisam de oito registros distintos e duas frases. Repetir a mesma frase no mesmo contexto aumenta sua contagem, sem criar novos registros distintos.

Os quatro índices de acerto usam o mesmo conjunto de testes completos. Acordos têm um denominador próprio. Uma previsão ausente não é registrada como erro. Resultados anteriores à Etapa 3 permanecem separados. Coincidir com a frase escolhida não prova intenção nem benefício clínico. Esta avaliação não mede a qualidade da composição por símbolos.

Até 200 testes manuais, incluindo os antigos, ficam no navegador. A exportação e o backup completo podem conter frases e contextos sensíveis. A exclusão dos testes preserva as memórias de aprendizado. Nenhum resultado ativa automaticamente uma mudança na comunicação.

## Verificação

Execute `node --test tests/*.cjs` e `python3 scripts/build-render-pilot.py`. Sirva dist-render-pilot em 127.0.0.1 na porta 8151. Execute `node tests/browser/model-comparison.cjs` com Playwright. O teste sintético em Chromium verifica ocultação, escolha divergente, fala, ausência de treino e bloqueio em modo offline.
