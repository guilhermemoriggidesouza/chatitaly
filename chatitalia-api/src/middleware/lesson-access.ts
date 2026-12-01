import { NextFunction, Request, Response } from 'express';
import { getAuth } from '@clerk/express';
import { mongoDb } from '../infra/mongodb';
import { getFreeLessonId } from '../services/lesson-access';

const denyAccess = (res: Response) => res.status(403).json({ error: 'premium required' });

const isPremium = async (req: Request) => {
  const user = await mongoDb.findOne('users', { userId: getAuth(req).userId });
  return Boolean(user?.premium);
};

export function requireLessonAccess() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (await isPremium(req)) return next();

      const lesson = await mongoDb.findOne('lessons', { lessonId: req.params.lessonId });
      if (!lesson) return next();
      if ((await getFreeLessonId(lesson.bookId)) !== lesson.lessonId) return denyAccess(res);

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export function requireChatAccess() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (await isPremium(req)) return next();

      const { lessonId, themeId } = req.body;
      if (typeof lessonId !== 'string' || typeof themeId !== 'string') return denyAccess(res);

      const theme = await mongoDb.findOne('themes', { themeId, lessonId });
      const lesson = theme && (await mongoDb.findOne('lessons', { lessonId }));
      if (!lesson || (await getFreeLessonId(lesson.bookId)) !== lessonId) return denyAccess(res);

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
