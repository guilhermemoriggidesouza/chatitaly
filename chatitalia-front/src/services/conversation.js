import { sendChat } from '../infra/httpClient'
import { useContextChatStore } from '../stores/contextChatStore'
import { useDonStore } from '../stores/donStore'
import { useMessageStore } from '../stores/messageStore'

async function startConversation({ user, newMessage, payload, donLessonId }) {
  const messageStore = useMessageStore.getState()
  messageStore.clearMessages()
  const { messages } = useMessageStore.getState()
  messageStore.pushUserMessage(newMessage)

  let response
  try {
    response = await sendChat({
      userId: user.userId,
      level: user.level,
      ...payload,
      newMessage,
      history: [...messages, { role: 'user', content: newMessage }],
    })
  } catch (error) {
    useMessageStore.getState().clearMessages()
    throw error
  }

  const messageStr = response.finalResponse?.response || ''
  useContextChatStore.getState().setContext({
    lessonId: response.current?.lessonId,
    lessonTitle: response.current?.lesson,
    themeId: response.current?.themeId,
    theme: response.current?.theme,
    userId: user.userId,
    ...(payload.verbPractice ? { verbPractice: payload.verbPractice } : {}),
  })
  useMessageStore.getState().clearMessages()
  useMessageStore.getState().pushSystemMessage(messageStr)
  useDonStore.getState().triggerDon({
    toListen: messageStr,
    lessonId: donLessonId,
    audio: response.donAudio || '',
  })
  return response
}

export const startThemeConversation = ({ user, lessonId, lessonTitle, themeId, theme }) =>
  startConversation({
    user,
    newMessage: `Parliamo del tema: ${theme}.`,
    payload: { lesson: lessonTitle, lessonId, themeId, theme },
    donLessonId: lessonId,
  })

export const toVerbPractice = (verbs) => ({
  verbs: (verbs || []).map(({ infinitive, translation, examples }) => ({ infinitive, translation, examples })),
})

export const verbPracticeIntro = (verbPractice) => {
  const names = verbPractice.verbs.map((verb) => verb.infinitive).join(' e ')
  const examples = verbPractice.verbs.flatMap((verb) => (verb.examples || []).map((example) => `- ${example.italian}`))
  return [`Esempi con ${names}:`, ...examples, `Agora é a sua vez: monte uma frase usando ${names}.`].join('\n')
}

export const startVerbPractice = ({ user, verbs }) => {
  const verbPractice = toVerbPractice(verbs)
  const messageStore = useMessageStore.getState()
  messageStore.clearMessages()
  messageStore.pushSystemMessage(verbPracticeIntro(verbPractice))
  useDonStore.getState().resetDonEvent()
  useContextChatStore.getState().setContext({ userId: user.userId, verbPractice })
}
