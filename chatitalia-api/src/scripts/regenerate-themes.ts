import 'dotenv/config';
import { v4 as uuidv4 } from 'uuid';
import { mongoDb } from '../infra/mongodb';
import { LLMService } from '../infra/llm';
import { LESSON_THEMES_SYSTEM_PROMPT, LessonThemesSchema, LessonThemesType } from '../prompts/lesson-themes';

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const optionValue = (name: string) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const MODEL = optionValue('--model') || 'anthropic/claude-opus-5.5';
const ONLY_LESSON = optionValue('--lesson');

(async () => {
  await mongoDb.connect();
  try {
    const database = process.env.MONGODB_DB_NAME || 'chatitalia';
    const host = (process.env.MONGODB_URI || '').replace(/^.*@/, '').replace(/[/?].*$/, '') || 'localhost';
    console.log(`banco: ${host}/${database} | modelo: ${MODEL} | ${APPLY ? 'APLICANDO' : 'simulação (use --apply para salvar)'}`);

    const filter: Record<string, any> = { status: 'PROCESSED' };
    if (ONLY_LESSON) filter.lessonId = ONLY_LESSON;
    const lessons = (await mongoDb.find<any[]>('lessons', filter))
      .filter((lesson) => lesson.lessonContent)
      .sort((a, b) => String(a.bookId).localeCompare(String(b.bookId)) || (a.order ?? 0) - (b.order ?? 0));

    console.log(`lições: ${lessons.length}`);
    const llm = new LLMService(MODEL);
    const regeneratedIds: string[] = [];
    let before = 0;
    let after = 0;
    const failed: string[] = [];

    for (const lesson of lessons) {
      const oldThemes = await mongoDb.find<any[]>('themes', { lessonId: lesson.lessonId });
      const response = await llm.generatedStructure<LessonThemesType>(
        LESSON_THEMES_SYSTEM_PROMPT,
        lesson.lessonContent,
        LessonThemesSchema,
      );
      const themes = response.data?.themes ?? [];

      if (!response.success || !themes.length) {
        failed.push(lesson.title || lesson.lessonId);
        console.log(`\n✗ ${lesson.title}: falhou (${response.error ?? 'sem temas'}), temas antigos mantidos`);
        continue;
      }

      before += oldThemes.length;
      after += themes.length;
      console.log(`\n${lesson.title}: ${oldThemes.length} → ${themes.length} temas`);
      for (const theme of themes) {
        const words = theme.description.split(/\s+/).filter(Boolean).length;
        console.log(`  - ${theme.italianName} (${words} palavras)`);
        if (!APPLY) console.log(theme.description.replace(/^/gm, '      '));
      }

      if (!APPLY) continue;

      await mongoDb.deleteMany('themes', { lessonId: lesson.lessonId });
      for (const { italianName, description } of themes) {
        await mongoDb.insertOne('themes', {
          themeId: uuidv4(),
          lessonId: lesson.lessonId,
          theme: italianName,
          description,
          createdAt: new Date().toISOString(),
        });
      }
      regeneratedIds.push(lesson.lessonId);
    }

    console.log(`\ntotal: ${before} → ${after} temas | falhas: ${failed.length ? failed.join(', ') : 'nenhuma'}`);

    if (!APPLY) return;

    const lessonIds = regeneratedIds;
    const users = await mongoDb.find<any[]>('users', { 'lessons.lessonId': { $in: lessonIds } });
    for (const user of users) {
      const userLessons = (user.lessons ?? []).map((userLesson: any) =>
        lessonIds.includes(userLesson.lessonId)
          ? { ...userLesson, themeIds: [], themeConsiderations: [] }
          : userLesson
      );
      await mongoDb.updateOne('users', { userId: user.userId }, { $set: { lessons: userLessons } });
    }
    console.log(`feito: ${regeneratedIds.length} lições com temas novos; progresso de temas zerado em ${users.length} usuário(s).`);
  } finally {
    await mongoDb.disconnect();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
