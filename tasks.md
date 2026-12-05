# Tarefas: Don Italiano + Tio Sam

Quebra do [plan.md](plan.md) em tarefas. Cada tarefa tem um arquivo próprio em [tasks/](tasks/), com todo o contexto necessário para ser feita sozinha: objetivo, contexto geral, situação atual no código, o que fazer, fora do escopo e critério de pronto.

Todas são feitas na branch `feat/multi-language`, menos a T22, que vai num PR separado depois da validação em prod.

| # | Tarefa | Parte | Depende de |
|---|--------|-------|------------|
| T01 | [`branch-e-base-de-idioma`](tasks/T01-branch-e-base-de-idioma.md) | Backend | — |
| T02 | [`script-migrate-lang-config`](tasks/T02-script-migrate-lang-config.md) | Backend | T01 |
| T03 | [`lang-config-no-usuario`](tasks/T03-lang-config-no-usuario.md) | Backend | T01 |
| T04 | [`livros-e-licoes-por-idioma`](tasks/T04-livros-e-licoes-por-idioma.md) | Backend | T03 |
| T05 | [`premium-por-idioma`](tasks/T05-premium-por-idioma.md) | Backend | T03 |
| T06 | [`separar-prompts-it-en`](tasks/T06-separar-prompts-it-en.md) | Backend | T01 |
| T07 | [`exames-por-idioma`](tasks/T07-exames-por-idioma.md) | Backend | T06 |
| T08 | [`grafo-e-chat-por-idioma`](tasks/T08-grafo-e-chat-por-idioma.md) | Backend | T03, T06, T07 |
| T09 | [`voz-por-idioma`](tasks/T09-voz-por-idioma.md) | Backend | T01 |
| T10 | [`whatsapp-por-idioma`](tasks/T10-whatsapp-por-idioma.md) | Backend | T03, T05, T08, T09 |
| T11 | [`rotina-e-push-por-idioma`](tasks/T11-rotina-e-push-por-idioma.md) | Backend | T03, T05, T10 |
| T12 | [`verbos-en-backend`](tasks/T12-verbos-en-backend.md) | Backend | T03, T06 |
| T13 | [`processamento-de-livro-en`](tasks/T13-processamento-de-livro-en.md) | Backend | T04, T06, T07 |
| T14 | [`idioma-e-persona-no-front`](tasks/T14-idioma-e-persona-no-front.md) | Front | T01 |
| T15 | [`tokens-de-cor-por-papel`](tasks/T15-tokens-de-cor-por-papel.md) | Front | — |
| T16 | [`paleta-tio-sam`](tasks/T16-paleta-tio-sam.md) | Front | T14, T15 |
| T17 | [`persona-voz-e-avatar`](tasks/T17-persona-voz-e-avatar.md) | Front | T14 |
| T18 | [`textos-da-landing-e-vendas`](tasks/T18-textos-da-landing-e-vendas.md) | Front | T14, T16, T17 |
| T19 | [`verbos-en-front`](tasks/T19-verbos-en-front.md) | Front | T12, T14, T16 |
| T20 | [`claude-md-atualizado`](tasks/T20-claude-md-atualizado.md) | Docs | T15, T16 |
| T21 | [`validacao-local`](tasks/T21-validacao-local.md) | Teste | T02 a T20 |
| T22 | [`limpeza-campos-antigos`](tasks/T22-limpeza-campos-antigos.md) | Backend | T21 |

## Ordem sugerida
1. **Base:** T01, depois T02 e T03.
2. **Dados por idioma:** T04 e T05.
3. **Conversa:** T06, T07, T08 e T09.
4. **Canais:** T10 e T11.
5. **Verbos e livros:** T12 e T13.
6. **Front:** T14 e T15 (a T15 não depende de nada e pode começar cedo), depois T16, T17, T18 e T19.
7. **Docs:** T20.
8. **Validação:** T21, depois o deploy em prod.
9. **Limpeza:** T22, depois da validação em prod.

## Bloqueios externos (conteúdo do usuário)
- **Certificação de inglês:** preenche `data/exams/en/`. Não bloqueia nenhuma tarefa, porque sem ela vale a régua genérica.
- **Livro de inglês:** usado na T13 e na T21. Até ele chegar, dá para testar com um PDF qualquer.
- **Avatar do Tio Sam com fundo transparente:** bloqueia a finalização da T17.
