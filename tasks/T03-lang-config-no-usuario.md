# T03 · `lang-config-no-usuario`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T01](T01-branch-e-base-de-idioma.md) | [T04](T04-livros-e-licoes-por-idioma.md), [T05](T05-premium-por-idioma.md), [T08](T08-grafo-e-chat-por-idioma.md), [T10](T10-whatsapp-por-idioma.md), [T11](T11-rotina-e-push-por-idioma.md), [T12](T12-verbos-en-backend.md) |

## Objetivo
Implementar o núcleo do novo modelo de usuário: ler e gravar os dados por idioma no `langConfig`, com escrita dupla no `it` e criação do item no primeiro acesso a um idioma.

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
- O tipo `User` fica em `chatitalia-api/src/infra/models/user.ts`.
- Leem ou gravam `user.level`, `user.bookId` ou `user.lessons` diretamente:
  - `routes/chat.ts:19-20`: `level` e `bookId` do usuário;
  - `routes/user.ts`: `GET /user/lessons` (linhas ~113-190, filtra `lessons` pelo `bookId`), `POST /:userId/lessons/:lessonId/reset` e `POST /:userId/book`;
  - `services/theme-selector.ts:31-42`: lição atual e lições do livro atual;
  - `services/advance-theme.ts:27-31`: lição atual e temas concluídos;
  - WhatsApp e rotina, que ficam para T10 e T11: `routes/whatsapp-webhook.ts`, `services/whatsapp-schedule.ts`, `services/routine.ts`, `services/whatsapp-trial.ts`.
- `user.lessons` já guarda lições de vários livros (a troca de livro em `POST /:userId/book` só acrescenta as novas). As telas filtram pelo `bookId` atual.
- O usuário é criado no webhook do Clerk (`routes/user.ts:27`, evento `user.created`):
  - o livro inicial é o 1º livro cadastrado, por `createdAt`;
  - o celular vem do Clerk e vira `whatsConfig`.

## O que fazer
1. **Tipos.** Em `infra/models/user.ts`, criar `LangConfig` com todos os campos por idioma (ver contexto geral). Adicionar `langConfig?: LangConfig[]` ao `User`, mantendo os campos antigos como opcionais até a T22.
2. **`getLangConfig(user, language)`.** Devolve o item do idioma.
   - Para `it` sem item no array, monta o item a partir dos campos antigos (usuário ainda não migrado).
   - Para `en` sem item, devolve `undefined`.
3. **`ensureLangConfig(user, language)`.** Se o item não existir, cria e grava:
   - `en`: 1º livro de inglês (`orderedBooks('en')`, da T04; até lá, o primeiro livro `en` por `createdAt`), as lições desse livro em `lessons`, `level: 'A1'` e o premium herdado (ver T05).
   - Sem livro de inglês cadastrado: o item nasce com `lessons: []`, sem erro.
4. **`updateLangConfig(userId, language, campos)`.** Grava os campos no item do idioma com `$set` posicional (`langConfig.$[l].campo`, com `arrayFilters`).
   - Quando o idioma é `it`, grava os mesmos campos também no topo (escrita dupla).
   - Usuário sem `langConfig` (não migrado): cria o item `it` antes de gravar.
5. **Operações em `lessons`.** Gravar progresso (`themeIds`, `finalConsiderations`, `themeConsiderations`) e incluir lições novas passam a mexer no `lessons` do item. No `it`, também no `lessons` do topo.
6. **Trocar os acessos diretos** nos arquivos listados acima (menos WhatsApp e rotina) por essas funções, usando `req.language`.
7. **Webhook do Clerk.** Passa a criar o usuário com os campos antigos (como hoje) **e** com `langConfig: [{ language: 'it', level, bookId, lessons, whatsConfig }]`.

### Atenção
- `POST /user/:id/book` troca o livro só no item do idioma **do livro escolhido**, não no da requisição. Na T04 isso fica completo, com o `language` do livro.
- `GET /user/:userId` devolve o usuário para o front. Conferir o que o front lê dele (`stores/userStore.js`, `App.jsx`) e devolver os campos do idioma da requisição no mesmo formato de hoje, para o front não quebrar.

## Fora do escopo
- WhatsApp, rotina e push (T10, T11).
- Premium (T05).
- Filtro de livros por idioma (T04).

## Pronto quando
- Com um usuário migrado (T02) e com um não migrado, o Don funciona igual a hoje: lições, progresso, reset, troca de livro e chat.
- Toda escrita feita pelo Don aparece no `langConfig[it]` e nos campos antigos.
- Acessar com `X-Language: en` cria o item `en` uma única vez.
- Usuário novo criado pelo webhook do Clerk já nasce com `langConfig`.
