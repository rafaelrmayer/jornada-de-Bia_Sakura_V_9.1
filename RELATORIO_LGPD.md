# Jornada de Bia — registro técnico de adequações LGPD (homologação)

**Data:** 17/12/2026  
**Responsável pelo projeto:** Rafael Ricardo Mayer — rafael10mayer@gmail.com  
**Escopo:** versão de homologação (Render), atualizada após o PR #93. Complementa as mudanças da main sem substituir os ajustes de interface e de minimização já existentes no piloto. Este registro não é uma certificação jurídica nem autoriza uso de dados reais no piloto.

## Evidências técnicas

| Item | Evidência / decisão |
|---|---|
| Política pública | `privacy.html` detalha dados locais, terceiros, direitos, contato, limitações e licenças; termos separados em `terms.html`. Ambos integram o pacote e o cache offline. |
| Proteção parental | O PIN/biometria preexistente é reutilizado para configurações administrativas, contatos, importação, exportação, limpeza. Links informativos externos e a abertura do e-mail no app pedem desbloqueio; o usuário precisa tocar novamente. As ações essenciais de CAA, ligações, WhatsApp para contatos e SOS não passam pela nova trava. As páginas legais permanecem públicas; e-mail e referências externas aparecem em texto. O PIN protege a interface, não os dados em repouso. |
| Voz | A voz local permanece inicial. A pedido do responsável pelo projeto, Francisca volta a estar disponível no piloto para testes com dados fictícios. Ativação temporária por aba exige desbloqueio e confirmação; bloquear/sair limpa autorização em memória. API Edge TTS intermediária hospedada no Render (Oregon, EUA), não Azure Speech Brasil. A rota não grava explicitamente o texto em arquivo ou banco; logs e retenção externa não foram validados. |
| ARASAAC | Busca online reativada na edição administrativa de símbolos para testes com termos genéricos. CSP limita conexões aos endereços definidos. Política e aviso explicam termo, IP e dados técnicos do acesso. Imagens escolhidas são armazenadas no dispositivo ao salvar. |
| Conta e laboratório | O build piloto já exclui módulos de conta e login e usa CSP. O novo controle de release remove a interface de conta, compartilhamento e laboratório externo também no frontend público; módulos de conta e sugestões experimentais não inicializam fora de teste explícito em loopback. Não se presume apagamento de dados históricos de servidores. |
| Backup | Cópias por arquivo com AES-GCM-256, PBKDF2-SHA-256, senha mínima de 8 caracteres; configuração, completo privado e aprendizado protegido descritos. Transferência via menu do aparelho (Drive ou outro destino); o destino escolhido pode ter tratamento próprio. Ficha/perfil antigos não entram nos novos backups. |
| IA e dados locais | Mantidos os modelos locais, controles de aprendizado, revisão de dados antigos, exclusão de contatos, lixeira e limpeza completa. A limpeza inclui tentativas do PIN persistidas; cópias baixadas não são apagadas. |
| Avisos clínicos | Mantidos Modo Calmo, aviso do Jardim e ausência da ficha médica; o aplicativo não é ferramenta diagnóstica. |

## Validação automatizada

- `node --test tests/*.test.cjs`: 150 testes aprovados (0 falhas), incluindo a verificação da seleção inicial de voz local mesmo com Francisca disponível.
- `python3 scripts/build-render-pilot.py`: build concluído.
- `python3 tests/pilot_cache_test.py`: 1 teste aprovado, incluindo a lista restrita de conexões, o pacote sem conta, a presença de Francisca/ARASAAC e a atualização de cache.
- A suíte Playwright de interface, os fluxos reais de sistemas externos e a instalação da PWA ainda precisam de homologação em navegador/dispositivo. Não houve execução de teste com dados reais de criança.

## Antes do envio à Microsoft Store / Google Play

- [ ] Revisar este registro, a política, os termos, a matriz de bases legais e a minuta de RIPD com a assessoria jurídica. Confirmar enquadramento por finalidade, atendimento a titulares e procedimentos de incidentes.
- [ ] Confirmar qual pacote será publicado (versão de loja com recursos locais e opcionais online) e alinhar seus textos e declarações à arquitetura efetiva. O piloto ainda contém aviso de dados fictícios e não é a build final de loja.
- [ ] Antes de uso com dados reais, verificar condições dos fornecedores da voz online e da busca ARASAAC, retenção, logs, transferências e documentação pertinente. No piloto, testar apenas com conteúdo fictício. Não declarar Azure Speech Brasil nem ausência de retenção sem comprovação.
- [ ] Verificar situação e retenção de dados antigos na Data API/Neon, acesso a backups históricos e procedimento para pedidos de eliminação. Não excluir dados externos sem avaliação e autorização.
- [ ] Testar bloqueio/desbloqueio e expiração, edição de contatos e links informativos, comunicação/SOS, importação/exportação e exclusão, navegador offline, acessibilidade e atualização do service worker com dados fictícios.
- [ ] Publicar política e termos acessíveis por HTTPS, incluir URL correta na ficha da loja, confirmar classificação, requisitos de público infantil, declarações de privacidade e permissões segundo o pacote real.
- [ ] Manter registro das evidências de revisão jurídica e aprovação do controlador.


## Candidato de loja (homologação interna)

A partir desta revisão, `python3 scripts/build-render-pilot.py` continua gerando o piloto com aviso de uso de dados fictícios. Para conferir separadamente a aparência de loja, execute `python3 scripts/build-render-pilot.py --store-candidate`, que gera `dist-store-candidate/`. O candidato não exibe o aviso geral de testes, mantém os dois links legais no topo e não inclui a conta nem o painel ou script de API externa experimental. Biometria continua local, sem validação por servidor; notificações são apenas manuais. A documentação do candidato identifica Microsoft Edge TTS, Render, ARASAAC e WhatsApp.

**Não publicar esse candidato nem utilizá-lo com dados reais antes de concluir as verificações jurídicas e dos fornecedores.** A voz online continua limitada a frases fictícias até essa validação. O comando não altera nem publica o piloto.

## Registro Simplificado de Operações de Tratamento

A [minuta de ROPA](docs/ropa.md), datada de 17/12/2026, consolida o mapeamento das operações, dados, titulares, finalidades, hipóteses legais em avaliação, terceiros, retenção, medidas de segurança e resposta a incidentes. Deve ser validada juntamente com o inventário, a matriz de bases legais e o RIPD. Não comprova aprovação jurídica, dispensa de encarregado nem autorização para uso de dados reais.
