# T07 · `exames-por-idioma`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T06](T06-separar-prompts-it-en.md) | [T08](T08-grafo-e-chat-por-idioma.md), [T13](T13-processamento-de-livro-en.md) |

## Objetivo
Generalizar a referência do CELI para "referência da certificação por idioma", deixando a pasta do inglês pronta e vazia para o conteúdo que virá depois.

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
- `chatitalia-api/src/data/celi/`:
  - `types.ts` com `CeliReference`: `level`, `exam`, `grammar[]`, `vocabulary`, `tasks[]` (com prefixos como `orale:`), `writingRubric?`, `oralRubric[]` e `advanceBar`;
  - `a1.ts`, `a2.ts`, `b1.ts` e `b2.ts`;
  - `index.ts` com `getCeliReference(level)`, `formatCeliCompetences(ref)` e `formatCeliOralRubric(ref)`.
- Usada em:
  - `prompts/level-complexity.ts`: gramática, vocabulário e tarefas orais do nível;
  - `prompts/plain-agent.ts`: régua oficial para avançar de tema; sem referência, usa `BAR_BY_BAND`;
  - `prompts/lesson-generator.ts` e `services/lesson-generator.ts`: seção "No CELI".
- Os três já funcionam sem referência: se o nível não tiver CELI, usam a régua genérica.

## O que fazer
1. Mover `src/data/celi/` para `src/data/exams/it/` (`git mv`), sem mudar o conteúdo dos níveis.
2. Renomear o tipo para `ExamReference` e as funções para `formatExamCompetences` e `formatExamOralRubric`, em `src/data/exams/types.ts` ou equivalente.
3. Criar `src/data/exams/en/index.ts` exportando um mapa de níveis **vazio**, pronto para receber `a1.ts`, `a2.ts`... no mesmo formato.
4. Criar `getExamReference(language, level)` em `src/data/exams/index.ts`.
5. Atualizar `level-complexity`, `plain-agent` e `lesson-generator` dos dois idiomas (`prompts/it` e `prompts/en`) para receberem o idioma e usarem `getExamReference`. No `it`, o texto gerado continua idêntico. No `en`, sem referência, cai na régua genérica e a lição sai sem a seção da certificação.

## Fora do escopo
- Escrever o conteúdo da certificação de inglês (vem do usuário).

## Pronto quando
- O italiano usa o CELI exatamente como hoje (texto dos prompts idêntico).
- O inglês funciona sem referência e sem erro.
- Para incluir a certificação de inglês, basta criar os arquivos de nível em `data/exams/en/` e registrar no mapa.
