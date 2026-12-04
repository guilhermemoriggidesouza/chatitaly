import { z } from 'zod/v3';

// Temas da lição + uma descrição curta de cada um. A descrição vai na pergunta
// do dia do WhatsApp e é o conteúdo que o Don usa na conversa sobre o tema
// (no lugar da lição inteira).
export const LessonThemesSchema = z.object({
    themes: z.array(z.object({
        // "italianName" (e não "theme") deixa claro pro modelo que o nome é em
        // italiano: com "theme" ele copiava os títulos em português da lição.
        italianName: z.string(),
        description: z.string(),
    })),
});

export type LessonThemesType = z.infer<typeof LessonThemesSchema>;

export const LESSON_THEMES_SYSTEM_PROMPT = [
    `Split an Italian lesson for Brazilian students into themes to practice in conversation.`,
    ``,
    `"themes": one per real teachable point, in the lesson's order. The count comes only from the content, with no target. Points practiced together stay together (e.g. essere and avere); small items (a vocabulary box, one expression) go inside the theme they belong to. Never merge unrelated points.`,
    ``,
    `"italianName": short name in Italian. Translate the Portuguese headings, never copy them.`,
    ``,
    `"description": a one-minute mini lesson in Brazilian Portuguese, didactic and very short. Explain simply, give the forms the student needs (complete, never half a set) and 2 examples with translation. Free structure. WhatsApp formatting: *bold*, "- " lists and blank lines between blocks; no headings, tables or links.`,
    ``,
    `Use only what the lesson teaches and never contradict it. Italian and Portuguese must be correct.`,
].join('\n');
