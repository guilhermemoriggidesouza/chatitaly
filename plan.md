# Plano: Don Italiano + Tio Sam (italiano e inglês)

## Objetivo

Um só site e um só backend servindo dois idiomas:

- `donitaliano.yourlesson.online` → italiano, persona **Don Italiano**
- `tiosam.yourlesson.online` → inglês, persona **Tio Sam**

O idioma é definido pela URL quando a aplicação abre. Não haverá páginas nem sites duplicados.

O conteúdo de inglês (certificação equivalente ao CELI e o livro para gerar as lições) virá depois. Por enquanto, a estrutura fica preparada para recebê-lo.

---

## Front (`chatitalia-front`)

Nenhum arquivo novo.

- **Detecção do idioma** em `src/data/company.js`:
  - `LANGUAGE` vem de `window.location.hostname`. Se começar com `tiosam`, o idioma é `en`. Se não, é `it`.
  - Junto fica um objeto de persona por idioma: nome, avatar, voz (`it-IT` ou `en-US`) e textos de marca.
  - Em dev, `tiosam.localhost:5173` já funciona sem configuração.
- **Header `X-Language`** em todas as requisições de `src/infra/httpClient.js`, que é o ponto único de chamadas à API.
- **Persona e voz**:
  - `DonItaliano.jsx`: avatar e nome passam a vir da persona.
  - `voiceService.js`: o `lang` da síntese e do reconhecimento passa a vir da persona.
- **Textos de venda e funil**: passam a ler da persona. Os principais arquivos são `FunnelSections`, `SalesPage`, `data/funnel.js`, `data/whatsapp.js`, `WhatsAppTrial`, `YourTimePage` e `LandingPage`. Cerca de 40 arquivos citam italiano ou Don.
- **Título da aba**: trocado no boot. Limitação: o `index.html` é estático, então o preview do link do tiosam no WhatsApp e no Google continua com as meta tags OG em italiano.
- **Verbos**: o Tio Sam terá tudo o que o Don tem hoje em verbos (ver a seção "Verbos em inglês").
- **Visual por idioma**: as cores e a landing page mudam conforme o site, com o mesmo layout e os mesmos componentes (ver a seção "Cores e landing page por idioma").

---

## Cores e landing page por idioma

### Paletas
| | Don Italiano (`it`) | Tio Sam (`en`) |
|---|---|---|
| Inspiração | Bandeira da Itália | Bandeira dos EUA e o avatar do Tio Sam |
| Cores | Vermelho, branco e verde | Branco, vermelho e azul |
| Cor predominante | Vermelho (botões e CTAs) | **Azul** (botões, CTAs, header e faixas de destaque) |
| Destaques de texto | Verde | Vermelho |
| Faixa no topo da landing (`.lp::before`) | Verde, branco e vermelho | Azul, branco e vermelho |
| Avisos de sucesso | Verde-claro | Azul-claro |

O azul sai do avatar (azul-marinho do paletó e da cartola), com uma versão mais viva para os botões, mantendo contraste legível com texto branco.

### Como aplicar (front)
- No boot, junto com a detecção do idioma em `company.js`, o front marca `<html data-lang="it|en">`.
- Em `App.css`, os tokens de cor passam a ter nomes por **papel**, não por cor. Exemplos: `--primary` / `--primary-hover` (botões), `--accent` (destaques), `--primary-soft` (fundos suaves), `--success-*`, `--flag-1/2/3` (faixa da bandeira).
  - Em `:root` ficam os valores do Don, iguais aos de hoje.
  - Num bloco `:root[data-lang="en"]` ficam os valores do Tio Sam.
  - Hoje os nomes são `--red-vivid`, `--green-italia` etc. (cerca de 250 usos). Um botão azul num token chamado `--red-vivid` confundiria quem editar depois, por isso a troca de nomes.
- **Cores soltas em `App.css`**: há cerca de 40 cores fora dos tokens que puxam para vermelho ou verde. Exemplos: `rgba(255, 93, 93, …)` em bordas, `#287044`, `#fff1f1`, `#f39191`, `#b52626`. Elas viram tokens. Sem isso, o tiosam ficaria com restos de vermelho e verde do Don.
- O comentário de paleta no topo de `App.css` e o da seção da landing passam a descrever as duas paletas.

### Landing page (`/`)
- Cores: pela paleta acima, com o azul predominante no tiosam.
- Faixa da bandeira no topo, conforme o idioma.
- Imagem e nome da persona: Don ou Tio Sam.
- Textos: italiano → inglês. Isso inclui título, subtítulos, frases de venda, depoimentos, FAQ, emojis de bandeira (🇮🇹 → 🇺🇸) e os exemplos de conversa do WhatsApp (`FunnelSections`, `data/funnel.js`, `data/whatsapp.js`, `data/testimonials.js`, `WhatsAppShowcase`, `LandingPage`, `LandingHeader`).
- O mesmo vale para a página de venda do WhatsApp (`SalesPage`, `WhatsAppTrial`) e a de entrada (`StartPage`).

### CLAUDE.md
Atualizar a seção "Cores":
- duas paletas, por idioma;
- os botões seguem a cor predominante de cada site (vermelho no Don, azul no Tio Sam);
- usar sempre os tokens por papel.

---

## Verbos em inglês

O Tio Sam reproduz tudo o que o Don tem hoje em verbos:
- página de conjugação (`/verbs`), com regulares e irregulares;
- guia dos tempos (`TenseGuideModal`);
- cartão do verbo (`/verbs/card`), cujo print vai no WhatsApp;
- verbo do dia no WhatsApp, com as frases de exemplo e o áudio;
- etapas de verbos da rotina (`verbRegular`, `verbIrregular` e `verbsSpeaking`).

### Backend
- **Coleção `verbs`**: ganha `language: 'it' | 'en'`. Os verbos atuais viram `it` pelo script 1.
- **Modelo do verbo** (`infra/models/verb.ts`): os campos que só existem no italiano ficam só no `it`, e o `en` ganha os seus.
  - Só no `it`: `auxiliary`, `isc` e as formas irregulares italianas.
  - No `en`, para os irregulares: `past` e `participle` (ex.: go / went / gone). Para casos especiais, formas extras, como `be` (am/is/are, was/were).
  - Comuns aos dois: `infinitive`, `translation`, `order`, `irregular` e `examples`.
- **Seeds de inglês**: verbos mais usados com tradução em português, regulares e irregulares, na mesma ordem de frequência usada no italiano. Entram com `seed-verbs` passando o idioma.
- **Rotas**:
  - `GET /verbs` e `GET /verbs/:infinitive` filtram pelo idioma da requisição.
  - Isso é necessário porque o mesmo infinitivo existe nos dois idiomas, por exemplo `dare` (dar, em italiano) e `dare` (ousar, em inglês).
- **Frases de exemplo** (`prompts/en/verb-examples.ts`): uma frase por tempo do cartão em inglês, com tradução em português.
- **Verbo do dia**: usa os verbos do idioma e o `whatsReadVerbs` do `langConfig` daquele idioma.
- **Cache do print do cartão** (`uploads/verb-cards/`): o nome do arquivo passa a incluir o idioma, para `dare` em italiano não reaproveitar o print de `dare` em inglês. O print é tirado do `appUrl` do idioma.

### Tempos do cartão em inglês (proposta)
| Italiano (hoje) | Inglês |
|---|---|
| Presente | Present simple (I work / she works) |
| Passato prossimo | Past simple (I worked / I went) |
| Imperfetto | Present perfect (I have worked) |
| Futuro | Future with will (I will work) |
| Condizionale | Conditional with would (I would work) |
| Imperativo | Imperative (Work!) |

A página de conjugação também mostra os tempos contínuos (I am working, I was working) e o gerúndio (-ing), que são centrais no inglês.

### Front
Sem arquivos novos: a versão em inglês fica nos mesmos arquivos, escolhida pelo idioma.
- **`conjugator.js`**: conjugação em inglês por regra, além da italiana.
  - Regras: 3ª pessoa com -s / -es / -ies; passado e particípio com -ed, incluindo a dobra de consoante (stop → stopped), o -y que vira -ied (try → tried) e o -e mudo (like → liked); gerúndio com -ing.
  - Os irregulares usam `past` e `participle` vindos da API.
- **`tenseGuide.js`**: guia dos tempos do inglês, com explicação em português e exemplos.
- **`VerbsPage` e `VerbCardPage`**: mesmos layouts. Nomes dos tempos, pronomes (I, you, he/she/it, we, you, they) e exemplos vêm do idioma.
- **Cores**: no Don, os destaques (nomes dos tempos e parte conjugada) seguem verdes. No Tio Sam, seguem o destaque da paleta dele.

---

## Backend (`chatitalia-api`)

### Idioma na requisição
- Um middleware lê `X-Language` e preenche `req.language`. O valor padrão é `it`.
- `language` entra no `ContextState` (`graphs/schemas.ts`). Os nodes do grafo escolhem o prompt por `state.current.language`.

### Prompts
```
src/prompts/
  it/   ← os 13 arquivos atuais
  en/   ← cópias adaptadas
  index.ts  ← escolhe o conjunto pelo idioma
```
As cópias em inglês trocam:
- a persona: Tio Sam;
- o aluno: brasileiro aprendendo inglês;
- os exemplos de erros típicos de brasileiros em inglês;
- os tempos verbais e a gramática por nível (`level-complexity`);
- o padrão de correção e o idioma das explicações (`language-mix`);
- a geração de lição, os temas e o sumário do livro.

Os arquivos que usam os prompts hoje:
- nodes: `answer`, `conversational`, `error`, `plain`, `route`;
- `routes/chat.ts`, `routes/pdf.ts`, `routes/whatsapp-webhook.ts`;
- `queue/workers/lesson-processor.ts`, `scripts/regenerate-themes.ts`;
- `services/lesson-generator.ts`, `services/whatsapp-schedule.ts`.

### Referência da certificação
```
src/data/exams/
  it/   ← o CELI atual (a1, a2, b1, b2)
  en/   ← mesmo tipo, níveis vazios, a preencher com a certificação de inglês
```
- `getExamReference(language, level)` substitui `getCeliReference`.
- Os prompts já funcionam sem referência: quando não há certificação cadastrada, usam a régua genérica por faixa.

### Livros, lições e verbos
- `books` e `verbs` ganham `language: 'it' | 'en'`. A lição herda o idioma do livro. Detalhes dos verbos em "Verbos em inglês".
- `orderedBooks(language)`: o nível (A1, A2, …) é contado pela ordem de criação **dentro de cada idioma**.
- O processamento do PDF (`/pdf/process`) recebe o idioma do livro e usa os prompts daquele idioma.

### Voz
- **TTS (Piper)**: voz escolhida pelo idioma. Hoje é `it_IT-riccardo`. Para o inglês, uma voz masculina, por exemplo `en_US-ryan`.
- **STT**: prompt de transcrição por idioma. Hoje o de `infra/stt.ts` está em italiano.

### WhatsApp, push e rotina
Esses fluxos rodam sem o front, então usam o idioma salvo no `langConfig` do usuário.
- Os textos fixos passam a depender do idioma: trial, verbo do dia, pergunta do dia, teste de envio e push.
- `appUrl` passa a ser um por idioma. Ele é usado nos links e no print do cartão do verbo.

---

## Usuário: `langConfig`

```js
{
  userId, email, name, ...
  // campos antigos: continuam até o script de limpeza
  level, bookId, lessons, whatsConfig, routine, whatsReadVerbs,
  routineToday, routineDays, routineLastNotified, whatsLastSent, whatsTestAt,
  premium, premiumEnabledAt, premiumCancelRequest,

  langConfig: [
    {
      language: 'it',
      level, bookId, lessons, whatsConfig, routine, whatsReadVerbs,
      routineToday, routineDays, routineLastNotified, whatsLastSent, whatsTestAt,
      premium, premiumEnabledAt, premiumCancelRequest
    },
    { language: 'en', /* mesmos campos */ }
  ]
}
```

- Cada idioma tem seu livro, nível, lições e progresso. Exemplo: 100 lições de italiano (A1 a B2) e 100 de inglês no mesmo usuário. No Don ele vê só as de italiano, separadas por nível. No Tio Sam, só as de inglês.
- `getLangConfig(user, language)` devolve o item do idioma. Usuário ainda sem `langConfig` tem o `it` montado a partir dos campos antigos.
- **Primeiro acesso no tiosam**: se não houver item `en`, o backend cria um com o 1º livro de inglês e as lições dele, no nível A1. Se ainda não houver livro de inglês cadastrado, a lista vem vazia, sem erro.
- **Trocar de livro** (`POST /user/:id/book`) muda só o item do idioma daquele livro.
- **WhatsApp com um número só**: o Tio Sam usa o mesmo número (mesma sessão do WAHA) do Don.
  - Um celular só pode estar no `whatsConfig` de um idioma. Se o aluno tentar salvar no tiosam um celular que já está no Don (ou vice-versa), recebe o erro de "número já cadastrado" (409).
  - O webhook procura o celular em `langConfig.whatsConfig.phone`. O idioma do item encontrado decide se quem responde é o Don ou o Tio Sam, com os prompts, a voz e a transcrição daquele idioma.
  - Se um dia houver um número só do Tio Sam, basta escolher a sessão do WAHA pelo idioma e liberar o mesmo celular nos dois.
- `routineToday`, `routineDays`, `routineLastNotified`, `whatsLastSent` e `whatsTestAt` também ficam dentro do `langConfig`, porque acompanham a rotina e o WhatsApp de cada idioma. Assim, concluir a rotina do italiano não marca a do inglês como feita. Ficam no topo do usuário só os dados da conta: `userId`, `email`, `name`, `tutorialSeenAt`, `lastActiveAt`, `pushSubscriptions` e `inactivityPushAt`.

### Premium: separado no modelo, liberado nos dois por enquanto
- **Modelo**: `premium`, `premiumEnabledAt` e `premiumCancelRequest` ficam dentro de cada item do `langConfig`. Cada idioma pode ter preço e assinatura próprios no futuro.
- **Regra atual**: assinar libera **todos** os idiomas.
  - Ao ativar o premium (`POST /user/:id/premium`), o backend marca `premium: true` em todos os itens do `langConfig`.
  - Um item criado depois, por exemplo o `en` no primeiro acesso ao tiosam, nasce com o premium dos outros itens.
- **Um lugar só para a regra**: uma função como `premiumLanguagesFor(language)`, que hoje devolve todos os idiomas. Para cobrar por produto depois, basta ela devolver só o idioma assinado. As rotas não mudam.
- **Checagem de acesso**: todos os pontos que hoje leem `user.premium` passam a ler `langConfig[idioma].premium`. São eles:
  - `middleware/lesson-access.ts`;
  - `routes/user.ts`, `routes/verb.ts`, `routes/routine.ts`, `routes/whatsapp.ts`, `routes/whatsapp-webhook.ts`;
  - `services/routine.ts`, `services/theme-selector.ts`.
- **Cancelamento**: o pedido é gravado no item do idioma em que foi feito. A mensagem para o admin diz o idioma. Enquanto a assinatura for única, o admin tira o premium de todos os itens.
- **Retrocompatibilidade**: o `premium` do topo continua sendo gravado junto (escrita dupla), para a versão antiga seguir liberando quem assinou.

Pontos do código que hoje leem `user.level`, `user.bookId` ou `user.lessons`:
- `routes/user.ts`, `routes/chat.ts`, `routes/whatsapp-webhook.ts`;
- `services/routine.ts`, `services/theme-selector.ts`, `services/advance-theme.ts`;
- `services/whatsapp-schedule.ts`, `services/whatsapp-trial.ts`.

### Retrocompatibilidade: escrita dupla
Enquanto os campos antigos existirem, o código novo grava **nos dois lugares** quando o idioma é `it`: em `langConfig[it]` e nos campos antigos. Assim, se a versão antiga voltar num rollback, ela encontra os dados em dia. O `en` grava só no `langConfig`.

A escrita dupla sai junto com a limpeza dos campos antigos.

---

## Scripts (`src/scripts/`, via `npm run`)

1. **`migrate-lang-config`** (adiciona campos)
   - Para cada usuário sem `langConfig`, copia os campos antigos (inclusive `premium`, `premiumEnabledAt` e `premiumCancelRequest`) para `langConfig: [{ language: 'it', ... }]`. Não apaga nada.
   - Marca `language: 'it'` em `books` e `verbs` que ainda não têm idioma.
   - Pode rodar várias vezes sem duplicar. Tem `--dry-run`.
2. **`cleanup-legacy-user-fields`** (remove campos)
   - Faz `$unset` dos campos antigos do usuário: `level`, `bookId`, `lessons`, `whatsConfig`, `routine`, `whatsReadVerbs`, `routineToday`, `routineDays`, `routineLastNotified`, `whatsLastSent`, `whatsTestAt`, `premium`, `premiumEnabledAt` e `premiumCancelRequest`.
   - Só age em quem já tem `langConfig[it]`. Tem `--dry-run`.

---

## Branch, deploy e rollback

- Todo o trabalho fica na branch `feat/multi-language`.
- **Subir**: merge na `main` como um único commit (squash) e deploy.
- **Rollback**: `git revert <commit>` na `main` e deploy. Os campos antigos continuam válidos por causa da escrita dupla.
- **Limpeza**: PR separado, só depois de validar. Ele roda o script 2 e retira a escrita dupla. Depois dele, não há mais rollback para a versão antiga.

### Ordem
1. **Local**:
   1. Rodar o script 1.
   2. Testar o Don e o Tio Sam (`tiosam.localhost`).
   3. Validar.
   4. Rodar o script 2.
2. **Prod**:
   1. Rodar o script 1 em todos os usuários.
   2. Fazer merge da branch e deploy.
   3. Validar.
   4. Rodar o script 2 e subir o PR de limpeza.

### Ordem de implementação
1. Backend:
   1. Script 1, `getLangConfig` e escrita dupla.
   2. Middleware `X-Language`, `prompts/it` e `prompts/en`, `data/exams`, `language` nos livros e verbos.
   3. TTS e STT por idioma.
   4. Textos de WhatsApp e push por idioma.
   5. Premium por idioma (com a regra de liberar todos).
   6. Verbos em inglês: modelo, seeds, rotas por idioma, frases de exemplo e cache do cartão.
2. Front:
   1. Detecção do idioma e persona em `company.js`.
   2. Header no `httpClient`.
   3. Textos, voz e avatar.
   4. Verbos em inglês: `conjugator.js`, `tenseGuide.js`, `VerbsPage` e `VerbCardPage`.
   5. Tokens de cor por papel, paleta do tiosam e landing page por idioma.
3. Script 2 e limpeza, em PR separado.

---

## Decisões tomadas
- Visual: o Don continua vermelho, branco e verde. O Tio Sam usa branco, vermelho e azul, com o **azul predominante**. A landing page também muda por idioma (cores, persona e textos). Avatar do Tio Sam já definido: falta o arquivo com fundo transparente.
- `routineToday`, `routineDays`, `routineLastNotified`, `whatsLastSent` e `whatsTestAt` ficam dentro do `langConfig` (entram nos dois scripts e na escrita dupla).
- WhatsApp: um número só para os dois idiomas. Cada celular fica em um idioma.
- Premium: modelado por idioma dentro do `langConfig`. Por enquanto, assinar libera os dois sites.
- Verbos: o Tio Sam reproduz tudo o que o Don tem em verbos (página, guia, cartão, verbo do dia e rotina).

## Conteúdo que o usuário vai trazer
- Certificação de inglês equivalente ao CELI, para `data/exams/en/`.
- Livro de inglês, para gerar as lições (upload com `language: 'en'`).
- Arquivo do avatar do Tio Sam com fundo transparente, em `chatitalia-front/public/`.
