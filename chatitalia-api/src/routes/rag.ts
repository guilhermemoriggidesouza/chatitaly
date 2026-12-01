import express, { Request, Response } from 'express';
import logger from '../logger';
import { extractFullPdfText } from '../utils/pdf-text';
import { ragService } from '../services/rag-service';
import { mongoDb } from '../infra/mongodb';

const router = express.Router();

router.post('/process', async (req: Request, res: Response) => {
  const { fileUri, bookId } = req.body || {};
  if (!fileUri || !bookId) {
    res.status(400).json({ error: 'fileUri and bookId are required' });
    return;
  }

  try {
    const text = await extractFullPdfText(fileUri);
    const result = await ragService.ingest(bookId, text);
    res.status(200).json(result);
  } catch (error: any) {
    logger.error({ error: error.message, bookId, fileUri }, 'RAG ingest falhou');
    res.status(500).json({ error: 'RAG ingest failed', detail: error.message });
  }
});

router.post('/backfill-lessons', async (_req: Request, res: Response) => {
  try {
    const lessons = await mongoDb.find<any[]>('lessons', { status: 'PROCESSED' });

    let processed = 0;
    const failed: { lessonId: string; error: string }[] = [];

    for (const lesson of lessons) {
      if (!lesson.lessonContent) continue;
      try {
        await ragService.ingest(lesson.lessonId, lesson.lessonContent);
        processed++;
      } catch (error: any) {
        failed.push({ lessonId: lesson.lessonId, error: error.message });
        logger.error({ lessonId: lesson.lessonId, error: error.message }, 'Backfill RAG de lição falhou');
      }
    }

    res.status(200).json({ total: lessons.length, processed, failed });
  } catch (error: any) {
    logger.error({ error: error.message }, 'Backfill de lições falhou');
    res.status(500).json({ error: 'Lesson RAG backfill failed', detail: error.message });
  }
});

export default router;
