# T18 · `textos-da-landing-e-vendas`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Front | [T14](T14-idioma-e-persona-no-front.md), [T16](T16-paleta-tio-sam.md), [T17](T17-persona-voz-e-avatar.md) | [T21](T21-validacao-local.md) |

## Objetivo
Trocar todos os textos que falam de italiano ou do Don pela versão do idioma: no tiosam, a landing, as páginas de venda e as demais telas falam de inglês e do Tio Sam.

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
Arquivos com menções a italiano, Don ou 🇮🇹 (quantidade aproximada):
- `components/FunnelSections.jsx` (17), `components/DonItaliano.jsx` (12);
- `pages/SalesPage.jsx` (11), `data/whatsapp.js` (11), `data/funnel.js` (11), `components/WhatsAppTrial.jsx` (11);
- `pages/YourTimePage.jsx` (10), `components/PushInvite.jsx` (8), `pages/LandingPage.jsx` (7), `App.jsx` (7);
- `pages/AboutPage.jsx` (6), `pages/TermsPage.jsx` (5), `components/WhatsAppShowcase.jsx` (5);
- `pages/StartPage.jsx`, `pages/PrivacyPage.jsx` (4 cada);
- `pages/RoutinePage.jsx`, `pages/EnablePremiumPage.jsx`, `data/testimonials.js` (3 cada);
- `services/routine.js`, `services/conversation.js`, `data/plans.js`, `components/RoutineSettings.jsx`, `components/RoutinePlayer.jsx`, `components/LessonTutorial.jsx` (2 cada);
- `stores/donStore.js`, `stores/achievementStore.js`, `pages/UploadPdfPage.jsx`, `pages/PlansPage.jsx`, `pages/LoginPage.jsx`, `pages/LessonTimePage.jsx`, `pages/CancelSubscriptionPage.jsx`, `data/company.js`, `components/SiteFooter.jsx`, `components/LandingHeader.jsx` (1 cada).

Telas de verbos ficam para a T19.

Outros pontos:
- A rota `/don-no-whatsapp` (página de venda) tem o nome do Don no caminho.
- Os exemplos de conversa do WhatsApp na landing (`data/whatsapp.js`, `WhatsAppShowcase`) estão em italiano.

## O que fazer
1. Em cada arquivo listado, trocar textos fixos por textos do idioma. Para textos com só o nome trocando, usar a `PERSONA` (nome, idioma, bandeira). Para blocos inteiros (funil, depoimentos, FAQ, exemplos de conversa, planos), ter a versão `it` e a `en` no próprio arquivo de dados, escolhida por `LANGUAGE`.
2. Exemplos de conversa do WhatsApp no tiosam: o aluno escreve em inglês com erros típicos de brasileiro, e o Tio Sam corrige no padrão real do produto (explicação em português no A1/A2).
3. Depoimentos do tiosam: não inventar depoimentos de pessoas reais. Esconder a seção no `en` até existirem depoimentos verdadeiros, ou usar um texto sem atribuição a pessoas; confirmar com o usuário.
4. Rota da página de venda: manter `/don-no-whatsapp` funcionando (links já enviados) e criar o caminho do Tio Sam (ex.: `/tio-sam-no-whatsapp`), apontando para a mesma página. O backend usa esse caminho no link do trial (T10).
5. Termos e privacidade: o produto continua "YourLesson IA". Trocar só as menções ao italiano e ao Don.
6. Mensagens de erro que dependem do idioma, como o 409 de celular já cadastrado no outro curso (T10).

## Fora do escopo
- Meta tags OG do `index.html` (limitação conhecida, ver T14).
- Telas de verbos (T19).

## Pronto quando
- Navegando por todo o tiosam (logado e deslogado) não aparece "Don", "italiano", "Itália" nem 🇮🇹.
- Navegando pelo Don, todos os textos são os de hoje.
