import { z } from 'zod/v3';

const example = () => z.object({
    italian: z.string(),
    portuguese: z.string(),
});

export const VerbExamplesSchema = z.object({
    presente: example(),
    passatoProssimo: example(),
    imperfetto: example(),
    futuro: example(),
    condizionale: example(),
    imperativo: example(),
});

export type VerbExamplesType = z.infer<typeof VerbExamplesSchema>;

export const buildVerbExamplesSystemPrompt = (infinitive: string, translation: string, auxiliary: string) => {
    return [
        `You write example sentences for an Italian verb, for a BRAZILIAN student. Each sentence will also be read aloud.`,
        ``,
        `- Verb: ${infinitive} (${translation}). Auxiliary in compound tenses: ${auxiliary}.`,
        `- Write ONE short, natural, everyday sentence for each tense below, always using THIS verb conjugated in that tense. Simple vocabulary. Double-check every conjugation.`,
        `  - "presente": presente indicativo.`,
        `  - "passatoProssimo": passato prossimo (${auxiliary} + participio${auxiliary === 'essere' ? ', agreeing with the subject' : ''}).`,
        `  - "imperfetto": imperfetto indicativo, describing a habit or a situation in the past.`,
        `  - "futuro": futuro semplice.`,
        `  - "condizionale": condizionale presente used to ASK for something politely or express a wish.`,
        `  - "imperativo": imperativo (tu or voi) used to give an instruction.`,
        `- Use different subjects and situations across the sentences.`,
        `- "italian": the sentence in Italian. "portuguese": its translation in Brazilian Portuguese.`,
    ].join('\n');
};
