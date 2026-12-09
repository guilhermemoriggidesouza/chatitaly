import { create } from 'zustand'

const initialUser = {
  userId: undefined,
  level: undefined,
  bookId: undefined,
  // Assinante do plano pago. Sem isso, aparece o convite do WhatsApp.
  premium: false,
  tutorialSeen: false,
}

export const useUserStore = create((set) => ({
  user: initialUser,
  setUser: (user) =>
    set({
      user: {
        userId: user?.userId ?? initialUser.userId,
        level: user?.level,
        bookId: user?.bookId,
        premium: Boolean(user?.premium),
        tutorialSeen: Boolean(user?.tutorialSeenAt),
      },
    }),
  setBookId: (bookId) => set((state) => ({ user: { ...state.user, bookId } })),
  setTutorialSeen: () => set((state) => ({ user: { ...state.user, tutorialSeen: true } })),
}))