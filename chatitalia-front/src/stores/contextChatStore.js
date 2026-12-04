import { create } from 'zustand'


export const useContextChatStore = create((set) => ({
  context: {
    lessonId: undefined,
    lessonTitle: undefined,
    themeId: undefined,
    theme: undefined,
    themeKind: undefined,
  },
  setContext: (context) =>
    set({
      context
    }),
}))
