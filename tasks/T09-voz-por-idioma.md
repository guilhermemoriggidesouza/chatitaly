# T09 · `voz-por-idioma`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T01](T01-branch-e-base-de-idioma.md) | [T10](T10-whatsapp-por-idioma.md), [T21](T21-validacao-local.md) |

## Objetivo
Escolher a voz (TTS) e a transcrição (STT) pelo idioma.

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
- `chatitalia-api/src/infra/tts.ts`: `TTSService` roda o binário do Piper com `ttsConfig.piperModel`.
- `chatitalia-api/src/config/index.ts:90-95`: `piperBin: 'piper'` e `piperModel: '/opt/voices/it_IT-riccardo-x_low.onnx'`. O comentário diz que `riccardo` é a única voz masculina italiana e que, sem o caminho do container, cai em `chatitalia-api/models/<arquivo>` (dev local).
- O `Dockerfile` da API baixa ou copia a voz para `/opt/voices/`.
- `chatitalia-api/src/infra/stt.ts`:
  - `TRANSCRIBE_SYSTEM` está em italiano ("Sei un trascrittore... studente BRASILIANO che impara l'italiano...");
  - há filtros como `hasAsianScript` e `echoesContext`.
- `routes/transcribe.ts` recebe o WAV do front. `routes/whatsapp-webhook.ts` transcreve o OGG do WhatsApp.
- `services/whatsapp-schedule.ts` gera o áudio das frases do verbo do dia.

## O que fazer
1. Em `config/index.ts`, trocar `piperModel` por um mapa por idioma: `it` → a voz atual; `en` → uma voz masculina de inglês do Piper (ex.: `en_US-ryan-high` ou `en_US-ryan-medium`). Ouvir antes e escolher.
2. `TTSService` recebe o idioma (no construtor ou no `synthesize`) e usa o modelo dele. O `warmUp` continua igual.
3. Incluir a voz em inglês no `Dockerfile`, do mesmo jeito que a italiana, e documentar o download para `models/` no dev local.
4. Em `stt.ts`, ter um `TRANSCRIBE_SYSTEM` por idioma. O de inglês: aluno brasileiro aprendendo inglês, transcrever com ortografia padrão do inglês, palavras em português continuam em português, números por extenso, mesmas regras sobre a última fala do Tio Sam e sobre áudio sem voz.
5. `STTService.transcribe` recebe o idioma.
6. `routes/transcribe.ts` passa `req.language`. WhatsApp e verbo do dia passam o idioma do `langConfig` (ligação feita nas T10 e T11).

## Fora do escopo
- Mudar os modelos de STT do OpenRouter.

## Pronto quando
- `/chat` com `X-Language: en` devolve `donAudio` com voz masculina em inglês.
- `/transcribe` com `X-Language: en` transcreve corretamente uma frase falada em inglês.
- O italiano soa e transcreve igual a hoje.
- A imagem Docker sobe com as duas vozes.
