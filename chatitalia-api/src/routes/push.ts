import express, { Request, Response } from 'express';
import { getAuth } from '@clerk/express';
import { requireAuth } from '../middleware/auth';
import { push as pushConfig } from '../config';
import { isValidSubscription, removeSubscription, saveSubscription } from '../services/push';

const router = express.Router();

router.get('/public-key', (_req: Request, res: Response) => {
  if (!pushConfig.publicKey) {
    res.status(503).json({ error: 'push indisponível' });
    return;
  }
  res.json({ publicKey: pushConfig.publicKey });
});

router.post('/subscribe', requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  const subscription = req.body?.subscription;
  if (!userId || !isValidSubscription(subscription)) {
    res.status(400).json({ error: 'inscrição inválida' });
    return;
  }
  const saved = await saveSubscription(userId, subscription);
  if (!saved) {
    res.status(404).json({ error: 'user not found' });
    return;
  }
  res.status(200).json({ ok: true });
});

router.post('/unsubscribe', requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  const endpoint = String(req.body?.endpoint ?? '');
  if (userId && endpoint) await removeSubscription(userId, endpoint);
  res.status(200).json({ ok: true });
});

export default router;
