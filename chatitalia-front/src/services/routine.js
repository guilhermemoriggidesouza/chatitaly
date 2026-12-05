export const ROUTINE_STEPS = {
  verbs: { title: 'Verbo do dia', description: 'Um cartão de verbo por dia, alternando entre regular e irregular.' },
  verbsSpeaking: { title: 'Escrita: prática dos verbos', description: 'Escreva frases com os verbos do dia e o Don corrige.' },
  lessonReading: { title: 'Leitura da lição', description: 'Leia a sua próxima lição no capítulo.' },
  lessonSpeaking: { title: 'Fala: prática da lição', description: 'Converse com o Don sobre essa lição.' },
  quiz: { title: 'Quiz da lição', description: 'Perguntas rápidas sobre a lição.', soon: true },
}

export const IMPLEMENTED_SCREENS = ['verbRegular', 'verbIrregular', 'verbsSpeaking', 'lessonReading', 'lessonSpeaking']

export const ROUTINE_MEDALS = {
  3: { icon: '🥉', title: '3 dias seguidos' },
  7: { icon: '🥈', title: '7 dias seguidos' },
  30: { icon: '🥇', title: '30 dias seguidos' },
}

const verbNames = (plan) => (plan?.verbs || []).map((verb) => verb.infinitive).join(' e ')

export const screenInfo = (screen, plan) => {
  switch (screen?.type) {
    case 'verbRegular':
      return { title: 'Verbo regular', detail: screen.verb }
    case 'verbIrregular':
      return { title: 'Verbo irregular', detail: screen.verb }
    case 'verbsSpeaking':
      return { title: 'Escrita: prática dos verbos', detail: verbNames(plan) }
    case 'lessonReading':
      return { title: 'Leitura da lição', detail: screen.theme }
    case 'lessonSpeaking':
      return { title: 'Fala: prática da lição', detail: screen.theme }
    default:
      return { title: 'Quiz da lição', detail: 'Em breve' }
  }
}

export const playableIndexes = (plan) =>
  (plan?.screens || []).reduce(
    (indexes, screen, index) => (IMPLEMENTED_SCREENS.includes(screen.type) ? [...indexes, index] : indexes),
    []
  )

export const currentPlayableIndex = (plan) => {
  const indexes = playableIndexes(plan)
  return indexes.find((index) => index >= (plan?.index ?? 0)) ?? indexes[indexes.length - 1] ?? -1
}

export const routineInProgress = (plan) => Boolean(plan && !plan.completedAt && playableIndexes(plan).length)
