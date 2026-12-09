export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window

if (canSpeak()) window.speechSynthesis.getVoices()

const italianVoice = () => {
  const voices = window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.lang?.toLowerCase().replace('_', '-').startsWith('it'))
  return voices.find((voice) => /google/i.test(voice.name)) || voices[0] || null
}

export function speakItalian(text, onEnd) {
  if (!canSpeak() || !text?.trim()) return
  const synth = window.speechSynthesis
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text.trim())
  utterance.lang = 'it-IT'
  const voice = italianVoice()
  if (voice) utterance.voice = voice
  utterance.rate = 0.95
  utterance.onend = onEnd
  utterance.onerror = onEnd
  synth.speak(utterance)
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel()
}
