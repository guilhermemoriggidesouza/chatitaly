import { mongoDb } from '../infra/mongodb';
import { phoneVariants, wahaService } from '../infra/waha';
import logger from '../logger';

export async function checkPhone(phone: string, userId: string): Promise<{ status: number; message: string } | null> {
  const owner = await mongoDb.findOne('users', {
    'whatsConfig.phone': { $in: phoneVariants(phone) },
    userId: { $ne: userId },
  });
  if (owner) return { status: 409, message: 'phone already in use' };

  try {
    if (!(await wahaService.findChatId(phone))) return { status: 422, message: 'phone is not on WhatsApp' };
  } catch (error: any) {
    logger.warn({ userId, error: error.message }, 'Celular salvo sem conferir: WAHA indisponível');
  }
  return null;
}
