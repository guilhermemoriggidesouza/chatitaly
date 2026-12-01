import crypto from 'crypto';

export function generateLessonHash(title: string): string {
  return crypto.createHash('sha256').update(title).digest('hex');
}
