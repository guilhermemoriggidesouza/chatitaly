const it = {
  lang: 'it',
  languageName: 'italiano',
  verb: {
    infinitive: 'essere',
    translation: 'ser / estar',
    tense: 'Presente',
    note: 'É o verbo mais usado da língua: serve para dizer quem você é, de onde vem e como está.',
    conjugations: [
      { pronoun: 'io', form: 'sono', translation: 'eu sou' },
      { pronoun: 'tu', form: 'sei', translation: 'você é' },
      { pronoun: 'lui / lei', form: 'è', translation: 'ele / ela é' },
      { pronoun: 'noi', form: 'siamo', translation: 'nós somos' },
      { pronoun: 'voi', form: 'siete', translation: 'vocês são' },
      { pronoun: 'loro', form: 'sono', translation: 'eles / elas são' },
    ],
    examples: [
      { italian: 'Io sono brasiliano.', portuguese: 'Eu sou brasileiro.' },
      { italian: 'Lei è molto simpatica.', portuguese: 'Ela é muito simpática.' },
      { italian: 'Noi siamo a casa.', portuguese: 'Nós estamos em casa.' },
    ],
  },
  writing: {
    opener: 'Agora é a sua vez: escreva uma frase sua com o verbo essere. Pode ser simples, como "Io sono stanco". Eu corrijo e te explico.',
    placeholder: 'Io sono...',
  },
  lesson: {
    title: 'Presentarsi',
    subtitle: 'Como se apresentar',
    intro: 'Para se apresentar em italiano, você diz o nome, de onde é, o que faz e onde mora. Com essas frases você já consegue começar qualquer conversa.',
    goal: 'The student introduces themselves: name, nationality, age, job, where they live and why they study Italian.',
    phrases: [
      { text: 'Ciao! Mi chiamo Ana.', translation: 'Oi! Meu nome é Ana.' },
      { text: 'Sono brasiliana, di São Paulo.', translation: 'Sou brasileira, de São Paulo.' },
      { text: 'Ho trent’anni.', translation: 'Tenho trinta anos.' },
      { text: 'Sono insegnante.', translation: 'Sou professora.' },
      { text: 'Abito a Campinas.', translation: 'Moro em Campinas.' },
      { text: 'Studio l’italiano perché voglio vivere in Italia.', translation: 'Estudo italiano porque quero morar na Itália.' },
      { text: 'Piacere!', translation: 'Prazer!' },
    ],
    tip: 'Para a idade, o italiano usa avere (ter), não essere: "Ho trent’anni", e não "Sono trent’anni".',
  },
  conversation: {
    opener: 'Ciao! Io sono Don, il tuo tutor. E tu? Come ti chiami e di dove sei? Toque em Gravar e me responda falando.',
  },
}

export default it
