let cachedVoices = []

function refreshVoices() {
  if (!('speechSynthesis' in window)) return
  const list = window.speechSynthesis.getVoices()
  if (list && list.length) cachedVoices = list
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices()
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices)
}

function pickItalianVoice() {
  const voices = cachedVoices.length ? cachedVoices : (window.speechSynthesis?.getVoices() || [])
  const isIt = (v) => /^it([-_]|$)/i.test(v.lang || '')
  return (
    voices.find((v) => isIt(v) && /diego|luca|cosimo|paolo|male|maschile|man\b/i.test(v.name || '')) ||
    voices.find((v) => isIt(v)) ||
    voices.find((v) => /^it/i.test(v.lang || '')) ||
    null
  )
}

export const voiceService = {
  createSpeechRecognition(callbacks = {}) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      return null
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'it-IT'

    recognition._manualStop = false
    recognition._finalText = ''
    recognition._committedFinals = 0

    recognition.onstart = (event) => {
      callbacks.onStart?.(event)
    }

    recognition.onresult = (event) => {
      if (event.results.length < recognition._committedFinals) {
        recognition._committedFinals = 0
      }

      let interim = ''
      for (let i = 0; i < event.results.length; i += 1) {
        const chunk = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          if (i >= recognition._committedFinals) {
            recognition._finalText = `${recognition._finalText} ${chunk}`.replace(/\s+/g, ' ').trim()
            recognition._committedFinals = i + 1
          }
        } else {
          interim += chunk
        }
      }

      const transcriptText = `${recognition._finalText} ${interim}`.replace(/\s+/g, ' ').trim()
      callbacks.onResult?.({ transcriptText, event })
    }

    recognition.onerror = (event) => {
      if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event.error)) {
        recognition._manualStop = true
      }
      callbacks.onError?.(event)
    }

    recognition.onend = (event) => {
      if (!recognition._manualStop) {
        try {
          recognition.start()
        } catch {
          callbacks.onEnd?.(event)
        }
        return
      }
      callbacks.onEnd?.(event)
    }

    return recognition
  },

  startListening(recognition) {
    if (!recognition) {
      return false
    }

    voiceService.stopSpeaking()

    recognition._manualStop = false
    recognition._finalText = ''
    recognition._committedFinals = 0

    try {
      recognition.start()
      return true
    } catch {
      return false
    }
  },

  stopListening(recognition) {
    if (!recognition) {
      return
    }

    recognition._manualStop = true

    try {
      recognition.stop()
    } catch {
    }
  },

  extractTranscript(event) {
    let transcriptText = ''

    for (let i = 0; i < event.results.length; i += 1) {
      transcriptText += event.results[i][0].transcript
    }

    return transcriptText.trim()
  },

  speakItalian(text, callbacks = {}) {
    if (!('speechSynthesis' in window) || !text) {
      return null
    }

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'it-IT'
    utterance.rate = 1
    utterance.pitch = 0.9

    const voice = pickItalianVoice()
    if (voice) {
      utterance.voice = voice
      utterance.lang = voice.lang || 'it-IT'
    }

    if (callbacks.onStart) {
      utterance.onstart = callbacks.onStart
    }

    if (callbacks.onEnd) {
      utterance.onend = callbacks.onEnd
    }

    if (callbacks.onError) {
      utterance.onerror = callbacks.onError
    }

    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)

    return utterance
  },

  stopSpeaking() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  },
  
}
