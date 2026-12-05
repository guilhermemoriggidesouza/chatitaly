# T02 · `script-migrate-lang-config`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T01](T01-branch-e-base-de-idioma.md) | [T21](T21-validacao-local.md) |

## Objetivo
Criar o script 1, que **adiciona** os campos novos (`langConfig` no usuário e `language` em livros e verbos) sem apagar nada. Ele roda antes do deploy, no local e depois em prod.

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
- Usuário hoje (tipo em `chatitalia-api/src/infra/models/user.ts`) tem no topo: `level`, `bookId`, `lessons`, `whatsConfig`, `routine`, `whatsReadVerbs`, `routineToday`, `routineDays`, `routineLastNotified`, `whatsLastSent`, `whatsTestAt`, `premium`, `premiumEnabledAt` e `premiumCancelRequest`, além dos dados de conta.
- `books` e `verbs` não têm campo de idioma.
- Os scripts ficam em `chatitalia-api/src/scripts/` e são registrados no `package.json` em pares, local e prod. Exemplo:
  - `"users:sync-emails": "ts-node --transpile-only src/scripts/sync-emails.ts"`
  - `"users:sync-emails:prod": "DOTENV_CONFIG_PATH=.env.prod ts-node --transpile-only src/scripts/sync-emails.ts"`
- O acesso ao Mongo é pelo `mongoDb` de `src/infra/mongodb.ts` (`find`, `findOne`, `updateOne`, `insertOne`...). Para atualizações em massa, conferir se ele expõe `updateMany` ou a coleção crua.

## O que fazer
1. Criar `src/scripts/migrate-lang-config.ts`.
2. Para cada usuário **sem** `langConfig`, gravar `langConfig: [item]`, em que `item` tem `language: 'it'` e uma cópia de cada campo antigo listado acima. Campos ausentes no usuário ficam ausentes no item: não inventar valores.
3. Usuário que já tem `langConfig` não é tocado. O script pode rodar várias vezes sem duplicar nem sobrescrever.
4. Em `books` e `verbs`, gravar `language: 'it'` onde o campo não existe.
5. `--dry-run`: não grava nada e mostra quantos usuários, livros e verbos seriam alterados.
6. No fim, mostrar um resumo (alterados, já migrados, total).
7. Registrar no `package.json`: `migrate:lang-config` e `migrate:lang-config:prod`, seguindo o padrão dos outros scripts.

## Fora do escopo
- Apagar ou alterar campos antigos. Isso é a T22.
- Criar item `en`. Ele nasce no primeiro acesso ao tiosam (T03).

## Pronto quando
- `--dry-run` mostra os números e não altera o banco.
- Rodar duas vezes no banco local dá o mesmo resultado da primeira.
- Os campos antigos continuam intactos em todos os usuários.
- Todo usuário passa a ter `langConfig[0].language === 'it'` com os mesmos valores dos campos antigos.
- Todos os livros e verbos ficam com `language: 'it'`.
