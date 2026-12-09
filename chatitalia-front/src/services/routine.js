export const ROUTINE_STEPS = {
  verbs: { title: 'Verbo do dia', description: 'O cartão do verbo e a prática escrita com o Don.' },
  lesson: { title: 'Lição', description: 'A leitura da sua próxima lição e a conversa com o Don.' },
}

export const ROUTINE_TABS = {
  verbs: [
    { key: 'card', label: 'Verbo' },
    { key: 'typing', label: 'Digitação' },
  ],
  lesson: [
    { key: 'reading', label: 'Lição' },
    { key: 'speaking', label: 'Fala' },
  ],
}

export const IMPLEMENTED_SCREENS = ['verbs', 'lesson']

export const ROUTINE_MEDALS = {
  3: { icon: '🥉', title: '3 dias seguidos' },
  7: { icon: '🥈', title: '7 dias seguidos' },
  30: { icon: '🥇', title: '30 dias seguidos' },
}

export const screenInfo = (screen) =>
  screen?.type === 'lesson'
    ? { title: 'Lição', detail: screen.theme }
    : { title: 'Verbo do dia', detail: screen?.verb }

export const routineTabFor = (location) => {
  if (location.pathname === '/verbs/card') return 'card'
  if (location.pathname === '/lesson-time') return 'reading'
  if (location.pathname === '/your-time') {
    return new URLSearchParams(location.search).get('modo') === 'texto' ? 'typing' : 'speaking'
  }
  return ''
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
