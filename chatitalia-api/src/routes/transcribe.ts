import express, { Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { requirePremium } from '../middleware/access';
import { STTService } from '../infra/stt';
import logger from '../logger';

const router = express.Router();

router.post(
  '/',
  requireAuth(),
  requirePremium(),
  express.raw({ type: () => true, limit: '25mb' }),
  async (req: Request, res: Response) => {
    const audio = req.body as Buffer;
    if (!audio || !audio.length) {
      res.status(400).json({ error: 'áudio vazio' });
      return;
    }

    try {
      const context = String(req.query.context ?? '').slice(0, 600);
      const text = await new STTService().transcribe(audio, 'audio/wav', context || undefined);
      res.json({ text });
    } catch (err: any) {
      logger.error({ err: err?.message }, 'Falha na transcrição');
      res.status(502).json({ error: 'transcription_failed' });
    }
  },
);

export default router;
