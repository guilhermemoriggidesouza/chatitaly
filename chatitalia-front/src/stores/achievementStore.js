import { create } from 'zustand'

export const useAchievementStore = create((set) => ({
  achievement: null,
  showThemeCompleted: (newTheme) => set({ achievement: { newTheme: newTheme || '' } }),
  clearAchievement: () => set({ achievement: null }),
}))
