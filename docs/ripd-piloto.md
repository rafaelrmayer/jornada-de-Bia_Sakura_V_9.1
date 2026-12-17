# Relatório de Impacto à Proteção de Dados Pessoais — Jornada de Bia

**Minuta para decisão do controlador.** Escopo técnico da redução de dados proposta após o PR #78, atualizada após o PR #93. Controlador das operações que decide no piloto — Rafael Ricardo Mayer, em nome próprio. Canal de atendimento — rafael10mayer@gmail.com. Aprovação e data de revisão em aberto.

**Recomendação** — prosseguir com testes funcionais usando conteúdo inventado. Adiar convites para uso de dados reais de crianças até avaliar os riscos abaixo. É possível tratar dados reais de visitantes e de atendimento mesmo durante testes fictícios.

O [registro de operações e procedimentos](privacidade-piloto.md) e a [matriz por finalidade](bases-legais.md) integram esta minuta. A versão conectada, uma implantação escolar e um atendimento clínico exigem avaliações próprias antes do uso. Este documento não comprova aprovação regulatória.

## 1. Benefício, necessidade e titulares

A comunicação alternativa permite expressar escolhas, recusar uma atividade e pedir ajuda. Crianças com dificuldades de comunicação podem ter menos meios de perceber ou denunciar uso indevido. A perda de acesso à fala também pode comprometer a segurança. Avaliar confidencialidade, autonomia e disponibilidade em conjunto.

| Necessidade | Alternativa com menos dados | Critério de avaliação |
|---|---|---|
| Comunicar | Usar cartões sem conta, foto, histórico salvo ou ficha médica | Montar e mostrar uma frase sem fornecer identidade. Conferir a voz instalada antes do uso offline. |
| Pedir ajuda | Texto genérico e exibição do pedido no aparelho | Acesso imediato ao SOS, sem autorização adicional. Nenhum nome na mensagem automática. |
| Escolher sugestões | Recusar sugestões, pausar aprendizado e apagar padrões | Conferir separadamente mensagens salvas, hábitos e memória de frases. Não interpretar escolha como diagnóstico. |
| Remover fichas antigas | Cadastro suspenso até avaliação jurídica | Testar exclusão confirmada e ausência nos relatórios e backups. |
| Avaliar o aplicativo | Usar avatares, nomes fictícios e tarefas simuladas por adultos | Não registrar imagem, fala, condição clínica ou telas identificáveis de crianças em testes técnicos. |

Outros titulares incluem familiares, responsáveis, pessoas cadastradas como contato, visitantes e remetentes de pedidos. Quem define a finalidade de cada implantação deve registrar os respectivos papéis. O autor do software não se torna automaticamente controlador de tudo que um usuário digita no próprio aparelho.

## 2. Fluxos e metodologia

- Dados antigos do perfil, ficha e contatos podem permanecer no navegador até a limpeza confirmada pelo administrador. Conferir a remoção em cada aparelho e revisar nomes nas referências dos contatos. Cópias externas anteriores ainda podem conter os campos retirados.
- O navegador requisita arquivos ao Render, mantém uma cópia offline no Cache Storage e guarda dados do app no perfil local. O PIN controla a interface. A ficha não recebe criptografia própria no armazenamento local. O acesso à máquina é um risco independente da sessão do aplicativo.
- A criança e o adulto selecionam cartões ou preenchem campos. Frequências e sequências podem revelar necessidades, horários ou saúde. A interface gera sugestões locais. A ausência de conta não torna o conteúdo anônimo.
- O backup geral exclui fichas antigas e usa AES-GCM e derivação de chave por PBKDF2. O controle dos arquivos passa para quem os baixa. Um relatório ou uma frase livre pode revelar saúde mesmo sem exportar a ficha.
- O piloto volta a oferecer a voz Francisca para testes apenas com conteúdo inventado. O navegador usa por padrão vozes marcadas como locais. A ativação de Francisca exige desbloqueio e confirmação nesta aba. A escolha permite leituras automáticas enquanto ativa. Bloquear a administração, sair da página ou voltar à voz local interrompe novos envios, cancela a reprodução online e limpa o cache de voz da aba. Não há garantia de exclusão no fornecedor. Uma confirmação técnica não define a base legal.
- O contato rápido pode levar texto e telefone ao WhatsApp na abertura. Relatórios exigem atenção ao destinatário. O projeto recebe pedidos pelo correio eletrônico. A retenção desses terceiros não é comandada pela limpeza do navegador.

A avaliação combinou revisão dos arquivos, observação de requisições em cenários locais, testes com dados fictícios e análise de falhas. As amostras não medem a população real. Quantidade de titulares, periodicidade real, localização dos registros dos fornecedores e usos assistenciais ainda precisam ser levantados. Não foram auditados os servidores de terceiros.

## 3. Matriz de riscos

Estimativas qualitativas para um cenário futuro com dados reais. Probabilidade e impacto recebem notas de 1 a 3. Probabilidade 1 exige condições incomuns, 2 é plausível e 3 corresponde a exposição rotineira no cenário. Impacto 1 é reversível e limitado, 2 exige intervenção e 3 pode revelar saúde, causar discriminação ou impedir comunicação. O produto de 1 a 2 é baixo, de 3 a 4 moderado e de 6 a 9 alto. As notas são hipóteses de planejamento, sem valor estatístico. O residual considera controles implementados e exclui medidas futuras.

| Evento e dano | Inicial P×I | Controle atual | Residual P×I | Evidência necessária para decidir |
|---|---|---|---|---|
| Outra pessoa vê saúde ou mensagens no mesmo perfil | 3×3 | PIN e expiração para áreas restritas, aviso sobre aparelho compartilhado | 2×3 | Validar isolamento por perfil, perda do aparelho e viabilidade de criptografia com recuperação segura. Não colocar o SOS atrás de uma senha. |
| Texto sensível chega ao serviço de voz | 3×3 | Voz local inicial, escolha temporária do responsável e aviso de dados fictícios no piloto | 2×3 em cenário com dados reais | Verificar classificação de voz pelo sistema, fornecedores, registros e descarte. Testar aparelhos sem voz local. |
| Termo de busca do ARASAAC revela dado pessoal | 3×3 | Busca explícita em edição administrativa; aviso de termos genéricos e sem dados pessoais | 2×3 em cenário com dados reais | Verificar retenção, destinatário, dados técnicos e compreensão do aviso. Testar somente palavras genéricas. |
| Envio ou abertura de link para destinatário incorreto | 3×3 | SOS genérico, aviso sobre links e prévia de relatório | 2×3 | Simular troca de contato, testar entendimento antes de compartilhar e limitar conteúdo livre. |
| Aba antiga recupera dados excluídos ou apaga mensagens recentes | 3×3 | Sincronização, controle de gravação e testes de falha | 1×3 | Testar atualização de versão, Safari e Android reais, inclusive com abas suspensas. |
| Perda de comunicação por falta de espaço ou voz | 3×3 | Aviso de falha, retenção da frase na aba, cartões visuais e funcionamento offline | 2×3 | Conferir fala local, reserva de espaço e comunicação alternativa com profissional e família. Uma frase não salva pode se perder ao fechar a aba. |
| Arquivo ou relatório copiado para local indevido | 3×3 | Backup cifrado e separação da saúde, aviso sobre exportação | 2×3 | Testar proteção da pasta de downloads, descarte e explicação sobre cópias antigas e relatórios sem senha. |
| Inferência expõe rotina ou limita escolhas | 2×3 | Sugestões locais, pausa e controles de exclusão | 2×2 | Validar que recusar e pausar são compreensíveis, sem restringir a comunicação. |
| Suporte ou hospedagem retêm identificadores em excesso | 2×3 | Canal privado divulgado e instrução de não enviar dados sensíveis | 2×3 | Conferir acesso e retenção reais, contrato, localização, transferência e atendimento simulado. |

## 4. Plano de tratamento e decisão

Rafael coordena o registro das decisões no piloto. Para cada cenário alto, documentar medida adotada, evidência do teste, risco restante, responsável, data e justificativa. Não registrar dados de titulares no repositório.

1. **Durante os testes fictícios** — verificar o canal privado, ativar segundo fator e limitar acesso à caixa, simular pedido e incidente, conferir registros técnicos do Render e preencher as pendências da matriz. Retirar anexos desnecessários do atendimento.
2. **Antes de dados reais** — validar bases e necessidade por fluxo, revisar riscos altos, retenção e direitos com assessoria jurídica. Avaliar os deveres aplicáveis do Estatuto Digital da Criança e do Adolescente, inclusive proteção por padrão, informação acessível, supervisão proporcional e eventual aferição etária. Evitar pedir documentos por precaução sem análise de necessidade.
3. **Antes de participação de crianças** — ouvir famílias e especialistas, planejar participação acessível e voluntária com salvaguardas e alternativa de comunicação. Registrar apenas resultados agregados. Ainda não há resultados dessa consulta nesta minuta.
4. **Antes de reativar a conta ou permitir dados reais nos recursos online opcionais** — validar a cadeia de fornecedores e permissões com testes independentes, revogação, exclusão e restauração. Rever este relatório ao mudar a finalidade, público, fornecedor, IA ou após incidente.

**Registro reservado da decisão** — versão, implantação, atividades autorizadas, atividades suspensas, medidas e evidências, parecer consultado, justificativa do melhor interesse, riscos residuais aceitos, data e responsável. Manter a versão assinada e os detalhes operacionais em local de acesso restrito.
