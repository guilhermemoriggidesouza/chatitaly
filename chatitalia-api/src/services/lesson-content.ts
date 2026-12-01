import { mongoDb } from '../infra/mongodb';
import logger from '../logger';

export async function getThemeContent(themeId: string | undefined, lessonId: string | undefined): Promise<string> {
  try {
    if (themeId) {
      const theme = await mongoDb.findOne('themes', { themeId });
      if (theme?.description) return theme.description;
    }
    if (!lessonId) return '';
    const lesson = await mongoDb.findOne('lessons', { lessonId });
    return lesson?.lessonContent ?? '';
  } catch (error: any) {
    logger.error({ themeId, lessonId, error: error.message }, 'Falha ao buscar conteúdo do tema');
    return '';
  }
}
