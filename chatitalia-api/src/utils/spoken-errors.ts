const COMBINING_MARKS = /[̀-ͯ]/g;
const SPEECH_IRRELEVANT_PUNCT = /[.,!?;:…"'`«»~()\[\]{}\/\\_*–—-]/g;
export const normalizeForSpeech = (value: string): string =>
  (value || '')
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(SPEECH_IRRELEVANT_PUNCT, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const isWritingOnlyError = (error: { original?: string; correction?: string }): boolean => {
  const original = normalizeForSpeech(error?.original ?? '');
  const correction = normalizeForSpeech(error?.correction ?? '');
  return original.length > 0 && original === correction;
};

export const normalizeForItalianSound = (value: string): string =>
  normalizeForSpeech(value)
    .replace(/ch/g, 'K')
    .replace(/gh/g, 'G')
    .replace(/h/g, '')
    .replace(/q|k|c(?![ei])/g, 'K')
    .replace(/g(?![eiln])/g, 'G')
    .replace(/z/g, 's')
    .replace(/[jy]/g, 'i')
    .replace(/\s+/g, '')
    .replace(/(.)\1+/g, '$1');

export const isSameSoundError = (error: { original?: string; correction?: string }): boolean => {
  const original = normalizeForItalianSound(error?.original ?? '');
  const correction = normalizeForItalianSound(error?.correction ?? '');
  return original.length > 0 && original === correction;
};
