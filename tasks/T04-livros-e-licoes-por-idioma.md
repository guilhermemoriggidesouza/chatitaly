# T04 · `livros-e-licoes-por-idioma`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T03](T03-lang-config-no-usuario.md) | [T13](T13-processamento-de-livro-en.md), [T21](T21-validacao-local.md) |

## Objetivo
Fazer livros, níveis e lições respeitarem o idioma. No Don o aluno vê só as lições de italiano, separadas por nível; no Tio Sam, só as de inglês.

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
- `chatitalia-api/src/data/book-levels.ts`:
  - `BOOK_LEVEL_GROUPS` mapeia a posição do livro para o nível (1º = A1, 2º = A2, ..., 6º = C2);
  - `orderedBooks()` ordena **todos** os livros por `createdAt`;
  - `levelsForBook(bookId)` devolve o nível pela posição.

  Um livro de inglês entraria como "7º livro" e quebraria a contagem.
- `routes/book.ts`: `GET /books` lista todos os livros com `label` e `levels`.
- `routes/user.ts`: `GET /user/lessons` filtra as lições do usuário pelo `bookId` atual. `POST /:userId/book` troca o livro e o nível.
- `services/lesson-access.ts`: `getFreeLessonId(bookId)` define a lição grátis do livro.
- Usados também em `scripts/assign-book.ts`, `services/whatsapp-trial.ts` e `prompts/lesson-generator.ts` (via `services/lesson-generator.ts`).
- Um exemplo do comportamento esperado: um usuário pode ter 200 lições, 100 de italiano (25 de A1, 25 de A2, 25 de B1, 25 de B2) e 100 de inglês divididas do mesmo jeito.

## O que fazer
1. `orderedBooks(language)`: filtra os livros do idioma (livro sem `language` conta como `it`) antes de ordenar e cortar.
2. `levelsForBook(bookId)`: usa o idioma do próprio livro para calcular a posição.
3. `GET /books`: devolve só os livros de `req.language`.
4. `GET /user/lessons`: usa o `bookId` e as `lessons` do `getLangConfig(user, req.language)`.
5. `POST /user/:id/book`: lê o `language` do livro escolhido e troca o livro e o nível **só no item desse idioma**, incluindo as lições novas no `lessons` dele (com escrita dupla no `it`).
6. `getFreeLessonId` e o `middleware/lesson-access.ts` continuam pelo `bookId` da lição, que já carrega o idioma pelo livro.
7. Conferir `scripts/assign-book.ts` e ajustar para receber o idioma.

## Fora do escopo
- Upload e processamento de livro em inglês (T13).

## Pronto quando
- No banco local, com um livro `en` de teste, `GET /books` com `X-Language: en` lista só ele, como A1.
- `GET /books` sem header lista só os livros de italiano, com os mesmos níveis de hoje.
- Trocar de livro no tiosam não altera o livro nem o nível do italiano, e vice-versa.
- O Don mostra exatamente as mesmas lições de hoje.
