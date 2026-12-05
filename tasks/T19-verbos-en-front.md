# T19 · `verbos-en-front`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Front | [T12](T12-verbos-en-backend.md), [T14](T14-idioma-e-persona-no-front.md), [T16](T16-paleta-tio-sam.md) | [T21](T21-validacao-local.md) |

## Objetivo
Reproduzir no tiosam tudo o que o Don tem em verbos no front: página de conjugação, guia dos tempos, cartão do verbo e etapas de verbos da rotina.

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
- `services/conjugator.js` (326 linhas):
  - conjugador de verbos regulares italianos (radical + terminação por regra);
  - nomes de modos e tempos em português (`label`), nome italiano em `original`;
  - pronomes e formas em italiano;
  - os irregulares usam `forms` vindos da API.
- `services/tenseGuide.js` (166 linhas) e `components/TenseGuideModal.jsx`: guia dos tempos com explicação em português e exemplos `{ it, pt }`.
- `pages/VerbsPage.jsx` (293 linhas):
  - lista de verbos (premium), busca e conjugação;
  - `verbs-tense-original` com `lang="it"`;
  - nomes dos tempos e a parte conjugada em verde (CLAUDE.md).
- `pages/VerbCardPage.jsx` (183 linhas): cartão `/verbs/card?verb=...`, público, usado no print do WhatsApp.
- `components/RoutinePlayer.jsx`: telas `verbRegular`, `verbIrregular` e `verbsSpeaking`. `services/conversation.js` monta a prática de verbos com `example.italian`.
- Depois da T12, a API devolve no `en`: `infinitive`, `translation`, `irregular`, `past` e `participle` (e formas especiais como `be`).

## O que fazer
1. `conjugator.js`: acrescentar a conjugação em inglês por regra, escolhida por `LANGUAGE`, com a mesma interface de saída que as telas já usam (modos, tempos, `label` em português, `original` em inglês, pessoas e formas).
   - **Pessoas:** I, you, he/she/it, we, you, they.
   - **3ª pessoa do present simple:** +s; +es depois de s, sh, ch, x, z, o; consoante + y → -ies.
   - **Passado e particípio regulares:** +ed; -e mudo → +d; consoante + y → -ied; dobra da consoante final em sílaba tônica CVC (stop → stopped, plan → planned).
   - **Gerúndio:** +ing; -e mudo cai (make → making); dobra CVC (run → running); -ie → -ying.
   - **Irregulares:** usar `past` e `participle` da API; `be` e `have` com as formas próprias.
   - **Tempos:** present simple, present continuous, past simple, past continuous, present perfect, future (will), going to, conditional (would) e imperative.
2. `tenseGuide.js` e `TenseGuideModal`: guia dos tempos do inglês com explicação em português e exemplos `{ en, pt }`, escolhido pelo idioma.
3. `VerbsPage` e `VerbCardPage`: mesmos layouts; tempos, pronomes, exemplos e o atributo `lang` pelo idioma. O cartão do inglês mostra os 6 tempos definidos na T12. A página mostra também os contínuos.
4. Destaques: no Don, os nomes dos tempos e a parte conjugada seguem verdes; no Tio Sam, usam o `--accent` da paleta dele (T16).
5. `RoutinePlayer` e `conversation.js`: verbos e exemplos do idioma, com os nomes de campo definidos na T12.

## Fora do escopo
- Seeds e rotas (T12).

## Pronto quando
- No tiosam, a página de verbos, o guia, o cartão e as etapas de verbos da rotina funcionam como no Don, com verbos de inglês corretos.
- Conferir à mão: work, study, stop, try, make, run, lie, be, have, go.
- O Don segue idêntico.
- O print do cartão em inglês, tirado pelo backend, sai correto.
