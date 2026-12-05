# T20 · `claude-md-atualizado`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Docs | [T15](T15-tokens-de-cor-por-papel.md), [T16](T16-paleta-tio-sam.md) | [T21](T21-validacao-local.md) |

## Objetivo
Atualizar o `CLAUDE.md` para descrever os dois sites, sem contradizer o código novo.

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
Hoje o `CLAUDE.md` (raiz do repositório) diz:
- **Cores:** paleta só da bandeira da Itália; botões vermelhos (`--red-vivid`); na página de Verbos e em Configurar WhatsApp não pode haver botão, chip ou botão deslizante verde; na página de Verbos, destaques verdes (`--green-italia`); verde de fundo só para avisos de sucesso.
- **Marca:** `yourlesson` em minúsculas e preto, vindo de `COMPANY.brand`; "YourLesson IA" (`COMPANY.product`) nos textos corridos.
- **Cartão do verbo:** cache em `chatitalia-api/uploads/verb-cards/`; apagar ao mudar o visual.

## O que fazer
1. Seção "Cores":
   - duas paletas, por idioma (Don: vermelho, branco e verde; Tio Sam: branco, vermelho e azul, com azul predominante);
   - botões na cor predominante de cada site;
   - usar sempre os tokens por papel (`--primary`, `--accent`, `--success-*`, `--flag-*`), nunca cores soltas;
   - a regra de "nada verde em Verbos e Configurar WhatsApp" reescrita em termos de papel.
2. Nova seção curta "Idiomas":
   - idioma definido pelo hostname em `company.js` (`LANGUAGE` e `PERSONA`);
   - header `X-Language`;
   - dados do usuário por idioma em `langConfig`;
   - prompts em `prompts/it` e `prompts/en`;
   - certificações em `data/exams/<idioma>`;
   - front sem arquivos novos por idioma.
3. Seção do cartão do verbo: o cache é por idioma, e o print é tirado do `appUrl` do idioma.
4. Marca: `yourlesson` continua igual nos dois sites. A persona muda (Don Italiano / Tio Sam).

## Fora do escopo
- Mudar regras de tipografia ou layout.

## Pronto quando
- O `CLAUDE.md` descreve os dois sites e nenhuma regra dele contradiz o código depois das tarefas T14 a T19.
