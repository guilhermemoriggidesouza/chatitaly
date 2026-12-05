import { create } from 'zustand'

const OPEN_KEY = 'routine-player-date'
const SENTENCES_KEY = 'routine-verb-sentences'
export const VERB_SENTENCES_REQUIRED = 2

const readSentences = () => {
  try {
    return JSON.parse(localStorage.getItem(SENTENCES_KEY)) || { date: '', count: 0 }
  } catch {
    return { date: '', count: 0 }
  }
}

const writeSentences = (value) => {
  try {
    localStorage.setItem(SENTENCES_KEY, JSON.stringify(value))
  } catch {
    return
  }
}

const LESSON_TALK_KEY = 'routine-lesson-talk-date'

const readLessonTalk = () => {
  try {
    return localStorage.getItem(LESSON_TALK_KEY) || ''
  } catch {
    return ''
  }
}

const writeLessonTalk = (date) => {
  try {
    if (date) localStorage.setItem(LESSON_TALK_KEY, date)
    else localStorage.removeItem(LESSON_TALK_KEY)
  } catch {
    return
  }
}

export const sentencesFor = (verbSentences, date) => (verbSentences.date === date ? verbSentences.count : 0)

export const readOpenRoutineDate = () => {
  try {
    return localStorage.getItem(OPEN_KEY) || ''
  } catch {
    return ''
  }
}

const writeOpenRoutineDate = (date) => {
  try {
    if (date) localStorage.setItem(OPEN_KEY, date)
    else localStorage.removeItem(OPEN_KEY)
  } catch {
    return
  }
}

export const useRoutineStore = create((set) => ({
  today: null,
  scoreboard: null,
  playerOpen: false,
  celebration: null,
  verbSentences: readSentences(),
  lessonTalkDate: readLessonTalk(),
  markLessonTalkDone: (date) => {
    writeLessonTalk(date)
    set({ lessonTalkDate: date })
  },
  countVerbSentence: (date) =>
    set((state) => {
      const verbSentences = { date, count: sentencesFor(state.verbSentences, date) + 1 }
      writeSentences(verbSentences)
      return { verbSentences }
    }),
  resetVerbSentences: () => {
    const verbSentences = { date: '', count: 0 }
    writeSentences(verbSentences)
    writeLessonTalk('')
    set({ verbSentences, lessonTalkDate: '' })
  },
  setStatus: ({ today, scoreboard }) =>
    set((state) => ({
      today: today === undefined ? state.today : today,
      scoreboard: scoreboard === undefined ? state.scoreboard : scoreboard,
    })),
  openPlayer: (today) => {
    writeOpenRoutineDate(today?.date)
    set({ today, playerOpen: true })
  },
  closePlayer: () => {
    writeOpenRoutineDate('')
    set({ playerOpen: false })
  },
  celebrate: (celebration) => set({ celebration }),
  clearCelebration: () => set({ celebration: null }),
}))
