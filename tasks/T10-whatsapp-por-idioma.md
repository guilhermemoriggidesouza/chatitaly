# T10 · `whatsapp-por-idioma`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Backend | [T03](T03-lang-config-no-usuario.md), [T05](T05-premium-por-idioma.md), [T08](T08-grafo-e-chat-por-idioma.md), [T09](T09-voz-por-idioma.md) | [T11](T11-rotina-e-push-por-idioma.md), [T21](T21-validacao-local.md) |

## Objetivo
Fazer o WhatsApp funcionar nos dois idiomas com **um número só**: o idioma em que o celular do aluno está cadastrado decide se quem responde é o Don ou o Tio Sam.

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
- Um único número logado no WAHA (`config.waha.session`).
- `routes/whatsapp-webhook.ts`:
  - acha o aluno por `{ 'whatsConfig.phone': { $in: phoneVariants(phone) } }` (linha ~55);
  - sem aluno, procura um trial;
  - `replyWithDon` transcreve o áudio (`STTService`), roda o grafo com `current: { userId, level, studentName, inputMode }` e responde com texto e áudio;
  - o histórico do dia vem de `services/whatsapp-conversation.ts` (`getConversationHistory`, `appendToConversation`), por `userId` e `dateKey`.
- `routes/whatsapp.ts`:
  - `GET /config`, `PUT /config` e `POST /config/test`;
  - o `PUT` recusa com 409 se o celular já estiver em outro usuário (`'whatsConfig.phone'`, linha ~143);
  - o texto do teste está fixo: "Tudo certo: é por aqui que o Don Italiano vai falar com você. Ciao! 🇮🇹".
- `services/whatsapp-trial.ts`: teste de 1 dia sem conta, com textos fixos ("Ciao, ${name}! 🇮🇹 Eu sou o *Don Italiano*.", "Seu dia com o Don Italiano terminou.", "Para provar o Don Italiano por 1 dia..."). O webhook reconhece a frase "provar o don". `routes/trial.ts` cadastra o trial.
- `services/whatsapp-schedule.ts`:
  - verbo do dia com o print do cartão, as frases e o áudio;
  - pergunta do dia, com textos fixos ("Agora é a sua vez: escreva frases com *X* que o Don corrige.", "Responda por texto ou áudio que o Don corrige.").
- `config/index.ts:134`: `appUrl: process.env.APP_URL || 'https://donitaliano.yourlesson.online'`. Usado em links (`/verbs/card`, `/lesson-time`, `/rotina`, `/don-no-whatsapp`) e no print do cartão.

## O que fazer
1. **Busca do aluno pelo celular.** No webhook, procurar em `langConfig.whatsConfig.phone`. Usuário não migrado continua sendo achado pelo `whatsConfig.phone` do topo, contando como `it`.
2. **Idioma da conversa.** O item do `langConfig` onde o celular está define o idioma. `replyWithDon` passa a receber o idioma e o repassa ao grafo (`current.language`), ao STT e ao TTS. O nível vem desse item.
3. **Celular único entre idiomas.** O `PUT /whatsapp/config` recusa com 409 se o celular estiver em **qualquer** item do `langConfig` de qualquer usuário, inclusive em outro idioma do próprio aluno. A mensagem de erro no front deve explicar que o número já está no outro curso (combinar com a T18).
4. **Configuração por idioma.** `GET/PUT /whatsapp/config` e `POST /config/test` leem e gravam no item de `req.language` (escrita dupla no `it`). O limite de 1 teste por minuto usa o `whatsTestAt` do item.
5. **Textos por idioma.** Teste de envio, trial, verbo do dia, pergunta do dia e link de cadastro: versão do Don (como hoje) e do Tio Sam (🇺🇸, "Tio Sam", inglês no lugar de italiano). Centralizar os textos de cada idioma num só lugar do backend.
6. **`appUrl` por idioma.** Mapa no config: `it` → `APP_URL` (como hoje), `en` → `APP_URL_EN` ou `https://tiosam.yourlesson.online`. Trocar todos os usos.
7. **Trial com idioma.** O `POST /trial` grava `language: req.language` no trial. O webhook usa o idioma do trial. A frase-gatilho e o link de cadastro passam a existir nos dois idiomas.
8. **Histórico.** A conversa do WhatsApp (`whatsapp_conversations`) passa a guardar o idioma, para o histórico de um curso não entrar no outro se o aluno mudar o celular de idioma.

## Fora do escopo
- Agendamento e rotina (T11).
- Um segundo número do WhatsApp para o Tio Sam.

## Pronto quando
- Aluno com celular no `langConfig[en]` conversa com o Tio Sam (texto e áudio, em inglês).
- Aluno com celular no `it` conversa com o Don como hoje.
- Ambos usam o mesmo número.
- Tentar cadastrar no tiosam um celular já usado no Don retorna 409.
- O trial do tiosam é do Tio Sam do começo ao fim.
