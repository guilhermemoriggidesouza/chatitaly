# T22 · `limpeza-campos-antigos`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T21](T21-validacao-local.md) | — |

## Objetivo
Depois de validado em prod, remover os campos antigos do usuário e o código de retrocompatibilidade. Vai num **PR separado**.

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
- Depois das tarefas anteriores, os campos antigos no topo do usuário continuam sendo gravados (escrita dupla no `it`) e lidos como fallback em `getLangConfig` para usuários não migrados. São eles:
  - `level`, `bookId`, `lessons`, `whatsConfig`, `routine`, `whatsReadVerbs`;
  - `routineToday`, `routineDays`, `routineLastNotified`, `whatsLastSent`, `whatsTestAt`;
  - `premium`, `premiumEnabledAt`, `premiumCancelRequest`.
- O webhook do Clerk cria o usuário com os campos antigos e com o `langConfig`.
- O webhook do WhatsApp ainda procura o celular no `whatsConfig.phone` do topo para usuários não migrados.

## O que fazer
1. Criar um branch novo a partir da `main` já com a versão multi-idioma.
2. Criar `src/scripts/cleanup-legacy-user-fields.ts`:
   - faz `$unset` dos campos antigos listados acima;
   - age **só** em usuários que já têm `langConfig` com item `it`; usuário sem isso fica intacto e aparece no relatório;
   - tem `--dry-run`, com os números;
   - fica registrado no `package.json` como `cleanup:legacy-user-fields` e `cleanup:legacy-user-fields:prod`.
3. Remover a escrita dupla de `updateLangConfig` e das operações de `lessons` e premium.
4. Remover o fallback para os campos antigos em `getLangConfig` e nas buscas por celular.
5. O webhook do Clerk passa a criar o usuário só com `langConfig`.
6. Remover os campos antigos do tipo `User`.
7. Atualizar o `CLAUDE.md` se ele citar a escrita dupla.

### Ordem em prod
1. Rodar o script com `--dry-run` e conferir.
2. Rodar o script.
3. Fazer merge e deploy do PR de limpeza.

A partir daqui, **não há mais rollback** para a versão antiga, porque ela depende dos campos removidos.

## Fora do escopo
- Qualquer mudança de comportamento além da remoção.

## Pronto quando
- O script roda em prod sem deixar nenhum usuário com `langConfig` válido e campos antigos.
- O código não lê nem grava mais nenhum campo antigo (`grep` confirma).
- Don e Tio Sam seguem funcionando.
