import { startThemeConversation, startVerbPractice } from './conversation'
import { ROUTINE_TABS } from './routine'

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
