# Estabilização e privacidade do aprendizado

## Atualizar com segurança

Antes de apagar registros, conclua a atualização com internet, feche abas antigas e reabra o aplicativo. Uma aba que ainda executa o código da Etapa 4 não recebe as proteções novas até ser recarregada. Nenhuma etapa da atualização exige limpar os dados do navegador.

## Exclusão entre abas

O aplicativo atualiza as cópias em memória ao receber alterações de armazenamento e ao voltar de uma página em cache. Antes de acrescentar uma escolha, relê as informações persistidas dos preditores, hábitos e avaliações. A frase em composição continua disponível. A exclusão seletiva preserva outros grupos de aprendizado, que ainda podem sugerir textos semelhantes.

A atualização vale para abas da mesma origem e do mesmo perfil do navegador. Perfis, aparelhos, cópias anteriores e serviços externos são independentes. O armazenamento local não oferece uma transação entre todas as chaves de abas simultâneas. Evite confirmar mensagens durante a exclusão.

## Sessão administrativa

Bloquear a administração, expirar a sessão ou sair do documento encerra a avaliação manual e interrompe o processamento pendente. Uma resposta atrasada não pode reabrir o teste. Alternar entre Assistente e Minha Comunicação dentro da mesma página continua permitido. O bloqueio não apaga testes já concluídos.

## Regressão

Execute `node --test tests/*.cjs` e `python3 scripts/build-render-pilot.py`. Com o piloto servido em 127.0.0.1 na porta 8151, execute `node tests/browser/learning-privacy.cjs` em outro terminal com Playwright instalado. BIA_CHROMIUM_PATH permite indicar o executável local.

O cenário usa duas abas isoladas com dados fictícios, passa para o modo offline e testa exclusão seletiva, exclusão total, preservação da composição, falta de aviso de armazenamento, bloqueio manual, expiração, saída e resultado tardio do worker.

## Conferência em aparelho físico

Com dados fictícios, testar no Chrome para Android e no Safari para iOS, inclusive pelo atalho instalado. Deixar uma aba em segundo plano, apagar na outra, voltar e confirmar uma mensagem diferente. Conferir o histórico após reiniciar. Verificar também o bloqueio com o teste em preparação, a expiração após dez minutos e a fala offline com uma voz instalada.
