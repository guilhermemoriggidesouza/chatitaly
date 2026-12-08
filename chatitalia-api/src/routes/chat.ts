import express, { Request, Response } from 'express';
import logger from '../logger';
import { requireAuth, requireSelf } from '../middleware/auth';
import { buildGraph } from '../graphs/build-graph';
import { mongoDb } from '../infra/mongodb';
import { requireChatAccess } from '../middleware/lesson-access';
import { TTSService } from '../infra/tts';
import { buildSpeechText } from '../prompts/language-mix';
import { markActive } from '../services/push';
import { buildVerbPracticeContext } from '../prompts/verb-practice';
import { buildLessonPracticeContext } from '../prompts/lesson-practice';

const router = express.Router();

router.post('/', requireAuth(), requireSelf('userId', 'body'), requireChatAccess(), async (req: Request, res: Response) => {
  try {
    const userId = String(req.body.userId ?? '');
    markActive(userId);
    const [user] = await mongoDb.find<any[]>('users', { userId });
    const level = user?.level || req.body.level || 'A1';
    const bookId = user?.bookId || req.body.bookId;
    const practice = buildVerbPracticeContext(req.body.verbPractice) ?? buildLessonPracticeContext(req.body.lessonPractice);

    const chatState = {
      messages: req.body.history,
      input: req.body.newMessage,
      current: {
        userId,
        bookId,
        lessonId: practice ? undefined : req.body.lessonId,
        lesson: practice ? undefined : req.body.lesson,
        themeId: practice ? undefined : req.body.themeId,
        theme: practice ? practice.theme : req.body.theme,
        ...(practice ? { verbPractice: practice.content } : {}),
        level,
        studentName: user?.name,
        inputMode: req.body.inputMode === 'audio' ? 'audio' as const : 'text' as const,
      }
    };

    const graph = buildGraph(mongoDb);

    logger.info({
      ...chatState,
    }, 'Initial state')

    const response = await graph.invoke(chatState);

    let donAudio = '';
    try {
      // Áudio sempre em italiano; o texto (A1/A2) pode vir em português.
      const speechText = buildSpeechText(response?.finalResponse);
      donAudio = await new TTSService().synthesize(speechText);
    } catch {
      /* segue sem áudio */
    }

    res.json(donAudio ? { ...response, donAudio } : response);
  } catch (err: any) {
    logger.error(err, 'Error handling /chat');
    res.status(500).json({ error: err?.message || String(err) });
  }
});

export default router;
