# T12 · `verbos-en-backend`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T03](T03-lang-config-no-usuario.md), [T06](T06-separar-prompts-it-en.md) | [T19](T19-verbos-en-front.md), [T21](T21-validacao-local.md) |

## Objetivo
Dar ao Tio Sam tudo o que o Don tem em verbos, no lado do backend: verbos de inglês cadastrados, rotas por idioma, frases de exemplo, verbo do dia e cache do cartão.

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
- Tipo em `chatitalia-api/src/infra/models/verb.ts`:
  - `verbId`, `infinitive`, `translation`, `auxiliary` ('avere' | 'essere'), `isc`, `order`, `createdAt`, `examples?`, `irregular?`;
  - `forms?` com as formas italianas: presente, imperfetto, passatoRemoto, futuro, condizionale, congiuntivo, imperativo, participio, gerundio.
- Seeds:
  - `src/data/verbs-seed.ts` (regulares) e `src/data/irregular-verbs-seed.ts` (irregulares com `forms`);
  - `src/scripts/seed-verbs.ts` (`npm run verbs:seed`) faz upsert por `infinitive`.
- Rotas (`routes/verb.ts`):
  - `GET /verbs`: premium, ordem alfabética com `localeCompare(..., 'it')`;
  - `GET /verbs/:infinitive`: pública, usada pelo cartão e pelo print.
- `prompts/verb-examples.ts` (`VerbExamplesSchema`): `presente`, `passatoProssimo`, `imperfetto`, `futuro`, `condizionale` e `imperativo`, com `italian`/`portuguese`.
- `services/whatsapp-schedule.ts`:
  - `VERB_TENSES` (chaves e rótulos);
  - `getVerbExamples` gera uma vez e guarda em `verbs.examples`;
  - o áudio lê as frases em italiano;
  - o print do cartão fica em cache em `uploads/verb-cards/` (linha ~153), pelo infinitivo.
- `services/routine.ts` monta `RoutineVerb` com `examples: { italian, portuguese }[]`.
- O mesmo infinitivo pode existir nos dois idiomas: `dare` (it: dar) e `dare` (en: ousar).

## O que fazer
1. **Modelo.** `language` no verbo. Campos só do `it`: `auxiliary`, `isc` e `forms` italianas. No `en`: `irregular`, `past` e `participle` para os irregulares (go / went / gone), e formas especiais quando precisar (ex.: `be`: am/is/are e was/were). Comuns: `infinitive`, `translation`, `order`, `examples`.
2. **Exemplos com nome neutro.** As frases passam a usar `{ text, portuguese }` (ou manter `italian` como nome e documentar). Atenção à compatibilidade com os exemplos já gravados no `it` e com o front da rotina.
3. **Seeds de inglês.** Criar a lista dos verbos mais usados (regulares e irregulares) com tradução em português, na ordem de frequência. `seed-verbs` recebe o idioma e faz upsert por `{ language, infinitive }`. O seed do italiano continua igual.
4. **Rotas.** `GET /verbs` e `GET /verbs/:infinitive` filtram por `req.language` (verbo sem `language` conta como `it`). Ordenação com `localeCompare` do idioma.
5. **Frases de exemplo em inglês** (`prompts/en/verb-examples.ts`), com os tempos do cartão em inglês:

   | Chave (it) | Tempo em inglês |
   |---|---|
   | presente | Present simple (I work / she works) |
   | passatoProssimo | Past simple (I worked / I went) |
   | imperfetto | Present perfect (I have worked) |
   | futuro | Future with will (I will work) |
   | condizionale | Conditional with would (I would work) |
   | imperativo | Imperative (Work!) |

   Usar chaves próprias do inglês (ex.: `presentSimple`, `pastSimple`...) e um `VERB_TENSES` por idioma.
6. **Verbo do dia.** Usa os verbos do idioma do item do `langConfig`, o `whatsReadVerbs` do item, o áudio na voz do idioma (T09) e o texto da persona (T10).
7. **Cache do print.** O nome do arquivo em `uploads/verb-cards/` inclui o idioma (ex.: `en-dare.png`). O print é tirado de `${appUrl do idioma}/verbs/card?verb=...`. Os arquivos atuais do italiano podem ser apagados (local e VM), como já diz o CLAUDE.md.

## Fora do escopo
- Telas de verbos no front (T19).

## Pronto quando
- `GET /verbs` com `X-Language: en` lista os verbos de inglês; sem header, os de italiano, como hoje.
- `GET /verbs/dare` devolve o verbo certo em cada idioma.
- O verbo do dia do Tio Sam chega no WhatsApp com print, frases em inglês com tradução e áudio em inglês.
- Os prints de italiano e de inglês não se misturam no cache.
