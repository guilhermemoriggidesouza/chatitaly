# T14 · `idioma-e-persona-no-front`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Front | [T01](T01-branch-e-base-de-idioma.md) | [T16](T16-paleta-tio-sam.md), [T17](T17-persona-voz-e-avatar.md), [T18](T18-textos-da-landing-e-vendas.md), [T19](T19-verbos-en-front.md) |

## Objetivo
Fazer o front descobrir o idioma pelo endereço quando abre, expor a persona do idioma para as telas e mandar o idioma em todas as chamadas à API.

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
- `chatitalia-front/src/data/company.js`:
  - `COMPANY` com `product` ('YourLesson IA'), `brand` ('yourlesson'), `pitch` (fala em italiano), `legalName`, `document`, `contactEmail`, `forum` e `lastUpdated`;
  - exporta `fill`.
- `chatitalia-front/src/main.jsx`: `ClerkProvider` com `ptBR` e `afterSignOutUrl="/your-time"`.
- `chatitalia-front/src/infra/httpClient.js`:
  - todas as chamadas à API;
  - `authHeaders(extra)` monta o `Authorization`;
  - chamadas públicas (`generatePresignedUrl`, `processPdf`, `processRag`, `getPushPublicKey`, `startWhatsTrial`, `getVerb`) montam headers à mão.
- `chatitalia-front/index.html`:
  - `<html lang="pt-BR">`, `<title>yourlesson | Rotina diária de italiano</title>`;
  - meta description e OG em italiano;
  - `og:url` `https://donitaliano.yourlesson.online/`.
- `vercel.json` reescreve tudo para `/index.html`. Um só deploy pode responder pelos dois domínios.

## O que fazer
1. Em `company.js`, exportar `LANGUAGE`, calculado de `window.location.hostname`: começa com `tiosam` → `'en'`; qualquer outro → `'it'`. Em dev, `tiosam.localhost:5173` resolve para `en` sem configuração.
2. Em `company.js`, exportar `PERSONA`, escolhida pelo idioma, com: nome ("Don Italiano" / "Tio Sam"), nome do idioma em português ("italiano" / "inglês"), avatar, avatar pequeno, voz (`it-IT` / `en-US`), emoji da bandeira (🇮🇹 / 🇺🇸) e o `pitch`. `COMPANY.brand` e `COMPANY.product` continuam iguais nos dois sites.
3. No boot (`main.jsx`):
   - `document.documentElement.dataset.lang = LANGUAGE`;
   - título da aba pelo idioma ("yourlesson | Rotina diária de inglês" no tiosam).
4. Em `httpClient.js`, todas as requisições levam `X-Language: LANGUAGE`, inclusive as públicas. Fazer isso num ponto só (ex.: dentro de `authHeaders` e de um helper para as públicas).
5. A localização do Clerk continua `ptBR` nos dois sites.

### Limitação conhecida
O `index.html` é estático. O preview do link do tiosam no WhatsApp e no Google continua com as meta tags OG em italiano. Não resolver nesta tarefa; registrar como sugestão à parte se necessário.

## Fora do escopo
- Trocar textos e imagens das telas (T17, T18).
- Cores (T15, T16).

## Pronto quando
- `localhost:5173` abre com `data-lang="it"` e `tiosam.localhost:5173` com `data-lang="en"`.
- No DevTools, todas as requisições à API levam `X-Language` com o idioma certo.
- O título da aba muda conforme o site.
