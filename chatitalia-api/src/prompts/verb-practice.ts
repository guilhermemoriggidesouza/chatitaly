const clip = (value: unknown, max: number) => String(value ?? '').trim().slice(0, max);

export type VerbPracticeContext = { theme: string; content: string };

export const buildVerbPracticeContext = (raw: any): VerbPracticeContext | null => {
    const verbs = (Array.isArray(raw?.verbs) ? raw.verbs : [])
        .slice(0, 3)
        .map((verb: any) => ({
            infinitive: clip(verb?.infinitive, 40),
            translation: clip(verb?.translation, 60),
            examples: (Array.isArray(verb?.examples) ? verb.examples : [])
                .slice(0, 6)
                .map((example: any) => ({ italian: clip(example?.italian, 200), portuguese: clip(example?.portuguese, 200) }))
                .filter((example: { italian: string }) => example.italian),
        }))
        .filter((verb: { infinitive: string }) => verb.infinitive);
    if (!verbs.length) return null;

    const names = verbs.map((verb: { infinitive: string }) => verb.infinitive);
    const content = [
        `Verb practice of the day: the student is practicing these Italian verbs, not a lesson theme.`,
        ...verbs.flatMap((verb: { infinitive: string; translation: string; examples: { italian: string; portuguese: string }[] }) => [
            ``,
            `### ${verb.infinitive}${verb.translation ? ` (${verb.translation})` : ''}`,
            ...(verb.examples.length
                ? verb.examples.map((example) => `- ${example.italian}${example.portuguese ? ` (${example.portuguese})` : ''}`)
                : [`- (no example sentences: use simple everyday sentences)`]),
        ]),
        ``,
        `How to conduct it: use these verbs and the example sentences above as your model. The final question must make the student say a sentence of their own using one of these verbs (${names.join(', ')}), alternating verbs and tenses across turns.`,
    ].join('\n');

    return { theme: `Verbi del giorno: ${names.join(', ')}`, content };
};
