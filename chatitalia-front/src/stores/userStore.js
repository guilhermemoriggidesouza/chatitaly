import { create } from 'zustand'

const initialUser = {
  userId: undefined,
  level: undefined,
  premium: false,
  premiumPending: false,
  phone: '',
  tutorialSeen: false,
}

export const useUserStore = create((set) => ({
  user: initialUser,
  setUser: (user) =>
    set({
      user: {
        userId: user?.userId ?? initialUser.userId,
        level: user?.level,
        premium: user?.premium === true,
        premiumPending: user?.premium !== true && Boolean(user?.premiumRequestedAt),
        phone: user?.whatsConfig?.phone ?? '',
        tutorialSeen: Boolean(user?.tutorialSeenAt),
      },
    }),
  setTutorialSeen: () => set((state) => ({ user: { ...state.user, tutorialSeen: true } })),
}))
