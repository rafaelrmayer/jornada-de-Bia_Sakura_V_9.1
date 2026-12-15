# Aprendizado local — Etapa 1

## O que entra no histórico

Na montagem com símbolos, o botão Falar confirma a sequência. Adicionar, desfazer, preencher uma sugestão sem falar e ouvir a leitura automática durante a composição não confirmam a sequência. A contagem exibida inclui registros anteriores à mudança, que podem conter exploração. Uma escolha não comprova intenção nem autonomia.

A avaliação se refere à frase mostrada junto aos botões, no ambiente, período, intenção e sequência atuais. O voto mais recente altera a ordem das candidatas. O efeito inicial é de +50% ou −90% no peso e cai à metade a cada sete dias. Uma frase pode continuar em primeiro se não houver outra opção ou se tiver peso suficiente. O percentual de avaliações positivas resume votos, sem medir acurácia.

## Limites e retenção

- A frequência de frases entra em escala logarítmica. O bônus de uso recente cai à metade em 14 dias. Registros sem data mantêm o peso básico.
- A próxima gravação limita cada memória de frases preditivas e contextuais a 500 entradas e as preferências a 200. Ao exceder o limite, saem as entradas com data mais antiga, começando pelas sem data. A ordem original desempata datas iguais. Essa redução não altera cartões ou mensagens salvas. Para preservar registros antigos, faça backup antes de usar esta versão.
- A rede local treina com até 400 exemplos e 32 frases escolhidas por relevância. A floresta e a rede são experimentais. Um worker calcula as comparações fora da interface, inclusive no modo offline após o carregamento completo. Sem suporte a workers a prancha continua disponível.
- São parâmetros iniciais para teste, sem validação individual ou clínica. As demais estatísticas acumuladas de frequência não têm expiração automática.

## Exclusão

Em Apoio, desbloqueie a administração e escolha a memória a apagar. O reinício geral inclui a prática de cartões, os testes manuais, as avaliações e os padrões de horários. A exclusão de horários mantém os itens da rotina. As contagens de símbolos e frases compartilham um contador geral de interações, reiniciado ao limpar qualquer um desses dois grupos.

Feche outras abas do app antes da exclusão para evitar que uma sessão antiga volte a gravar dados. A página recarrega após a confirmação. Cópias de backup, outros aparelhos, mensagens salvas e registros manuais de acompanhamento permanecem separados.

## Verificação local

Execute `node --test tests/*.cjs`, depois `python3 scripts/build-render-pilot.py` e `python3 -m http.server 8151 -b 127.0.0.1 -d dist-render-pilot`. Com Playwright instalado, execute `node tests/browser/learning.cjs` em outro terminal. BIA_CHROMIUM_PATH permite usar o Chromium do sistema.
