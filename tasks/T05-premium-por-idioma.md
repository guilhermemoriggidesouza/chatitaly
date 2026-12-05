# T05 · `premium-por-idioma`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T03](T03-lang-config-no-usuario.md) | [T10](T10-whatsapp-por-idioma.md), [T11](T11-rotina-e-push-por-idioma.md), [T21](T21-validacao-local.md) |

## Objetivo
Modelar o premium por idioma (dentro do `langConfig`), mas com a regra atual de que **assinar libera todos os idiomas**. A regra fica num lugar só, para no futuro cobrar por produto.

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
- Hoje existe `user.premium` no topo, com `premiumEnabledAt` e `premiumCancelRequest`.
- `POST /user/:userId/premium` (`routes/user.ts:~286`):
  - ativa só se `premium` não for `true`;
  - aproveita o celular para ligar os envios padrão;
  - avisa o admin no WhatsApp.
- `POST /user/:userId/premium/cancel` (`routes/user.ts:~352`): grava `premiumCancelRequest` e avisa o admin. O premium continua até o admin tirar à mão.
- Leem `user.premium`:
  - `middleware/lesson-access.ts`;
  - `routes/user.ts`, `routes/verb.ts`, `routes/routine.ts`, `routes/whatsapp.ts`, `routes/whatsapp-webhook.ts`;
  - `services/routine.ts` (inclusive na query `{ premium: true, ... }` do `runRoutineTick`) e `services/theme-selector.ts`.
- Script `scripts/grant-premium-all.ts` dá premium a todos.

## O que fazer
1. Criar `premiumLanguagesFor(language): Language[]`, que **hoje devolve todos os idiomas**. É o único lugar que define o que uma assinatura libera.
2. Criar `isPremium(user, language)`, que lê `getLangConfig(user, language)?.premium`.
3. `POST /premium`: grava `premium: true` e `premiumEnabledAt` em cada idioma de `premiumLanguagesFor(req.language)`. Itens que ainda não existem não são criados aqui (o `ensureLangConfig` herda depois). Grava também no `premium` do topo (escrita dupla). O aviso ao admin informa o idioma.
4. `ensureLangConfig` (T03): o item novo nasce com `premium: true` se qualquer idioma em que a regra vale já for premium.
5. `POST /premium/cancel`: grava `premiumCancelRequest` no item de `req.language`. O aviso ao admin informa o idioma e lembra que, enquanto a assinatura for única, o premium sai de todos os idiomas.
6. Trocar todas as leituras de `user.premium` listadas acima por `isPremium(user, idioma)`. A query do `runRoutineTick` passa a filtrar por `langConfig.premium` (o restante da rotina é T11).
7. Ajustar `scripts/grant-premium-all.ts` para gravar em todos os itens e no topo.

## Fora do escopo
- Mudanças na página de planos ou no Mercado Pago.
- Preço por idioma.

## Pronto quando
- Quem assina pelo Don tem acesso completo no Tio Sam (lições, verbos, chat, WhatsApp, rotina), inclusive se o item `en` for criado depois da assinatura.
- Quem não é premium vê só a lição grátis nos dois sites.
- O `premium` do topo continua sendo gravado.
- Mudar a regra para "um idioma por assinatura" exige alterar só `premiumLanguagesFor`.
