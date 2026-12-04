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
    `You split an Italian lesson for Brazilian students into the themes the student will practice in conversation, one by one.`,
    ``,
    `## "themes"`,
    `- One theme per teachable point of the lesson, in the lesson's order. The number of themes follows the lesson: usually 4 to 6, up to 7 for a dense lesson, fewer for a short one.`,
    `- One subject per theme. Never merge unrelated points into one theme (e.g. greetings and the use of tu/Lei are two themes; numbers and the questions about phone and address are two themes, unless the numbers are only used for that).`,
    `- Cover every important point the lesson teaches (grammar, key vocabulary sets, pronunciation, communicative functions). Only drop tiny details, review boxes and exam tips.`,
    `- Each theme must be something the student can practice by talking (a structure, a set of words, a communicative situation).`,
    `- "italianName": short name of the theme, entirely in ITALIAN. The lesson's headings are in Portuguese: never copy them, translate the topic into Italian (e.g. heading "Acento tônico e acento gráfico" -> "l'accento tonico e grafico"; "D e G: sons diferentes" -> "la pronuncia di d e g"; "O verbo ser" -> "il verbo essere"; "Apresentar-se" -> "presentarsi").`,
    ``,
    `## "description"`,
    `A short lesson on that one theme, in Brazilian Portuguese, for a student who does not want to read the whole chapter. It teaches like a good teacher in one minute: clear, didactic and complete for that theme, but with no extra words. It is not a reference sheet.`,
    `Follow this order, with a blank line between the parts:`,
    `1. When and why you use it, in 1 or 2 plain sentences (compare with Portuguese when it helps).`,
    `2. The rule or the forms, complete: if the student needs a whole set (a full conjugation, the numbers 0 to 20, the articles), give the whole set in a compact form (one line or a short list). Never cut a set in half.`,
    `3. 2 examples in Italian, each followed by the translation, on separate lines.`,
    `4. One line with the typical mistake of Brazilians or a tip, only if the lesson has a useful one.`,
    `60 to 110 words. WhatsApp formatting only: *bold* and simple "- " lists. No Markdown headings, no tables, no links.`,
    `Use only what the lesson teaches and never contradict it (forms, meanings, when to use each expression). Do not mention a structure the theme does not explain.`,
    `Every rule and example must be correct Italian, and every translation correct Portuguese: double-check conjugations, genders, agreement, accents and that no Italian word is left inside a translation.`,
].join('\n');
