# T13 · `processamento-de-livro-en`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T04](T04-livros-e-licoes-por-idioma.md), [T06](T06-separar-prompts-it-en.md), [T07](T07-exames-por-idioma.md) | [T21](T21-validacao-local.md) |

## Objetivo
Deixar pronto o caminho para subir um livro de inglês e gerar as lições dele, para quando o livro definitivo chegar.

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
- Front: `pages/UploadPdfPage.jsx` → `httpClient.generatePresignedUrl` / `uploadToPresignedUrl` → `processPdf(fileUri, level, theme, userId)` → `processRag(fileUri, bookId)`.
- `routes/pdf.ts` (`POST /pdf/process`, linha ~94):
  - recebe `fileUri` e `maxPages`;
  - lê o sumário (`buildPdfSummaryPrompt`);
  - cria o livro em `books` (linha ~157) se não existir para o `fileUri`;
  - enfileira os capítulos.
- `queue/workers/lesson-processor.ts`: gera os temas (`LESSON_THEMES_SYSTEM_PROMPT`).
- `services/lesson-generator.ts`: gera a lição (`buildLessonGeneratorPrompt`, com o CELI do nível do livro via `levelsForBook`) e faz a revisão (`LESSON_REVIEW_PROMPT`).
- `scripts/regenerate-themes.ts` regera temas.
- O nível do livro vem da ordem de criação dentro do idioma (T04).

## O que fazer
1. `POST /pdf/process` recebe `language` (padrão `it`) e grava `language` no documento de `books`.
2. Leitura do sumário, geração da lição, revisão e temas usam `promptsFor(language do livro)` e `getExamReference(language, nível)`.
3. O worker de lições lê o idioma do livro (não da requisição, que já terminou).
4. `UploadPdfPage` envia o idioma do site (`LANGUAGE` da T14) no `processPdf`.
5. `scripts/regenerate-themes.ts` usa o idioma do livro.

## Fora do escopo
- Escolher ou processar o livro definitivo de inglês (vem do usuário).

## Pronto quando
- Subindo um PDF de inglês pelo tiosam, o livro fica com `language: 'en'`, entra como A1 do inglês, e as lições e temas saem em formato de inglês para brasileiros.
- Pode ser testado com um PDF qualquer.
- Subir um livro pelo Don continua igual a hoje.
