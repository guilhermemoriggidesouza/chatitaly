# T17 · `persona-voz-e-avatar`

| Parte | Depende de | Desbloqueia |
|---|---|---|
| Front | [T14](T14-idioma-e-persona-no-front.md) | [T18](T18-textos-da-landing-e-vendas.md), [T21](T21-validacao-local.md) |

## Objetivo
Trocar a persona no front: o Tio Sam aparece, fala e ouve em inglês no tiosam.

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
- `chatitalia-front/src/components/DonItaliano.jsx`:
  - `DON_IMAGE_SRC = '/don-italiano.webp'`, alt "Don Italiano";
  - chama `voiceService.speakItalian(text, ...)`.
- `chatitalia-front/src/services/voiceService.js`:
  - `pickItalianVoice()` escolhe a melhor voz `it` (masculina primeiro);
  - `recognition.lang = 'it-IT'`;
  - `speakItalian` usa `utterance.lang = 'it-IT'`.
- Imagens do Don em `chatitalia-front/public/`: `don-italiano.webp`, `don-italiano.png` e `don-italiano-avatar.webp`. Ícones e marca: `favicon.*`, `apple-touch-icon.png`, `icons/icon-192.png`, `icons/icon-512.png`, `logo-yourlessonia*` e `manifest.webmanifest`.
- `stores/donStore.js` e outros pontos citam o Don.
- O usuário mandou o avatar do Tio Sam, mas o fundo tem o xadrez de "transparência" desenhado na própria imagem. É preciso um arquivo com fundo transparente de verdade.

## O que fazer
1. `DonItaliano.jsx`: imagem, alt e nome vêm da `PERSONA` (T14). Manter o nome do componente para não espalhar a mudança.
2. `voiceService.js`: generalizar `pickItalianVoice` e `speakItalian` para a voz da persona (`it-IT` ou `en-US`), mantendo a preferência por voz masculina. O reconhecimento usa o `lang` da persona.
3. Gerar `public/tio-sam.webp`, `public/tio-sam.png` e `public/tio-sam-avatar.webp` a partir do arquivo com fundo transparente, nos mesmos tamanhos e formatos dos arquivos do Don.
4. Conferir os outros pontos que mostram a imagem ou o nome do Don (`donStore`, tutorial, rotina, tela de lição) e usar a `PERSONA`.
5. Favicon, ícones do PWA e `manifest.webmanifest` continuam com a marca yourlesson nos dois sites (é a marca, não a persona).

### Bloqueio
A geração das imagens depende do arquivo do avatar com fundo transparente, que o usuário vai colocar em `chatitalia-front/public/tio-sam.png`. Até lá, dá para fazer o resto da tarefa apontando para esse caminho.

## Fora do escopo
- Textos das telas (T18).

## Pronto quando
- No tiosam aparece o Tio Sam em todos os lugares onde hoje aparece o Don.
- A voz do navegador fala em inglês, e o microfone reconhece inglês.
- O Don continua igual.
