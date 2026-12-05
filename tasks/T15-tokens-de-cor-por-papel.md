# T15 · `tokens-de-cor-por-papel`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Front | nenhuma | [T16](T16-paleta-tio-sam.md), [T20](T20-claude-md-atualizado.md) |

## Objetivo
Preparar o CSS para ter duas paletas: renomear os tokens de cor por **papel** (não por cor) e acabar com as cores de marca soltas. O Don fica visualmente idêntico.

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
- `chatitalia-front/src/App.css`, `:root` (linhas ~8-33):
  - `--red-vivid` `#ff5d5d` e `--red-vivid-hover` `#ff4848` (botões);
  - `--red-soft`, `--red-soft-2`, `--red-lesson`, `--red-lesson-text`;
  - `--shadow-red`, `--shadow-red-soft`;
  - `--green-italia` `#009246`, `--green-italia-hover`, `--green-italia-soft`;
  - `--surface-soft` `#fff4f4`, além dos neutros (`--bg`, `--surface`, `--text`, `--muted`...).
- Usos aproximados: `--red-vivid` 102, `--red-lesson-text` 50, `--green-italia` 30, `--red-lesson` 18, `--red-vivid-hover` 15, `--green-italia-hover` 12, `--green-italia-soft` 11, `--red-soft` 8.
- Cerca de 40 cores soltas puxando para vermelho ou verde. Exemplos:
  - `rgba(255, 93, 93, 0.14…0.45)` em bordas;
  - `#287044` e `#21633b` (verde de sucesso), `rgba(40, 112, 68, 0.22)`;
  - `#fff1f1`, `#fff2f2`, `#fffafa`, `#f39191`, `#b52626`, `#5e4a4a`, `rgba(45, 21, 21, 0.12)`, `rgba(255, 250, 250, 0.92)`.
- Faixa da bandeira na landing (`.lp::before`, linha ~1943): gradiente `var(--green-italia)` / `#ffffff` / `var(--red-vivid)`.
- Comentários de paleta no topo do arquivo e na seção da landing (linha ~1928) falam só da Itália.
- O `CLAUDE.md` fixa: botões vermelhos; na página de Verbos, destaques verdes; verde de fundo só para avisos de sucesso.

## O que fazer
1. Definir os tokens por papel em `:root`, com os **valores atuais do Don**. Sugestão de nomes:
   - `--primary`, `--primary-hover`, `--primary-soft`, `--primary-soft-2`, `--primary-shadow`, `--primary-shadow-soft`, `--primary-border` (variações de `rgba(255, 93, 93, x)`);
   - `--primary-tint` (fundos `#fff1f1`/`#fff4f4`) e `--primary-text` (o atual `--red-lesson-text`);
   - `--accent`, `--accent-hover`, `--accent-soft` (o atual verde de destaque);
   - `--success`, `--success-hover`, `--success-soft`, `--success-border`;
   - `--flag-1`, `--flag-2`, `--flag-3`.
2. Trocar todos os usos dos tokens antigos pelos novos, sem mudar o resultado visual.
3. Trocar as cores soltas de marca por tokens. Neutros (preto, cinza, branco, sombras pretas) podem ficar como estão.
4. Conferir também cores escritas em JSX (`style={{...}}`, props como `color="var(--green-italia)"` em `LoadingSpinner` dentro de `VerbsPage` e `VerbCardPage`).
5. Atualizar os comentários de paleta para explicar os papéis e que cada idioma tem a sua paleta.

## Fora do escopo
- Valores do Tio Sam (T16).

## Pronto quando
- O Don fica visualmente idêntico ao de hoje: comparar landing, navbar, lições, chat, verbos, cartão, WhatsApp, rotina e planos, no celular (390px) e no desktop.
- `grep` em `App.css` e nos `.jsx` não encontra mais `--red-vivid`, `--green-italia` nem cores de marca soltas.
