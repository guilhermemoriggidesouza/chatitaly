# T21 · `validacao-local`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Teste | [T02](T02-script-migrate-lang-config.md), [T03](T03-lang-config-no-usuario.md), [T04](T04-livros-e-licoes-por-idioma.md), [T05](T05-premium-por-idioma.md), [T06](T06-separar-prompts-it-en.md), [T07](T07-exames-por-idioma.md), [T08](T08-grafo-e-chat-por-idioma.md), [T09](T09-voz-por-idioma.md), [T10](T10-whatsapp-por-idioma.md), [T11](T11-rotina-e-push-por-idioma.md), [T12](T12-verbos-en-backend.md), [T13](T13-processamento-de-livro-en.md), [T14](T14-idioma-e-persona-no-front.md), [T15](T15-tokens-de-cor-por-papel.md), [T16](T16-paleta-tio-sam.md), [T17](T17-persona-voz-e-avatar.md), [T18](T18-textos-da-landing-e-vendas.md), [T19](T19-verbos-en-front.md), [T20](T20-claude-md-atualizado.md) | [T22](T22-limpeza-campos-antigos.md) |

## Objetivo
Validar tudo localmente antes de subir para prod, incluindo a simulação do rollback.

## Contexto geral do projeto

O YourLesson IA passa a servir dois idiomas com **um só front e um só backend**:

- `donitaliano.yourlesson.online` → italiano (`it`), persona **Don Italiano**;
- `tiosam.yourlesson.online` → inglês (`en`), persona **Tio Sam**.

O front descobre o idioma pelo hostname quando abre e manda o header `X-Language` em todas as chamadas. O backend usa esse idioma para escolher prompts, voz, livros, verbos e os dados do usuário.

Pontos que valem para todas as tarefas:
- **Usuário**: os dados por idioma ficam em `user.langConfig`, um array com um item por idioma. Cada item tem `language`, `level`, `bookId`, `lessons`, `whatsConfig`, `routine`, `whatsReadVerbs`, `routineToday`, `routineDays`, `routineLastNotified`, `whatsLastSent`, `whatsTestAt`, `premium`, `premiumEnabledAt` e `premiumCancelRequest`. No topo ficam só os dados da conta: `userId`, `email`, `name`, `tutorialSeenAt`, `lastActiveAt`, `pushSubscriptions` e `inactivityPushAt`.
- **Retrocompatibilidade**: os campos antigos do topo continuam existindo até a limpeza (T22). Enquanto isso, toda escrita no idioma `it` também grava nos campos antigos (escrita dupla), para a versão antiga funcionar num rollback.
- **Livros**: `books` tem `language`. A lição herda o idioma do livro.
- **Branch**: todo o trabalho fica na `feat/multi-language`, que entra na `main` como um único commit (squash). O rollback é `git revert` desse commit e novo deploy.
- **Conteúdo de inglês ainda não existe**: a certificação de inglês e o livro de inglês serão trazidos depois. O código precisa funcionar sem eles.

Plano completo em [../plan.md](../plan.md); índice das tarefas em [../tasks.md](../tasks.md).

## Regras do projeto
- Respostas e textos de interface em português (pt-BR).
- **Nunca** adicionar comentários no código.
- Fazer só o que a tarefa pede. Ideias extras viram sugestão à parte.
- Front: seguir o `CLAUDE.md` (mobile first, tokens de cor, fontes `--font-heading`/`--font-sans`, botões em pílula, `<dialog>` nativo).
- Front: não criar arquivos novos. A versão por idioma fica nos arquivos existentes.

## Situação atual no código
- Ambiente local:
  - API com `npm run dev` e worker com `npm run queue:dev`, em `chatitalia-api`;
  - Mongo, Redis e WAHA via `docker-compose.yml`;
  - front com `npm run dev`, em `chatitalia-front`.
- O Don abre em `localhost:5173` e o Tio Sam em `tiosam.localhost:5173`.

## O que fazer
1. **Banco.** Fazer um backup do Mongo local. Rodar `npm run migrate:lang-config -- --dry-run`, conferir os números e rodar de verdade. Rodar uma segunda vez e conferir que nada muda.
2. **Don, ponta a ponta, sem regressão:**
   - cadastro e login;
   - lições por nível, leitura e progresso;
   - chat com texto e áudio, com e sem lição;
   - avanço de tema e resumo da lição;
   - troca de livro;
   - verbos: página, guia e cartão;
   - rotina: configuração, execução e conclusão;
   - WhatsApp: configuração, teste, conversa com texto e áudio, verbo do dia e pergunta do dia;
   - trial do WhatsApp;
   - push;
   - premium: ativar e cancelar;
   - landing, vendas e páginas institucionais;
   - visual idêntico ao de antes.
3. **Tio Sam, ponta a ponta:**
   - primeiro acesso cria o `langConfig[en]` com premium herdado;
   - lições vazias e, depois, as do PDF de teste (T13);
   - chat com texto e áudio em inglês;
   - verbos, guia e cartão;
   - rotina;
   - WhatsApp com o celular no `en`, incluindo o 409 ao tentar o mesmo celular nos dois idiomas;
   - trial;
   - landing, vendas e textos, sem nenhum resquício do Don;
   - paleta azul.
4. **Isolamento.** Progresso, rotina, livro e WhatsApp do inglês não alteram os do italiano, e vice-versa.
5. **Simular o rollback.** Com o banco já usado pela versão nova, voltar para a `main` antiga (API e front) e conferir que o Don funciona com os dados gravados pela versão nova (escrita dupla).
6. **Build.** `npm run build` na API e no front sem erros.
7. Rodar `npm run cleanup:legacy-user-fields -- --dry-run` (T22) e conferir os números.

### Depois da validação local (prod)
1. Rodar `npm run migrate:lang-config:prod` em todos os usuários (antes com `--dry-run`).
2. Fazer merge squash da `feat/multi-language` na `main` e deploy (API e front). Apontar `tiosam.yourlesson.online` para o mesmo deploy do front e configurar o domínio no Clerk se precisar.
3. Validar em prod.
4. Se algo der errado: `git revert` do commit na `main` e deploy de novo.

## Fora do escopo
- Rodar a limpeza (T22).

## Pronto quando
- Todos os itens acima passam. Qualquer falha vira correção na branch antes do deploy.
