import { NextFunction, Request, Response } from 'express';
import { getAuth } from '@clerk/express';
import { mongoDb } from '../infra/mongodb';

export function requirePremium() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = getAuth(req);
      const user = await mongoDb.findOne('users', { userId });
      if (user?.premium !== true) return res.status(403).json({ error: 'premium required' });
      if (!user.whatsConfig?.phone) return res.status(403).json({ error: 'phone required' });
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
