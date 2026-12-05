# T06 · `separar-prompts-it-en`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T01](T01-branch-e-base-de-idioma.md) | [T07](T07-exames-por-idioma.md), [T08](T08-grafo-e-chat-por-idioma.md), [T12](T12-verbos-en-backend.md), [T13](T13-processamento-de-livro-en.md) |

## Objetivo
Separar os prompts por idioma: os atuais vão para `prompts/it/` sem mudar uma vírgula, e `prompts/en/` recebe as versões para o Tio Sam ensinar inglês a brasileiros.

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
- `chatitalia-api/src/prompts/` tem 13 arquivos, todos para "Don Italiano + aluno brasileiro + italiano":
  - `answer-agent.ts`: conversa sem tema, persona, perguntas finais;
  - `conversational-agent.ts`: conversa no tema da lição, modo "repeat" no A1/A2 com erro;
  - `error-agent.ts`: lista de erros, regras de áudio e de texto digitado, interferência do português;
  - `plain-agent.ts`: decisão de avançar de tema, régua por faixa (A/B/C) e exemplos;
  - `level-complexity.ts`: complexidade por nível, com tempos verbais do italiano e referência do CELI;
  - `language-mix.ts`: A1/A2 com correção em português e conversa em italiano, B1+ tudo em italiano; padrão "Você disse X, mas na verdade é Y"; `spoken` sempre em italiano;
  - `student-address.ts`: "ragazzo mio" / "ragazza mia";
  - `daily-question.ts`: pergunta do dia no WhatsApp;
  - `lesson-generator.ts`: gera lição a partir do capítulo, com a seção "No CELI", e faz a revisão;
  - `lesson-themes.ts`: divide a lição em temas (`italianName`, `description`);
  - `pdf-summary-agent.ts`: lê o sumário do livro (Lezione, Unità...);
  - `verb-examples.ts`: uma frase por tempo do cartão do verbo;
  - `verb-practice.ts`: contexto de prática de verbos ("Verbi del giorno").
- Consumidores:
  - nodes `answer`, `conversational`, `error`, `plain` e `route` (`graphs/nodes/`);
  - `routes/chat.ts`, `routes/pdf.ts` e `routes/whatsapp-webhook.ts`;
  - `queue/workers/lesson-processor.ts` e `scripts/regenerate-themes.ts`;
  - `services/lesson-generator.ts` e `services/whatsapp-schedule.ts`.

## O que fazer
1. Mover os 13 arquivos para `src/prompts/it/` com `git mv`, **sem alterar o conteúdo** (só caminhos de import relativos).
2. Criar `src/prompts/en/` com os mesmos 13 arquivos, mesmas assinaturas e mesmos schemas zod, adaptados:
   - **Persona**: Tio Sam, um mentor americano caloroso e paciente, com toques próprios (no lugar de famiglia e comida), sem caricatura.
   - **Aluno**: brasileiro aprendendo inglês. Palavras que não são inglês são português.
   - **Erros típicos de brasileiros em inglês**: "I have 30 years", "people is", "make a question", falsos cognatos (actually, pretend, push), sujeito omitido ("Is raining"), "-s" da 3ª pessoa, preposições.
   - **`level-complexity`**: tempos e estruturas do inglês por nível. A1: present simple, to be, can. A2: past simple, going to, present continuous. B1: present perfect, will, first conditional, comparativos. B2: passive, second/third conditional, reported speech, phrasal verbs comuns. C1/C2 como hoje.
   - **`language-mix`**: mesma lógica de A1/A2 misto e B1+ só no idioma, trocando italiano por inglês. Padrão: "Você disse 'X', mas na verdade é 'Y', porque ..." e, no `spoken` e no B1+, "You said 'X', but it's actually 'Y', because ...".
   - **`student-address`**: tratamento neutro ou pelo nome. Não usar equivalentes de "ragazzo mio".
   - **Lição, temas e sumário**: livro de inglês (Unit, Lesson, Module), seção da certificação de inglês no lugar de "No CELI". Em `lesson-themes`, renomear `italianName` para um nome neutro (ex.: `name`) **só no `en`**, ou manter o mesmo campo; decidir e manter os consumidores funcionando.
   - **`verb-examples` e `verb-practice`**: ver T12 para os tempos do cartão em inglês.
3. Criar `src/prompts/index.ts` com `promptsFor(language)`, que devolve o conjunto do idioma.
4. Atualizar os consumidores para importar de `promptsFor(...)`. Onde ainda não houver idioma disponível (WhatsApp, rotina), usar `'it'` até as tarefas T08, T10 e T11.

## Fora do escopo
- Passar o idioma pelo grafo (T08).
- Conteúdo da certificação de inglês (T07 deixa vazio).

## Pronto quando
- `npm run build` passa.
- Os prompts `it` gerados são idênticos aos de antes. Conferir montando os prompts com o mesmo estado antes e depois e comparando o texto.
- `promptsFor('en')` devolve os 13 prompts em inglês, com os mesmos formatos de saída.
