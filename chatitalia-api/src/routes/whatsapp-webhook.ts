import { createHmac, timingSafeEqual } from 'node:crypto';
import express, { Request, Response } from 'express';
import logger from '../logger';
import { waha as wahaConfig } from '../config';
import { mongoDb } from '../infra/mongodb';
import { phoneVariants, wahaService } from '../infra/waha';
import { STTService } from '../infra/stt';
import { buildGraph } from '../graphs/build-graph';
import { buildSpeechText } from '../prompts/language-mix';
import { appendToConversation, getConversationHistory } from '../services/whatsapp-conversation';
import { localNow } from '../services/whatsapp-schedule';

const router = express.Router();

const TEST_MESSAGE = 'teste';

async function messageText(
  message: any,
  lastDonMessage?: string,
): Promise<{ text: string; inputMode: 'audio' | 'text' }> {
  const text = String(message.body ?? '').trim();
  if (text) return { text, inputMode: 'text' };

  const mimetype = String(message.media?.mimetype ?? '');
  if (!message.hasMedia || !message.media?.url || !mimetype.startsWith('audio/')) {
    return { text: '', inputMode: 'text' };
  }

  const audio = await wahaService.downloadMedia(message.media.url);
  return { text: await new STTService().transcribe(audio, mimetype, lastDonMessage), inputMode: 'audio' };
}

async function handleIncomingMessage(event: any) {
  const message = event?.payload;
  if (event?.event !== 'message' || !message || message.fromMe) return;

  const phone = await wahaService.phoneFromChatId(String(message.from ?? ''));
  if (!phone) return;

  const user = await mongoDb.findOne('users', { 'whatsConfig.phone': { $in: phoneVariants(phone) } });
  if (user?.premium) {
    await replyWithDon(message, {
      userId: user.userId,
      level: user.level,
      name: user.name,
      timezone: user.whatsConfig?.timezone || 'America/Sao_Paulo',
    });
    return;
  }

  logger.info({ phone }, 'WhatsApp: número sem assinatura ativa, ignorado');
}

async function replyWithDon(
  message: any,
  student: { userId: string; level?: string; name?: string; timezone: string },
) {
  await wahaService.withTyping(message.from, async () => {
    const dateKey = localNow(student.timezone)?.dateKey ?? '';
    const history = await getConversationHistory(student.userId, dateKey);
    const lastDonMessage = [...history].reverse().find((m) => m.role !== 'user')?.content;

    const { text, inputMode } = await messageText(message, lastDonMessage);
    if (!text) return;

    const response = await buildGraph(mongoDb).invoke({
      messages: history,
      input: text,
      current: { userId: student.userId, level: student.level, studentName: student.name, inputMode },
    });

    const fr = response?.finalResponse;
    const reply = (fr?.response || '').trim();
    if (!reply) {
      logger.warn({ userId: student.userId }, 'WhatsApp: grafo não devolveu resposta');
      return;
    }

    const audio = await wahaService.sendTextAndVoice(message.from, reply, buildSpeechText(fr));
    logger.info({ userId: student.userId, audio }, 'WhatsApp: resposta do Don enviada');

    await appendToConversation(student.userId, dateKey, [
      { role: 'user', content: text },
      { role: 'assistant', content: reply },
    ]);
  });
}

if (!wahaConfig.webhookHmacKey) {
  logger.warn('WAHA_WEBHOOK_HMAC_KEY não definida: o webhook do WhatsApp aceita chamadas sem assinatura');
}

function hasValidSignature(req: Request): boolean {
  if (!wahaConfig.webhookHmacKey) return true;

  const rawBody: Buffer = (req as any).rawBody ?? Buffer.alloc(0);
  const expected = Buffer.from(createHmac('sha512', wahaConfig.webhookHmacKey).update(rawBody).digest('hex'));
  const received = Buffer.from(String(req.header('x-webhook-hmac') ?? '').toLowerCase());
  return expected.length === received.length && timingSafeEqual(expected, received);
}

router.post('/webhook', (req: Request, res: Response) => {
  if (!hasValidSignature(req)) {
    logger.warn({ ip: req.ip }, 'WhatsApp: webhook com assinatura inválida recusado');
    res.status(401).json({ error: 'invalid signature' });
    return;
  }

  res.status(200).json({ received: true });
  handleIncomingMessage(req.body).catch((error: any) => {
    logger.error({ error: error.message }, 'WhatsApp: falha ao tratar mensagem recebida');
  });
});

router.post('/send', async (_req: Request, res: Response) => {
  try {
    if (!wahaConfig.adminPhone) {
      res.status(500).json({ error: 'WAHA_ADMIN_PHONE not configured' });
      return;
    }

    const chatId = await wahaService.findChatId(wahaConfig.adminPhone);
    if (!chatId) {
      res.status(404).json({ error: 'phone is not on WhatsApp' });
      return;
    }

    const audio = await wahaService.sendTextAndVoice(chatId, TEST_MESSAGE);

    res.status(200).json({ sent: true, chatId, text: TEST_MESSAGE, audio });
  } catch (error: any) {
    logger.error({ error: error.message }, 'Envio de mensagem pelo WAHA falhou');
    res.status(502).json({ error: 'could not send WhatsApp message', detail: error.message });
  }
});

export default router;
