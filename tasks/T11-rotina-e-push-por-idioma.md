# T11 · `rotina-e-push-por-idioma`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T03](T03-lang-config-no-usuario.md), [T05](T05-premium-por-idioma.md), [T10](T10-whatsapp-por-idioma.md) | [T19](T19-verbos-en-front.md), [T21](T21-validacao-local.md) |

## Objetivo
Fazer a rotina diária, os envios agendados e o push funcionarem por idioma: a rotina do italiano e a do inglês rodam separadas, cada uma com seus horários, canais e progresso.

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
- `routes/routine.ts`: `GET/PUT /config`, `GET /status`, `POST /today`, `POST /today/advance` e `POST /today/complete`.
- `services/routine.ts`:
  - `ensureRoutine(user)`;
  - monta o plano do dia (`RoutinePlan`) com verbos e telas (`verbRegular`, `verbIrregular`, `verbsSpeaking`, `lessonReading`, `lessonSpeaking`, `quiz`);
  - lê lições do `user.bookId` (linha ~136);
  - `runRoutineTick` busca `users` com `premium: true` e rotina ou `whatsConfig.configs` (linha ~212) e envia por WhatsApp ou push.
- Campos usados: `routine`, `routineToday`, `routineDays`, `routineLastNotified`, `whatsLastSent`, `whatsReadVerbs` e `whatsConfig`, todos no topo hoje.
- `services/whatsapp-schedule.ts`: verbo do dia (`VERB_TENSES`, `getVerbExamples`, áudio e print do cartão) e pergunta do dia (lições do `user.bookId`, linha ~213).
- `services/push.ts`:
  - título fixo 'Don Italiano';
  - texto de inatividade "Opa, você está há X dias sem acessar o Don Italiano...";
  - link `${appUrl}/lesson-time`.
- `routineUrl()` usa `${appUrl}/rotina`. `ROUTINE_MESSAGE` é fixo.

## O que fazer
1. As rotas de rotina usam o `langConfig` de `req.language` para tudo: config, plano do dia, avanço e conclusão (escrita dupla no `it`).
2. O plano do dia usa o livro, as lições, os verbos e o `whatsReadVerbs` do idioma.
3. `runRoutineTick` e o worker de envios passam a percorrer **cada item do `langConfig`** de cada usuário (premium pelo `isPremium` do item). Cada item tem seu horário, fuso, canais e `routineLastNotified`.
4. Envio por WhatsApp: textos, persona, áudio e links do idioma do item (funções da T10).
5. Push: título e texto por idioma ("Don Italiano" / "Tio Sam") e link com o `appUrl` do idioma. No push de inatividade (que é da conta), usar o idioma do item mais recente ou enviar pelo `it` quando houver dúvida; decidir e documentar.
6. Pergunta do dia: lições e prompt (`daily-question`) do idioma do item.
7. Verbo do dia: verbos do idioma (os de inglês chegam na T12; até lá o `en` pula a etapa sem erro).

## Fora do escopo
- Verbos de inglês em si (T12).

## Pronto quando
- Um aluno com rotina nos dois idiomas recebe as duas, cada uma no seu horário, com a persona certa.
- Concluir a rotina do italiano não marca a do inglês como feita.
- O Don segue enviando exatamente como hoje.
