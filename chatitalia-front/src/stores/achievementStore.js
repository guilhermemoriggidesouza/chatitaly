import { create } from 'zustand'

// Evento de "tema concluído": dispara o modal de parabéns sobre o Don Italiano.
export const useAchievementStore = create((set) => ({
  achievement: null,
  showThemeCompleted: (newTheme) => set({ achievement: { kind: 'lesson', newTheme: newTheme || '' } }),
  showConversationThemeCompleted: (theme) => set({ achievement: { kind: 'conversation', theme: theme || '' } }),
  clearAchievement: () => set({ achievement: null }),
}))
