import { startThemeConversation, startVerbPractice } from './conversation'

export async function goToRoutineScreen({ plan, index, navigate, user }) {
  const screen = plan?.screens?.[index]
  if (!screen) return
  if (screen.type === 'verbRegular' || screen.type === 'verbIrregular') {
    navigate(`/verbs/card?verb=${encodeURIComponent(screen.verb)}`)
    return
  }
  if (screen.type === 'lessonReading') {
    navigate(`/lesson-time?lessonId=${encodeURIComponent(screen.lessonId)}&themeId=${encodeURIComponent(screen.themeId)}`)
    return
  }
  if (screen.type === 'lessonSpeaking') {
    await startThemeConversation({
      user,
      lessonId: screen.lessonId,
      lessonTitle: screen.lessonTitle,
      themeId: screen.themeId,
      theme: screen.theme,
    })
    navigate('/your-time')
    return
  }
  if (screen.type === 'verbsSpeaking') {
    startVerbPractice({ user, verbs: plan.verbs })
    navigate('/your-time?modo=texto')
  }
}
