import it from './it'

const ONBOARDING_BY_LANGUAGE = { it }

export const DEFAULT_LANGUAGE = 'it'

export const getOnboardingContent = (language = DEFAULT_LANGUAGE) =>
  ONBOARDING_BY_LANGUAGE[language] ?? ONBOARDING_BY_LANGUAGE[DEFAULT_LANGUAGE]

export const ONBOARDING_STEPS = [
  { key: 'verb', title: 'Um verbo', skill: 'Vocabulário e gramática' },
  { key: 'writing', title: 'Uma frase digitada', skill: 'Escrita' },
  { key: 'lesson', title: 'Uma lição', skill: 'Leitura' },
  { key: 'conversation', title: 'Uma conversa', skill: 'Fala' },
]
