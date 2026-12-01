import express, { Request, Response } from 'express';
import { mongoDb } from '../infra/mongodb';
import { requireAuth } from '../middleware/auth';
import { requirePremium } from '../middleware/access';

const router = express.Router();

router.get('/', requireAuth(), requirePremium(), async (_req: Request, res: Response) => {
  const verbs = await mongoDb.find<any[]>('verbs', {});

  const ordered = verbs
    .slice()
    .sort((a, b) => String(a.infinitive ?? '').localeCompare(String(b.infinitive ?? ''), 'it'))
    .map((verb) => ({
      verbId: verb.verbId,
      infinitive: verb.infinitive,
      translation: verb.translation,
      auxiliary: verb.auxiliary,
      isc: Boolean(verb.isc),
    }));

  res.json({ verbs: ordered });
});

router.get('/:infinitive', async (req: Request, res: Response) => {
  const infinitive = String(req.params.infinitive ?? '').trim().toLowerCase();
  const verb = await mongoDb.findOne('verbs', { infinitive });

  if (!verb) {
    res.status(404).json({ error: 'verb not found' });
    return;
  }

  res.json({
    verbId: verb.verbId,
    infinitive: verb.infinitive,
    translation: verb.translation,
    auxiliary: verb.auxiliary,
    isc: Boolean(verb.isc),
  });
});

export default router;
