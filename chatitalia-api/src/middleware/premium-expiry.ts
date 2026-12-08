import { NextFunction, Request, Response } from 'express';
import { getAuth } from '@clerk/express';
import { mongoDb } from '../infra/mongodb';
import logger from '../logger';
import { buildGiftExpiredEmail, sendEmail, userEmail } from '../services/premium-gift';

async function notifyExpired(userId: string) {
  const user: any = await mongoDb.findOne('users', { userId });
  if (!user) return;
  const to = await userEmail(user);
  if (!to) return;
  await sendEmail(to, buildGiftExpiredEmail(user.name));
  logger.info({ userId, to }, 'Presente premium: aviso de fim enviado');
}

export function expirePremium() {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const { userId } = getAuth(req);
      if (!userId) return next();

      const now = new Date().toISOString();
      const result = await mongoDb.updateOne(
        'users',
        { userId, premium: true, premiumExpiresAt: { $lte: now } },
        { $set: { premium: false, premiumExpiredAt: now }, $unset: { premiumExpiresAt: '' } },
      );

      if (result.modifiedCount > 0) {
        logger.info({ userId }, 'Presente premium: prazo acabou, premium desativado');
        notifyExpired(userId).catch((error: any) => {
          logger.error({ userId, error: error.message }, 'Presente premium: falha ao enviar o aviso de fim');
        });
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
