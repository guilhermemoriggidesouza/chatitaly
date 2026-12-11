import { advanceRoutine, completeRoutine } from '../infra/httpClient'
import { useRoutineStore } from '../stores/routineStore'
import { startThemeConversation, startVerbPractice } from './conversation'
import { playableIndexes, ROUTINE_TABS } from './routine'

export async function goToRoutineScreen({ plan, index, navigate, user, tab }) {
  const screen = plan?.screens?.[index]
  if (!screen) return
  const target = tab || ROUTINE_TABS[screen.type]?.[0]?.key
  if (target === 'card') {
    navigate(`/verbs/card?verb=${encodeURIComponent(screen.verb)}`)
    return
  }
  if (target === 'typing') {
    startVerbPractice({ user, verbs: plan.verbs })
    navigate('/your-time?modo=texto')
    return
  }
  if (target === 'reading') {
    navigate(`/lesson-time?lessonId=${encodeURIComponent(screen.lessonId)}&themeId=${encodeURIComponent(screen.themeId)}`)
    return
  }
  if (target === 'speaking') {
    await startThemeConversation({
      user,
      lessonId: screen.lessonId,
      lessonTitle: screen.lessonTitle,
      themeId: screen.themeId,
      theme: screen.theme,
    })
    navigate('/your-time')
  }
}

let completing = null

export const isLastRoutineScreen = (plan, index) => {
  const indexes = playableIndexes(plan)
  return indexes.length > 0 && indexes[indexes.length - 1] === index
}

export function completeRoutineNow() {
  const store = useRoutineStore.getState()
  if (store.completion && store.completion.date === store.today?.date) return Promise.resolve(store.completion)
  if (!completing) {
    completing = completeRoutine()
      .then((data) => {
        const completion = {
          date: data.today?.date ?? store.today?.date,
          streak: data.scoreboard?.streak ?? 0,
          newMedal: data.newMedal,
        }
        const current = useRoutineStore.getState()
        current.setStatus({ today: data.today, scoreboard: data.scoreboard })
        current.setCompletion(completion)
        return completion
      })
      .finally(() => {
        completing = null
      })
  }
  return completing
}

export async function finishRoutineScreen({ index, navigate, user }) {
  const store = useRoutineStore.getState()
  const nextIndex = playableIndexes(store.today).find((item) => item > index)
  if (nextIndex === undefined) {
    const completion = await completeRoutineNow()
    const current = useRoutineStore.getState()
    current.closePlayer()
    current.celebrate({ streak: completion.streak, newMedal: completion.newMedal })
    return
  }
  const data = await advanceRoutine(nextIndex)
  store.setStatus({ today: data.today })
  store.setViewIndex(null)
  await goToRoutineScreen({ plan: data.today, index: nextIndex, navigate, user })
}
