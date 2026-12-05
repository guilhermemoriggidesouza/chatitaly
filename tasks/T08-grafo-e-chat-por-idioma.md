# T08 · `grafo-e-chat-por-idioma`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T03](T03-lang-config-no-usuario.md), [T06](T06-separar-prompts-it-en.md), [T07](T07-exames-por-idioma.md) | [T10](T10-whatsapp-por-idioma.md), [T21](T21-validacao-local.md) |

## Objetivo
Fazer o chat do site usar o idioma da requisição de ponta a ponta: o Tio Sam conversa e corrige em inglês no tiosam, e o Don continua igual no italiano.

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
- `routes/chat.ts`:
  - monta `chatState.current` com `userId`, `bookId`, lição, tema, `level`, `studentName`, `inputMode` e `verbPractice`;
  - chama `buildGraph(mongoDb).invoke`;
  - gera o áudio com `TTSService().synthesize(buildSpeechText(...))`.
- `graphs/schemas.ts`: `Context` (zod) define os campos de `current`.
- `graphs/build-graph.ts`: `error_verify` → `route` → `answer` | `conversational` | `plain` → (`advance`) → `conversational`.
- Os nodes (`graphs/nodes/*.ts`) importam os prompts diretamente. Depois da T06, importam de `promptsFor`.
- `services/theme-selector.ts` e `services/advance-theme.ts` são usados pelo node `advance`.

## O que fazer
1. Adicionar `language` (enum `it`/`en`, opcional, padrão `it`) ao `Context` em `graphs/schemas.ts`.
2. Em `routes/chat.ts`, preencher `current.language` com `req.language`. O `level` e o `bookId` vêm do `getLangConfig(user, req.language)`. O item é garantido com `ensureLangConfig`.
3. Cada node usa `promptsFor(state.current.language ?? 'it')`.
4. `advance-node`, `theme-selector` e `advance-theme` usam o `langConfig` do idioma do estado.
5. `verb-practice` (contexto da prática de verbos vindo do front) usa o prompt do idioma.
6. O TTS da resposta recebe o idioma (a T09 implementa a voz; aqui só passar o parâmetro).

## Fora do escopo
- WhatsApp (T10).
- Voz em si (T09).

## Pronto quando
- No tiosam, com uma lição ou sem lição, o Tio Sam responde e corrige em inglês, com explicações em português no A1/A2.
- No Don, o comportamento é idêntico ao de hoje.
- O progresso de tema do inglês é gravado no `langConfig[en]` e não mexe no italiano.
