import { mongoDb } from '../infra/mongodb';

export async function getFreeLessonId(bookId?: string): Promise<string | undefined> {
  if (!bookId) return undefined;
  const lessons = await mongoDb.find<any[]>('lessons', { bookId });
  const [first] = [...lessons].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return first?.lessonId;
}
