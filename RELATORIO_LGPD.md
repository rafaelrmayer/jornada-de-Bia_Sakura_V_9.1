# Jornada de Bia — adequações técnicas de privacidade para distribuição

**Data:** 17/12/2026. **Responsável:** Rafael Ricardo Mayer. **Status:** evidências técnicas para revisão jurídica; não é homologação jurídica nem declaração de conformidade integral.

## Escopo congelado

Nenhuma nova atividade pedagógica, mudança de tema ou de arquitetura da comunicação. A interface pública não expõe login Google, compartilhamento de conta ou laboratório remoto. Os fluxos antigos ficam isolados para testes explícitos em loopback; o piloto mantém as restrições de rede existentes. O aplicativo continua gratuito.

| Orientação jurídica | Evidência / adequação no PR | Validação restante |
| --- | --- | --- |
| Política pública e contato | `privacy.html`, link em Apoio, Sobre e rodapé; `terms.html` separado; e-mail informado pelo responsável; ambos no cache e na build piloto | Após merge/deploy, testar as URLs públicas e registrá-las na loja. |
| Gate parental | PIN existente (hash PBKDF2, limitação de tentativas, sessão por inatividade e biometria opcional). Contatos, símbolos, importação/exportação, saúde, limpeza e links informativos protegidos. Primeira definição do PIN deve ser feita pelo adulto; barreira de interface não equivale a autorização jurídica. | Testar com PIN errado, cancelamento, expiração, teclado e Narrador/TalkBack. Não bloquear o pedido de ajuda nem contato de emergência. |
| Voz e retenção | `js/app.js` envia texto por HTTPS a `servi-o-edge-tts.onrender.com/api/tts`; [fonte do relay](https://github.com/rafaelrmayer/Servi-o-Edge-TTS/blob/main/edge-tts-service/main.py) usa `edge_tts.Communicate` e resposta `Cache-Control: no-store`. Não foi identificado Azure Speech regional nesse código. Voz local por padrão; ativação online exige PIN e aviso; seleção local revoga a preferência. Piloto mantém voz online indisponível. | Conferir logs de acesso e payload no Render, condições da Microsoft/edge_tts, localização, retenção e transferência internacional. Não declarar Azure Brasil nem ausência de retenção antes de evidências. Testar a disponibilidade de voz local para não prejudicar a comunicação. |
| ARASAAC | Busca explícita com termo e dados técnicos de conexão; imagens selecionadas guardadas localmente. Política contém fornecedor e país. | Confirmar condições de processamento/transferência com a advogada e testar aviso; piloto continua sem pesquisa externa. |
| Backup e perfil | `collectBackupData` inclui símbolos, contatos, perfil opcional (nome/saudação/foto), histórico, frases, configurações e aprendizado; `BackupService` exclui campos de saúde do backup geral; saúde usa arquivo separado. `BackupCrypto` usa AES-GCM-256, PBKDF2-SHA-256 (250.000 iterações), sal/IV aleatórios e senha mínima de oito caracteres. Arquivos de relatório não são automaticamente criptografados. | Testar exportação, senha incorreta, restauração, exclusão e arquivos legados; textos livres podem conter dados sensíveis. |
| Exclusão | Botão em Apoio, confirmação e proteção administrativa; limpa dados de módulos, PIN e registro de tentativas (corrigido), preferência online e sessão; contatos podem ser editados ou excluídos. | Verificar em navegador real; arquivos exportados não são apagados e versões antigas da conta podem ter dados externos. |
| IA local e avisos | Sugestões e aprendizado locais no uso cotidiano; laboratório de API externa não monta sua interface na versão pública; avisos de saúde/atividade preservados. | Verificar rede em produção com dados fictícios e testar que não há chamadas automáticas ao backend legado. |
| Histórico de conta | Interfaces de conta e convites desativadas para público; rótulos e mensagens antigos corrigidos. | Inventariar eventual banco legado/Neon: controlar acesso, definir retenção e atender pedidos de exclusão; este PR não elimina dados externos. |

## Verificação

- Suíte Node `node --test tests/*.test.cjs` executada sobre cópia dos arquivos do repositório com as mudanças: 129 testes passaram, zero falhas.
- Compilação estática do piloto (`python3 scripts/build-render-pilot.py`) executada localmente.
- Testes de navegador ainda pendentes: executável Chromium indisponível no ambiente de trabalho; usar o piloto e dispositivos reais após merge.
- Não houve merge, deploy, inspeção dos painéis de infraestrutura nem submissão de loja nesta adequação.

## Pré-publicação

- [ ] Confirmar o tratamento de dados por fornecedores externos, inclusive logs, região e retenção.
- [ ] Definir com a advogada as bases legais por finalidade (incluindo dados sensíveis e melhor interesse da criança), retenção, resposta a incidentes e transferência internacional.
- [ ] Revisar a política e os termos com a advogada e conferir as URLs públicas finais.
- [ ] Homologar fluxo completo do responsável, acesso livre à comunicação, voz local, acessibilidade, limpeza e backups.
- [ ] Gerar uma build de distribuição (sem aviso de teste; piloto não deve receber dados reais).
- [ ] Preencher as declarações de privacidade e classificação da Microsoft Store e, futuramente, Google Play conforme a configuração efetivamente empacotada.
