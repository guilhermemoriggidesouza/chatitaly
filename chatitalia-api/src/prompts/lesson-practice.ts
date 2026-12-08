import { VerbPracticeContext } from './verb-practice';

const clip = (value: unknown, max: number) => String(value ?? '').trim().slice(0, max);

export const buildLessonPracticeContext = (raw: any): VerbPracticeContext | null => {
    const title = clip(raw?.title, 80);
    const phrases = (Array.isArray(raw?.phrases) ? raw.phrases : [])
        .slice(0, 12)
        .map((phrase: any) => ({ text: clip(phrase?.text, 200), translation: clip(phrase?.translation, 200) }))
        .filter((phrase: { text: string }) => phrase.text);
    if (!title || !phrases.length) return null;

    const goal = clip(raw?.goal, 300);
    const content = [
        `Lesson practice: the student is practicing a short lesson, not a book theme.`,
        ``,
        `### ${title}`,
        ...(goal ? [goal, ``] : []),
        ...phrases.map((phrase: { text: string; translation: string }) => `- ${phrase.text}${phrase.translation ? ` (${phrase.translation})` : ''}`),
        ``,
        `How to conduct it: use these sentences as your model. The final question must make the student say something about themselves using what this lesson teaches.`,
    ].join('\n');

    return { theme: title, content };
};
