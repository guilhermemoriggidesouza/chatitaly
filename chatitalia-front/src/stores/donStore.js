import { create } from 'zustand'

const initialPayload = {
  toListen: '',
  lessonId: '',
  audio: '',
}

export const useDonStore = create((set) => ({
  donEvent: initialPayload,
  triggerDon: (payload) =>
    set({
      donEvent: {
        toListen: payload?.toListen ?? '',
        lessonId: payload?.lessonId ?? '',
        audio: payload?.audio ?? '',
      },
    }),
  resetDonEvent: () => set({ donEvent: initialPayload }),
}))
