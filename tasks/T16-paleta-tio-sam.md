# T16 · `paleta-tio-sam`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Front | [T14](T14-idioma-e-persona-no-front.md), [T15](T15-tokens-de-cor-por-papel.md) | [T18](T18-textos-da-landing-e-vendas.md), [T19](T19-verbos-en-front.md), [T20](T20-claude-md-atualizado.md) |

## Objetivo
Aplicar a paleta do Tio Sam no tiosam: branco, vermelho e azul, com o **azul predominante**.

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
- Depois da T15, todas as cores de marca do `App.css` são tokens por papel em `:root`.
- Depois da T14, o `<html>` tem `data-lang="it"` ou `data-lang="en"`.
- O avatar do Tio Sam é um desenho com cartola listrada de vermelho e branco com faixa azul e estrelas, paletó azul-marinho, colete e gravata vermelhos e calça listrada.

## O que fazer
1. Criar o bloco `:root[data-lang="en"] { ... }` em `App.css`, redefinindo só os tokens de marca:

   | Papel | Don (`it`) | Tio Sam (`en`) |
   |---|---|---|
   | Predominante (botões, CTAs, header, faixas) | Vermelho | **Azul** |
   | Destaques de texto (`--accent`) | Verde | Vermelho |
   | Sucesso | Verde-claro | Azul-claro |
   | Faixa da bandeira (`--flag-1/2/3`) | Verde, branco e vermelho | Azul, branco e vermelho |
   | Base | Branco | Branco |

2. O azul vem do avatar (azul-marinho do paletó e da cartola), com uma versão mais viva para os botões. O vermelho do Tio Sam também vem do avatar.
3. Conferir o contraste do texto branco sobre o azul dos botões (WCAG AA, 4.5:1 para texto normal).
4. Navegar o tiosam inteiro e corrigir qualquer tom de verde ou do vermelho do Don que tenha sobrado.

## Fora do escopo
- Textos e imagens (T17, T18).

## Pronto quando
- No tiosam não aparece nenhum verde, e o azul domina botões, CTAs e header.
- O contraste dos botões passa no AA.
- O Don continua idêntico.
