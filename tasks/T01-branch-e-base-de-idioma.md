# T01 · `branch-e-base-de-idioma`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | nenhuma | [T02](T02-script-migrate-lang-config.md), [T03](T03-lang-config-no-usuario.md), [T06](T06-separar-prompts-it-en.md), [T09](T09-voz-por-idioma.md), [T14](T14-idioma-e-persona-no-front.md) |

## Objetivo
Criar a branch de trabalho e a base de idioma que todas as outras tarefas do backend usam: o tipo `Language` e o middleware que lê o header `X-Language`.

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
- Não existe nenhum conceito de idioma no backend. Tudo é italiano.
- `chatitalia-api/src/index.ts` registra `cors()` sem opções, `express.json` (guardando o `rawBody` para o webhook do Clerk) e `clerkMiddleware()`, depois as rotas: `/upload`, `/pdf`, `/books`, `/transcribe`, `/rag`, `/verbs`, `/whatsapp`, `/clerk/user`, `/user`, `/chat`, `/trial`, `/push` e `/routine`.
- Os webhooks (WAHA em `/whatsapp/webhook` e Clerk em `/clerk/user/create`) não vêm do front, então não terão o header. Neles o idioma vem dos dados (T03 e T10).

## O que fazer
1. Criar a branch `feat/multi-language` a partir da `main` atualizada.
2. Criar o tipo `Language = 'it' | 'en'`, a lista `LANGUAGES` e o padrão `DEFAULT_LANGUAGE = 'it'` num módulo compartilhado do backend (ex.: `src/config/language.ts` ou dentro de `src/config/index.ts`).
3. Criar uma função `parseLanguage(valor)` que devolve um `Language` válido e cai em `'it'` para qualquer valor desconhecido ou vazio.
4. Criar o middleware que lê `X-Language` com `parseLanguage` e preenche `req.language`. Declarar o campo no tipo do `Request` do Express.
5. Registrar o middleware no `index.ts`, antes das rotas.
6. Garantir que o CORS aceita o header `X-Language` (o `cors()` padrão reflete os headers pedidos no preflight; conferir no navegador).

## Fora do escopo
- Usar o idioma em qualquer rota. Isso é das tarefas seguintes.

## Pronto quando
- Requisição sem header chega com `req.language = 'it'`.
- Com `X-Language: en` chega com `'en'`.
- Com um valor inválido (`X-Language: fr`) chega com `'it'`.
- O preflight de CORS a partir de `http://tiosam.localhost:5173` passa com o header.
- O build (`npm run build`) passa.
