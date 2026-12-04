export type ConversationThemeSeed = {
  themeId: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  title: string;
  titleIt: string;
  description: string;
};

const describe = (goal: string, vocabulary: string, grammar: string, questions: string[]) =>
  [
    `Objetivo: ${goal}`,
    `Vocabulário: ${vocabulary}`,
    `Gramática-alvo: ${grammar}`,
    `Perguntas para conversar: ${questions.join(' / ')}`,
  ].join('\n');

export const CONVERSATION_THEMES_SEED: ConversationThemeSeed[] = [
  {
    themeId: 'a1-presentarsi', level: 'A1', title: 'Apresentar-se', titleIt: 'Presentarsi',
    description: describe(
      'dizer nome, idade, de onde é, onde mora e o que faz.',
      'mi chiamo, ho ... anni, sono di, abito a, lavoro come, studio, piacere.',
      'presente de essere, avere, chiamarsi; artigo indefinido.',
      ['Come ti chiami?', 'Di dove sei?', 'Quanti anni hai?', 'Che lavoro fai?'],
    ),
  },
  {
    themeId: 'a1-famiglia', level: 'A1', title: 'A família', titleIt: 'La famiglia',
    description: describe(
      'falar das pessoas da família e descrevê-las de forma simples.',
      'madre, padre, fratello, sorella, marito, moglie, figlio, figlia, nonno, nonna, alto, simpatico.',
      'possessivos (mio, mia, miei, mie) e a regra sem artigo com parentes no singular.',
      ['Quante persone ci sono nella tua famiglia?', 'Come si chiama tua madre?', 'Hai fratelli o sorelle?'],
    ),
  },
  {
    themeId: 'a1-casa', level: 'A1', title: 'A minha casa', titleIt: 'La mia casa',
    description: describe(
      'descrever onde mora: cômodos, móveis e o que tem em casa.',
      'cucina, camera da letto, bagno, soggiorno, balcone, tavolo, letto, divano, grande, piccolo.',
      'c\'è / ci sono; preposições de lugar simples (in, accanto a, sopra).',
      ['Abiti in una casa o in un appartamento?', 'Quante stanze ci sono?', 'Qual è la tua stanza preferita?'],
    ),
  },
  {
    themeId: 'a1-routine', level: 'A1', title: 'A rotina do dia', titleIt: 'La giornata',
    description: describe(
      'contar o que faz em um dia normal, com horários.',
      'svegliarsi, alzarsi, fare colazione, andare al lavoro, pranzare, tornare a casa, dormire, di solito.',
      'verbos reflexivos no presente; "alle + hora".',
      ['A che ora ti svegli?', 'Cosa fai la mattina?', 'Cosa fai la sera dopo il lavoro?'],
    ),
  },
  {
    themeId: 'a1-bar', level: 'A1', title: 'No bar e no café', titleIt: 'Al bar',
    description: describe(
      'pedir algo para comer e beber e perguntar o preço.',
      'un caffè, un cappuccino, un cornetto, un\'acqua, il conto, quanto costa, vorrei, per favore.',
      'vorrei + substantivo; artigos definidos e indefinidos.',
      ['Cosa prendi di solito al bar?', 'Preferisci il caffè o il tè?', 'Cosa mangi a colazione?'],
    ),
  },
  {
    themeId: 'a1-spesa', level: 'A1', title: 'Fazer compras', titleIt: 'Fare la spesa',
    description: describe(
      'comprar comida no mercado: quantidades e preços.',
      'supermercato, frutta, verdura, pane, latte, un chilo di, un etto di, una bottiglia di, costa, costano.',
      'quantidades com "di"; plural dos substantivos.',
      ['Dove fai la spesa?', 'Cosa compri ogni settimana?', 'Quanto costa il pane nella tua città?'],
    ),
  },
  {
    themeId: 'a1-numeri-orari', level: 'A1', title: 'Números, horas e datas', titleIt: 'Numeri, ore e date',
    description: describe(
      'dizer horas, datas, aniversário e dias da semana.',
      'che ore sono, sono le, è l\'una, lunedì ... domenica, gennaio ... dicembre, il compleanno.',
      'números até 100; "il + data"; "sono le / è l\'una".',
      ['Quando è il tuo compleanno?', 'Che giorno è oggi?', 'A che ora cominci a lavorare?'],
    ),
  },
  {
    themeId: 'a1-tempo-stagioni', level: 'A1', title: 'O tempo e as estações', titleIt: 'Il tempo e le stagioni',
    description: describe(
      'falar do clima e das estações do ano.',
      'fa caldo, fa freddo, piove, c\'è il sole, nevica, primavera, estate, autunno, inverno.',
      'expressões impessoais com fare e verbos do tempo.',
      ['Che tempo fa oggi?', 'Qual è la tua stagione preferita?', 'Fa freddo nella tua città d\'inverno?'],
    ),
  },
  {
    themeId: 'a1-tempo-libero', level: 'A1', title: 'Hobbies e tempo livre', titleIt: 'Il tempo libero',
    description: describe(
      'dizer do que gosta e o que faz no tempo livre.',
      'mi piace, leggere, cucinare, ascoltare la musica, fare sport, guardare la TV, uscire con gli amici.',
      'mi piace / mi piacciono; frequência (sempre, spesso, a volte, mai).',
      ['Cosa ti piace fare nel tempo libero?', 'Fai sport?', 'Che musica ascolti?'],
    ),
  },
  {
    themeId: 'a1-citta', level: 'A1', title: 'A cidade onde eu moro', titleIt: 'La mia città',
    description: describe(
      'descrever a cidade e o bairro, e o que tem perto.',
      'città, quartiere, piazza, chiesa, parco, negozio, vicino, lontano, bello, tranquillo.',
      'c\'è / ci sono; adjetivos e concordância.',
      ['Dove abiti?', 'Com\'è la tua città?', 'Cosa c\'è vicino a casa tua?'],
    ),
  },

  {
    themeId: 'a2-weekend', level: 'A2', title: 'O fim de semana passado', titleIt: 'Lo scorso fine settimana',
    description: describe(
      'contar o que fez no fim de semana.',
      'sabato, domenica, sono andato, ho visto, ho mangiato, con gli amici, al cinema, al ristorante.',
      'passato prossimo com avere e essere; concordância do particípio.',
      ['Cosa hai fatto lo scorso fine settimana?', 'Dove sei andato?', 'Con chi sei uscito?'],
    ),
  },
  {
    themeId: 'a2-vacanze', level: 'A2', title: 'Férias e viagens', titleIt: 'Vacanze e viaggi',
    description: describe(
      'contar uma viagem: para onde foi, como foi, o que viu.',
      'viaggiare, partire, arrivare, albergo, spiaggia, montagna, biglietto, valigia, visitare.',
      'passato prossimo; preposições com cidades e países (a, in).',
      ['Dove sei andato in vacanza l\'ultima volta?', 'Preferisci il mare o la montagna?', 'Come hai viaggiato?'],
    ),
  },
  {
    themeId: 'a2-ristorante', level: 'A2', title: 'No restaurante', titleIt: 'Al ristorante',
    description: describe(
      'reservar mesa, pedir pratos e falar sobre comida.',
      'prenotare, un tavolo per due, il menù, antipasto, primo, secondo, contorno, dolce, il conto.',
      'vorrei / potrei; pronomes diretos (lo, la, li, le).',
      ['Qual è il tuo piatto italiano preferito?', 'Vai spesso al ristorante?', 'Cosa ordini di solito?'],
    ),
  },
  {
    themeId: 'a2-salute', level: 'A2', title: 'No médico e na farmácia', titleIt: 'Dal medico e in farmacia',
    description: describe(
      'explicar o que sente e entender conselhos simples.',
      'mi fa male, ho mal di testa, febbre, tosse, raffreddore, ricetta, medicina, prendere un appuntamento.',
      'mi fa male / mi fanno male; imperativo informal simples (prendi, riposa).',
      ['Quando sei stato dal medico l\'ultima volta?', 'Cosa fai quando hai il raffreddore?', 'Vai spesso in farmacia?'],
    ),
  },
  {
    themeId: 'a2-trasporti', level: 'A2', title: 'Transporte e direções', titleIt: 'Mezzi di trasporto e indicazioni',
    description: describe(
      'perguntar e dar direções e falar de como se locomove.',
      'treno, autobus, metro, binario, fermata, biglietto, girare a destra, sempre dritto, attraversare.',
      'imperativo para direções; preposições com meios de transporte (in, a piedi).',
      ['Come vai al lavoro?', 'Usi i mezzi pubblici?', 'Come si arriva a casa tua dal centro?'],
    ),
  },
  {
    themeId: 'a2-lavoro-studio', level: 'A2', title: 'Trabalho e estudo', titleIt: 'Lavoro e studio',
    description: describe(
      'descrever o trabalho ou o estudo, colegas e tarefas.',
      'ufficio, collega, capo, orario, riunione, stipendio, corso, esame, università.',
      'presente e passato prossimo; da quanto tempo.',
      ['Che lavoro fai?', 'Da quanto tempo lavori lì?', 'Cosa ti piace del tuo lavoro?'],
    ),
  },
  {
    themeId: 'a2-vestiti', level: 'A2', title: 'Comprar roupa', titleIt: 'Comprare vestiti',
    description: describe(
      'pedir tamanho, cor, provar e comparar roupas.',
      'taglia, numero, colore, provare, camerino, giacca, scarpe, maglione, troppo grande, saldi.',
      'comparativos (più ... di, meno ... di); pronomes diretos.',
      ['Ti piace fare shopping?', 'Che vestiti porti di solito?', 'Qual è il tuo colore preferito?'],
    ),
  },
  {
    themeId: 'a2-feste', level: 'A2', title: 'Festas e tradições', titleIt: 'Feste e tradizioni',
    description: describe(
      'contar como comemora as festas e comparar Brasil e Itália.',
      'Natale, Capodanno, Pasqua, Carnevale, compleanno, festeggiare, regalo, cena, tradizione.',
      'passato prossimo e presente habitual; "si" impessoal simples.',
      ['Come festeggi il Natale?', 'Qual è la tua festa preferita?', 'Cosa hai fatto lo scorso Capodanno?'],
    ),
  },
  {
    themeId: 'a2-invito', level: 'A2', title: 'Convidar um amigo', titleIt: 'Invitare un amico',
    description: describe(
      'convidar, aceitar, recusar e marcar um encontro.',
      'ti va di, perché non, volentieri, mi dispiace, non posso, ci vediamo, appuntamento.',
      'verbos modais (potere, volere, dovere); futuro próximo com o presente.',
      ['Cosa fai questo fine settimana?', 'Ti va di uscire stasera?', 'Dove vi incontrate di solito tu e i tuoi amici?'],
    ),
  },
  {
    themeId: 'a2-infanzia', level: 'A2', title: 'Lembranças da infância', titleIt: 'Ricordi d\'infanzia',
    description: describe(
      'descrever como era a infância e os hábitos daquela época.',
      'da bambino, giocavo, abitavo, la scuola, il quartiere, i nonni, d\'estate, ogni giorno.',
      'imperfetto para hábitos e descrições.',
      ['Dove abitavi da bambino?', 'A cosa giocavi?', 'Com\'era la tua scuola?'],
    ),
  },

  {
    themeId: 'b1-cercare-casa', level: 'B1', title: 'Procurar casa na Itália', titleIt: 'Cercare casa in Italia',
    description: describe(
      'falar de aluguel: visita, contrato, caução e despesas.',
      'affitto, contratto, caparra, agenzia, proprietario, spese condominiali, arredato, bolletta, trasloco.',
      'condizionale para pedidos (vorrei vedere, potrebbe); pronomes combinados simples.',
      ['Come hai trovato la casa in cui vivi?', 'Cosa è importante per te in una casa?', 'Hai mai avuto problemi con un proprietario?'],
    ),
  },
  {
    themeId: 'b1-burocrazia', level: 'B1', title: 'Burocracia: comune, questura, permesso', titleIt: 'La burocrazia',
    description: describe(
      'contar e resolver situações de documentos e repartições.',
      'comune, questura, permesso di soggiorno, residenza, codice fiscale, modulo, appuntamento, documenti, fila.',
      'passato prossimo e imperfetto juntos; "bisogna / è necessario + infinito".',
      ['Hai mai dovuto fare documenti in un ufficio pubblico?', 'Com\'è andata?', 'Che consiglio daresti a chi arriva in Italia?'],
    ),
  },
  {
    themeId: 'b1-colloquio', level: 'B1', title: 'Entrevista de emprego', titleIt: 'Il colloquio di lavoro',
    description: describe(
      'apresentar experiência, qualidades e expectativas numa entrevista.',
      'esperienza, competenze, curriculum, punti di forza, lavorare in squadra, responsabilità, stipendio.',
      'passato prossimo para a experiência; condizionale (mi piacerebbe).',
      ['Parlami della tua esperienza di lavoro.', 'Quali sono i tuoi punti di forza?', 'Dove ti vedi tra cinque anni?'],
    ),
  },
  {
    themeId: 'b1-esperienza', level: 'B1', title: 'Uma experiência marcante', titleIt: 'Un\'esperienza importante',
    description: describe(
      'narrar um acontecimento importante com começo, meio e fim.',
      'all\'improvviso, mentre, alla fine, mi sono sentito, emozionato, ricordo, cambiare.',
      'passato prossimo e imperfetto na narração; trapassato prossimo simples.',
      ['Qual è un momento che non dimenticherai mai?', 'Cosa è successo?', 'Come ti sei sentito?'],
    ),
  },
  {
    themeId: 'b1-futuro', level: 'B1', title: 'Planos para o futuro', titleIt: 'Progetti per il futuro',
    description: describe(
      'falar de planos, desejos e previsões.',
      'progetto, sogno, obiettivo, trasferirsi, cambiare lavoro, imparare, tra un anno, sperare.',
      'futuro semplice; "spero di + infinito"; condizionale para desejos.',
      ['Cosa farai il prossimo anno?', 'Qual è un tuo sogno?', 'Ti piacerebbe vivere in un altro paese?'],
    ),
  },
  {
    themeId: 'b1-italia-brasile', level: 'B1', title: 'Itália × Brasil: costumes', titleIt: 'Italia e Brasile a confronto',
    description: describe(
      'comparar hábitos, comida, horários e jeito de ser dos dois países.',
      'abitudini, differenza, simile, invece, mentre, in Italia si, in Brasile si, puntuale.',
      'comparativos e superlativos; "si" impessoal.',
      ['Qual è la differenza più grande tra Italia e Brasile?', 'Cosa ti sorprende degli italiani?', 'Cosa ti manca del Brasile?'],
    ),
  },
  {
    themeId: 'b1-cucina', level: 'B1', title: 'Comida regional e receitas', titleIt: 'Cucina regionale e ricette',
    description: describe(
      'explicar uma receita e falar de pratos regionais.',
      'ingredienti, tagliare, bollire, friggere, mescolare, aggiungere, ricetta, piatto tipico, regione.',
      'imperativo formal e informal para instruções; "ci vuole / ci vogliono".',
      ['Qual è un piatto tipico della tua regione?', 'Come si prepara?', 'Hai mai cucinato un piatto italiano?'],
    ),
  },
  {
    themeId: 'b1-sport-salute', level: 'B1', title: 'Esporte e saúde', titleIt: 'Sport e salute',
    description: describe(
      'falar de hábitos saudáveis, esporte e conselhos.',
      'allenarsi, palestra, correre, dieta, stress, dormire bene, fare movimento, abitudine.',
      'condizionale para conselhos (dovresti); "secondo me".',
      ['Fai attività fisica?', 'Cosa fai per stare bene?', 'Che consiglio daresti a chi è sempre stressato?'],
    ),
  },
  {
    themeId: 'b1-tecnologia', level: 'B1', title: 'Tecnologia no dia a dia', titleIt: 'La tecnologia nella vita quotidiana',
    description: describe(
      'contar como usa celular, apps e internet, com prós e contras.',
      'smartphone, app, social, messaggi, online, scaricare, dipendenza, comodo, utile.',
      'pronomes diretos e indiretos; "secondo me / penso che + presente".',
      ['Quante ore passi al telefono?', 'Quale app usi di più?', 'La tecnologia ti aiuta o ti distrae?'],
    ),
  },
  {
    themeId: 'b1-reclamo', level: 'B1', title: 'Fazer uma reclamação', titleIt: 'Fare un reclamo',
    description: describe(
      'reclamar de um serviço ou produto com educação e pedir solução.',
      'reclamo, rimborso, guasto, non funziona, sostituire, mi scusi, purtroppo, vorrei parlare con.',
      'condizionale de cortesia; passato prossimo para contar o problema.',
      ['Hai mai fatto un reclamo?', 'Cosa è successo?', 'Come hanno risolto il problema?'],
    ),
  },

  {
    themeId: 'b2-notizie', level: 'B2', title: 'Notícias da semana', titleIt: 'Le notizie della settimana',
    description: describe(
      'resumir uma notícia e dar opinião sobre ela.',
      'notizia, giornale, secondo quanto riportato, a quanto pare, opinione, d\'accordo, contrario.',
      'congiuntivo presente depois de penso che, credo che, mi sembra che.',
      ['Quale notizia ti ha colpito questa settimana?', 'Cosa ne pensi?', 'Come ti informi di solito?'],
    ),
  },
  {
    themeId: 'b2-ambiente', level: 'B2', title: 'Meio ambiente', titleIt: 'L\'ambiente',
    description: describe(
      'discutir problemas ambientais e o que cada um pode fazer.',
      'inquinamento, riciclare, rifiuti, energia rinnovabile, cambiamento climatico, sprecare, sostenibile.',
      'congiuntivo com è importante che, bisogna che; si passivante.',
      ['Cosa fai per l\'ambiente?', 'È importante che tutti ricicliamo?', 'Qual è il problema ambientale più grave nel tuo paese?'],
    ),
  },
  {
    themeId: 'b2-carriera', level: 'B2', title: 'Carreira e trabalho remoto', titleIt: 'Carriera e lavoro da remoto',
    description: describe(
      'discutir trabalho remoto, carreira e equilíbrio entre vida e trabalho.',
      'smart working, produttività, carriera, equilibrio, ufficio, flessibilità, isolamento, promozione.',
      'congiuntivo; conectivos (tuttavia, invece, d\'altra parte).',
      ['Preferisci lavorare da casa o in ufficio?', 'Quali sono i vantaggi e gli svantaggi?', 'Come immagini la tua carriera?'],
    ),
  },
  {
    themeId: 'b2-scuola', level: 'B2', title: 'Escola e educação', titleIt: 'Scuola e istruzione',
    description: describe(
      'comparar sistemas de ensino e discutir o que uma boa escola deveria ter.',
      'istruzione, insegnante, materia, voto, esame di maturità, università pubblica, metodo.',
      'congiuntivo imperfetto em comparações e desejos (vorrei che).',
      ['Com\'era la tua scuola?', 'Cosa cambieresti nel sistema scolastico?', 'Che cosa dovrebbe insegnare la scuola?'],
    ),
  },
  {
    themeId: 'b2-integrazione', level: 'B2', title: 'Imigração e integração', titleIt: 'Immigrazione e integrazione',
    description: describe(
      'falar da experiência de viver em outro país e da integração.',
      'integrazione, accoglienza, nostalgia, lingua, cultura, pregiudizio, sentirsi a casa, comunità.',
      'periodo ipotetico da realidade e da possibilidade; congiuntivo.',
      ['Cosa è più difficile quando ci si trasferisce in un altro paese?', 'Cosa aiuta a sentirsi a casa?', 'Che ruolo ha la lingua?'],
    ),
  },
  {
    themeId: 'b2-social', level: 'B2', title: 'Redes sociais', titleIt: 'I social network',
    description: describe(
      'discutir o impacto das redes sociais na vida e nas relações.',
      'follower, condividere, privacy, influencer, fake news, dipendenza, confronto, immagine.',
      'congiuntivo; discurso indireto simples.',
      ['Come usi i social?', 'Pensi che i social ci rendano più soli?', 'Cosa pubblichi e cosa no?'],
    ),
  },
  {
    themeId: 'b2-cultura', level: 'B2', title: 'Cinema, livros e música', titleIt: 'Cinema, libri e musica',
    description: describe(
      'recomendar e criticar um filme, livro ou música.',
      'trama, regista, protagonista, romanzo, recensione, colonna sonora, consigliare, emozionante.',
      'pronomes relativos (che, cui, il quale); passato remoto só para reconhecer.',
      ['Qual è l\'ultimo film che hai visto?', 'Me lo consiglieresti?', 'Quale libro ti ha cambiato la vita?'],
    ),
  },
  {
    themeId: 'b2-soldi', level: 'B2', title: 'Dinheiro e consumo', titleIt: 'Soldi e consumi',
    description: describe(
      'falar de gastos, economia, compras online e consumo consciente.',
      'risparmiare, spendere, bilancio, comprare online, offerta, debito, consumismo, investire.',
      'condizionale passato; congiuntivo.',
      ['Sei una persona che risparmia o che spende?', 'Cosa compri online?', 'Pensi che compriamo troppo?'],
    ),
  },
  {
    themeId: 'b2-ipotesi', level: 'B2', title: '"Se eu pudesse...": hipóteses', titleIt: 'Se potessi...',
    description: describe(
      'imaginar situações hipotéticas e o que faria.',
      'se potessi, se avessi, vincere la lotteria, cambiare vita, viaggiare nel tempo, superpotere.',
      'periodo ipotetico da possibilidade (se + congiuntivo imperfetto, condizionale presente).',
      ['Se vincessi la lotteria, cosa faresti?', 'Se potessi vivere in qualsiasi città, quale sceglieresti?', 'Se potessi cambiare una cosa del passato?'],
    ),
  },
  {
    themeId: 'b2-dibattito', level: 'B2', title: 'Prós e contras: debater', titleIt: 'Pro e contro: un dibattito',
    description: describe(
      'defender um ponto de vista e responder a argumentos contrários.',
      'da un lato, dall\'altro, tuttavia, invece, sono convinto che, non sono d\'accordo, argomento.',
      'conectivos argumentativos; congiuntivo depois de verbos de opinião.',
      ['Meglio vivere in città o in campagna?', 'Quali sono gli argomenti contrari?', 'Cosa ti ha fatto cambiare idea su qualcosa?'],
    ),
  },

  {
    themeId: 'c1-politica', level: 'C1', title: 'Política e sociedade', titleIt: 'Politica e società',
    description: describe(
      'discutir participação política, instituições e o papel do cidadão.',
      'elezioni, partito, cittadinanza, partecipazione, istituzioni, riforma, consenso, astensionismo.',
      'congiuntivo passato e trapassato; nominalizações.',
      ['Perché molte persone non votano?', 'Che cosa significa essere un buon cittadino?', 'Quale riforma riterresti urgente?'],
    ),
  },
  {
    themeId: 'c1-scienza-etica', level: 'C1', title: 'Ciência e ética', titleIt: 'Scienza ed etica',
    description: describe(
      'discutir limites éticos da ciência e da tecnologia.',
      'ricerca, sperimentazione, genetica, limite, responsabilità, progresso, rischio, dilemma.',
      'periodo ipotetico da irrealidade; forma passiva.',
      ['Ci dovrebbero essere limiti alla ricerca scientifica?', 'Chi dovrebbe deciderli?', 'Quale scoperta ti preoccupa?'],
    ),
  },
  {
    themeId: 'c1-arte', level: 'C1', title: 'Arte e patrimônio italiano', titleIt: 'Arte e patrimonio italiano',
    description: describe(
      'falar de arte, museus e preservação do patrimônio.',
      'patrimonio, restauro, museo, opera d\'arte, Rinascimento, tutela, turismo di massa, valorizzare.',
      'passato remoto em narrativas históricas; relativos complexos.',
      ['Quale opera d\'arte italiana ti emoziona?', 'Il turismo di massa danneggia le città d\'arte?', 'Come si dovrebbe proteggere il patrimonio?'],
    ),
  },
  {
    themeId: 'c1-economia', level: 'C1', title: 'Economia e mercado de trabalho', titleIt: 'Economia e mercato del lavoro',
    description: describe(
      'discutir desemprego, precariedade e o futuro do trabalho.',
      'precariato, disoccupazione, contratto a tempo determinato, fuga dei cervelli, automazione, crescita.',
      'gerúndio e particípio em orações reduzidas; congiuntivo.',
      ['Perché tanti giovani lasciano il proprio paese?', 'L\'automazione eliminerà posti di lavoro?', 'Cosa renderebbe il lavoro più giusto?'],
    ),
  },
  {
    themeId: 'c1-diritti', level: 'C1', title: 'Direitos e desigualdade', titleIt: 'Diritti e disuguaglianze',
    description: describe(
      'discutir desigualdade social e de gênero e caminhos para reduzi-la.',
      'disuguaglianza, parità di genere, discriminazione, pari opportunità, welfare, inclusione.',
      'concessivas (benché, sebbene, nonostante + congiuntivo).',
      ['Quale disuguaglianza ti sembra più grave?', 'Che cosa si sta facendo per ridurla?', 'Ci sono stati progressi negli ultimi anni?'],
    ),
  },
  {
    themeId: 'c1-globalizzazione', level: 'C1', title: 'Globalização', titleIt: 'La globalizzazione',
    description: describe(
      'discutir vantagens e custos da globalização para países e culture locais.',
      'globalizzazione, mercato globale, identità locale, delocalizzare, scambio, omologazione.',
      'conectivos de causa e consequência (pertanto, dal momento che, sicché).',
      ['La globalizzazione ha più vantaggi o svantaggi?', 'Le culture locali rischiano di sparire?', 'Che cosa compri di prodotto locale?'],
    ),
  },
  {
    themeId: 'c1-dialetti', level: 'C1', title: 'Língua e dialetos', titleIt: 'Lingua e dialetti',
    description: describe(
      'falar de dialetos, sotaques e de como a língua muda.',
      'dialetto, accento, lingua standard, regionalismo, prestito linguistico, evoluzione, identità.',
      'discurso indireto com concordância de tempos.',
      ['Conosci qualche dialetto italiano?', 'I dialetti dovrebbero essere insegnati?', 'Come cambia il portoghese del Brasile?'],
    ),
  },
  {
    themeId: 'c1-sanita', level: 'C1', title: 'Saúde pública', titleIt: 'La sanità pubblica',
    description: describe(
      'comparar sistemas de saúde e discutir prevenção.',
      'servizio sanitario nazionale, liste d\'attesa, prevenzione, medico di base, privato, ticket.',
      'periodo ipotetico; si passivante.',
      ['Com\'è il sistema sanitario nel tuo paese?', 'Pubblico o privato?', 'Che cosa si potrebbe migliorare?'],
    ),
  },
  {
    themeId: 'c1-media', level: 'C1', title: 'Mídia e desinformação', titleIt: 'Media e disinformazione',
    description: describe(
      'discutir fake news, jornalismo e pensamento crítico.',
      'disinformazione, fonte, verificare, giornalismo, algoritmo, polarizzazione, spirito critico.',
      'congiuntivo em subordinadas; discurso indireto.',
      ['Come riconosci una notizia falsa?', 'Chi è responsabile della disinformazione?', 'I giornali sono ancora affidabili?'],
    ),
  },
  {
    themeId: 'c1-citta-futuro', level: 'C1', title: 'A cidade do futuro', titleIt: 'La città del futuro',
    description: describe(
      'imaginar como serão as cidades e o que deveria mudar.',
      'urbanistica, mobilità sostenibile, spazi verdi, periferia, gentrificazione, smart city.',
      'futuro anteriore; congiuntivo imperfetto em desejos.',
      ['Come sarà la tua città tra vent\'anni?', 'Che cosa cambieresti subito?', 'Vivresti in una smart city?'],
    ),
  },

  {
    themeId: 'c2-filosofia', level: 'C2', title: 'Filosofia do cotidiano', titleIt: 'Filosofia quotidiana',
    description: describe(
      'refletir sobre felicidade, tempo e sentido nas escolhas do dia a dia.',
      'felicità, senso, scelta, libertà, rimpianto, abitudine, consapevolezza.',
      'toda a gama de subordinadas; registro formal e informal.',
      ['Che cos\'è per te la felicità?', 'Si può scegliere di essere felici?', 'Qual è una scelta di cui non ti penti?'],
    ),
  },
  {
    themeId: 'c2-letteratura', level: 'C2', title: 'Literatura italiana', titleIt: 'Letteratura italiana',
    description: describe(
      'discutir autores e obras italianas e o que dizem sobre a Itália.',
      'Dante, Calvino, Pirandello, Elsa Morante, romanzo, narratore, stile, tema, interpretazione.',
      'passato remoto; vocabulário de análise literária.',
      ['Quale autore italiano conosci?', 'Che cosa racconta della società del suo tempo?', 'Un libro si può tradurre davvero?'],
    ),
  },
  {
    themeId: 'c2-umorismo', level: 'C2', title: 'Humor e ironia', titleIt: 'Umorismo e ironia',
    description: describe(
      'entender e usar ironia, jogos de palavras e humor italiano.',
      'battuta, ironia, sarcasmo, gioco di parole, comicità, satira, prendere in giro.',
      'registros, expressões idiomáticas e subentendidos.',
      ['Che cosa fa ridere gli italiani?', 'L\'ironia si traduce?', 'Racconta una situazione divertente che ti è successa.'],
    ),
  },
  {
    themeId: 'c2-identita', level: 'C2', title: 'Identidade e pertencimento', titleIt: 'Identità e appartenenza',
    description: describe(
      'refletir sobre o que forma a identidade e como é ter duas culturas.',
      'identità, radici, appartenenza, doppia cittadinanza, origini, memoria, sentirsi straniero.',
      'períodos complexos com concessivas e hipotéticas.',
      ['Ti senti più brasiliano o italiano?', 'Le radici contano?', 'Si può appartenere a due paesi?'],
    ),
  },
  {
    themeId: 'c2-ia', level: 'C2', title: 'IA e sociedade', titleIt: 'Intelligenza artificiale e società',
    description: describe(
      'discutir os efeitos da inteligência artificial no trabalho, na arte e no ensino.',
      'intelligenza artificiale, automazione, creatività, autore, responsabilità, regolamentare, sostituire.',
      'argumentação com concessivas, hipotéticas e conectivos formais.',
      ['L\'IA può essere creativa?', 'Chi è responsabile degli errori di una macchina?', 'Come cambierà l\'insegnamento?'],
    ),
  },
  {
    themeId: 'c2-storia', level: 'C2', title: 'História italiana recente', titleIt: 'Storia italiana recente',
    description: describe(
      'discutir marcos da história italiana do século XX e seus efeitos hoje.',
      'dopoguerra, Repubblica, boom economico, emigrazione, anni di piombo, memoria storica.',
      'passato remoto e trapassato; nominalizações.',
      ['Quale periodo della storia italiana ti interessa?', 'Perché tanti italiani emigrarono in Brasile?', 'Che cosa resta oggi di quel periodo?'],
    ),
  },
  {
    themeId: 'c2-retorica', level: 'C2', title: 'Argumentação e retórica', titleIt: 'Argomentare e convincere',
    description: describe(
      'construir e desmontar argumentos com precisão.',
      'premessa, tesi, confutare, fallacia, persuadere, ammesso che, a patto che.',
      'condicionais complexas (purché, a patto che, qualora); registro formal.',
      ['Come convinceresti qualcuno a cambiare idea?', 'Qual è un argomento debole che senti spesso?', 'La retorica è manipolazione?'],
    ),
  },
  {
    themeId: 'c2-espressioni', level: 'C2', title: 'Expressões idiomáticas e registro', titleIt: 'Modi di dire e registro',
    description: describe(
      'usar expressões idiomáticas e adaptar o registro à situação.',
      'in bocca al lupo, avere le mani in pasta, non vedere l\'ora, essere al verde, dare buca, registro formale.',
      'expressões idiomáticas; formas de cortesia (Lei) e registro informal.',
      ['Quale modo di dire italiano ti piace?', 'Esiste un equivalente in portoghese?', 'Come cambia il tuo italiano al lavoro e con gli amici?'],
    ),
  },
  {
    themeId: 'c2-dilemmi', level: 'C2', title: 'Dilemas morais', titleIt: 'Dilemmi morali',
    description: describe(
      'discutir dilemas sem resposta fácil e justificar escolhas.',
      'dilemma, coscienza, giustificare, conseguenza, principio, male minore, lealtà.',
      'periodo ipotetico da irrealidade no passado (se avessi ..., avrei ...).',
      ['Diresti una bugia per proteggere un amico?', 'Che cosa avresti fatto al posto di ...?', 'Esistono regole morali assolute?'],
    ),
  },
  {
    themeId: 'c2-intraducibile', level: 'C2', title: 'O intraduzível', titleIt: 'L\'intraducibile',
    description: describe(
      'explorar palavras e ideias que não têm tradução exata entre italiano e português.',
      'saudade, magari, boh, dolce far niente, sfumatura, equivalente, traduttore traditore.',
      'nuances de significado; registro e conotação.',
      ['Come spiegheresti "saudade" a un italiano?', 'Quale parola italiana non ha traduzione?', 'Tradurre è tradire?'],
    ),
  },
];
