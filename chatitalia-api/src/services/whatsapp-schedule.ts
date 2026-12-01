import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { config as llmConfig, whatsSchedule as scheduleConfig } from '../config';
import { LLMService } from '../infra/llm';
import { mongoDb } from '../infra/mongodb';
import { captureElement } from '../infra/screenshot';
import { User, WhatsSchedule } from '../infra/models/user';
import { wahaService } from '../infra/waha';
import logger from '../logger';
import { buildVerbExamplesSystemPrompt, VerbExamplesSchema, VerbExamplesType } from '../prompts/verb-examples';
import { TTSService } from '../infra/tts';
import { appendToConversation } from './whatsapp-conversation';
import { buildDailyQuestionSystemPrompt, DailyQuestionSchema, DailyQuestionType } from '../prompts/daily-question';

const HOUR_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_WHATS_TIMEZONE = 'America/Sao_Paulo';
export const DEFAULT_WHATS_CONFIGS: WhatsSchedule[] = [
  { type: 'verbs', weekDays: [1, 2, 3, 4, 5], hour: '08:00' },
  { type: 'lesson', weekDays: [1, 2, 3, 4, 5], hour: '08:30' },
];

export function localNow(timezone: string, date: Date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';

    return {
      weekday: WEEKDAYS.indexOf(get('weekday')),
      minutes: Number(get('hour')) * 60 + Number(get('minute')),
      dateKey: `${get('year')}-${get('month')}-${get('day')}`,
    };
  } catch {
    return null;
  }
}

export function isDue(
  config: WhatsSchedule,
  timezone: string,
  lastSentDate: string | undefined,
  date: Date = new Date(),
): boolean {
  if (!HOUR_PATTERN.test(config.hour || '')) return false;

  const now = localNow(timezone, date);
  if (!now) return false;
  if (!config.weekDays?.includes(now.weekday)) return false;
  if (lastSentDate === now.dateKey) return false;

  const [hour, minute] = config.hour.split(':').map(Number);
  const late = now.minutes - (hour * 60 + minute);
  return late >= 0 && late <= scheduleConfig.catchUpMinutes;
}

export type MessagePart = { text: string; imageBase64?: string; voiceBase64?: string };

export type ScheduledMessage = { parts: MessagePart[]; readVerbs?: string[] };

export async function pickNextVerb(readVerbs: string[] = []): Promise<{ verb: any; readVerbs: string[] } | null> {
  const verbs = (await mongoDb.find<any[]>('verbs', {})).sort(
    (a, b) =>
      (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
      String(a.infinitive ?? '').localeCompare(String(b.infinitive ?? ''), 'it'),
  );
  if (!verbs.length) return null;

  const unread = verbs.find((verb) => !readVerbs.includes(verb.infinitive));
  if (unread) return { verb: unread, readVerbs: [...readVerbs, unread.infinitive] };

  return { verb: verbs[0], readVerbs: [verbs[0].infinitive] };
}

const VERB_TENSES: { key: keyof VerbExamplesType; label: string }[] = [
  { key: 'presente', label: 'Presente' },
  { key: 'passatoProssimo', label: 'Pretérito perfeito' },
  { key: 'imperfetto', label: 'Pretérito imperfeito' },
  { key: 'futuro', label: 'Futuro simples' },
  { key: 'condizionale', label: 'Pedir' },
  { key: 'imperativo', label: 'Instrução' },
];

async function getVerbExamples(verb: any): Promise<VerbExamplesType> {
  if (VERB_TENSES.every(({ key }) => verb.examples?.[key]?.italian)) return verb.examples;

  const response = await new LLMService(llmConfig.responseModel).generatedStructure<VerbExamplesType>(
    buildVerbExamplesSystemPrompt(verb.infinitive, verb.translation, verb.auxiliary),
    'Write the example sentences.',
    VerbExamplesSchema,
  );
  if (!response.success || !response.data) {
    throw new Error(`Failed to generate verb examples: ${response.error}`);
  }

  await mongoDb.updateOne('verbs', { verbId: verb.verbId }, { $set: { examples: response.data } });
  return response.data;
}

async function getVerbAudio(infinitive: string, italianSentences: string[]): Promise<string | undefined> {
  const directory = path.join(process.cwd(), 'uploads', 'verb-audio');
  const file = path.join(directory, `${infinitive}.wav`);
  if (existsSync(file)) return (await readFile(file)).toString('base64');

  const dataUri = await new TTSService().synthesize(italianSentences.join(' '));
  const wavBase64 = dataUri.split(',')[1];
  if (!wavBase64) return undefined;

  await mkdir(directory, { recursive: true });
  await writeFile(file, Buffer.from(wavBase64, 'base64'));
  return wavBase64;
}

async function getVerbCardImage(infinitive: string): Promise<string> {
  const directory = path.join(process.cwd(), 'uploads', 'verb-cards');
  const file = path.join(directory, `${infinitive}.png`);
  if (existsSync(file)) return (await readFile(file)).toString('base64');

  const url = `${scheduleConfig.appUrl}/verbs/card?verb=${encodeURIComponent(infinitive)}`;
  const image = await captureElement(url, '.verb-card');
  await mkdir(directory, { recursive: true });
  await writeFile(file, image);
  logger.info({ infinitive, bytes: image.length }, 'Print do cartão do verbo gerado');

  return image.toString('base64');
}

const CAPTION_LIMIT = 1000;

export async function buildVerbsMessage(user: User): Promise<ScheduledMessage | null> {
  const next = await pickNextVerb(user.whatsReadVerbs);
  if (!next) return null;
  const { verb, readVerbs } = next;

  const infinitive = String(verb.infinitive);
  const examples = await getVerbExamples(verb);
  const link = `${scheduleConfig.appUrl}/verbs/card?verb=${encodeURIComponent(infinitive)}`;

  const text = [
    `🇮🇹 *Verbo del giorno: ${infinitive}* (${verb.translation})`,
    ``,
    ...VERB_TENSES.map(({ key, label }) => `*${label}:* ${examples[key].italian}\n_${examples[key].portuguese}_`),
    ``,
    `Agora é a sua vez: escreva frases com *${infinitive}* que o Don corrige.`,
  ].join('\n');

  const voiceBase64 = await getVerbAudio(
    infinitive,
    VERB_TENSES.map(({ key }) => examples[key].italian),
  ).catch(() => undefined);

  let imageBase64: string | undefined;
  try {
    imageBase64 = await getVerbCardImage(infinitive);
  } catch (error: any) {
    logger.warn({ infinitive, error: error.message }, 'Print do cartão falhou; enviando só o texto');
  }

  if (!imageBase64) return { parts: [{ text: `${text}\n\nConjugação completa: ${link}`, voiceBase64 }], readVerbs };
  if (text.length <= CAPTION_LIMIT) return { parts: [{ text, imageBase64, voiceBase64 }], readVerbs };
  return { parts: [{ text: `🇮🇹 *Verbo del giorno: ${infinitive}*`, imageBase64 }, { text, voiceBase64 }], readVerbs };
}

export async function pickThemeOfTheDay(user: User & { bookId?: string }, dateKey: string) {
  const bookLessons = (await mongoDb.find<any[]>('lessons', { bookId: user.bookId }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const concluded = new Set(
    (user.lessons ?? []).filter((lesson) => lesson.finalConsiderations).map((lesson) => lesson.lessonId),
  );

  const currentIndex = bookLessons.findIndex((lesson) => !concluded.has(lesson.lessonId));
  const reached = currentIndex === -1 ? bookLessons : bookLessons.slice(0, currentIndex + 1);

  const pool: { lessonId: string; lesson: string; theme: string; description: string }[] = [];
  for (const lesson of reached) {
    const themes = await mongoDb.find<any[]>('themes', { lessonId: lesson.lessonId });
    for (const item of themes) {
      if (item.theme) {
        pool.push({ lessonId: lesson.lessonId, lesson: lesson.title, theme: item.theme, description: item.description ?? '' });
      }
    }
  }
  if (!pool.length) return null;

  const dayNumber = Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / DAY_MS);
  return pool[dayNumber % pool.length];
}

export async function buildQuestionMessage(
  user: User & { bookId?: string },
  dateKey: string,
): Promise<ScheduledMessage | null> {
  const current = await pickThemeOfTheDay(user, dateKey);
  if (!current) return null;

  const dayNumber = Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / DAY_MS);
  const response = await new LLMService(llmConfig.responseModel).generatedStructure<DailyQuestionType>(
    buildDailyQuestionSystemPrompt(user.level, current.theme, current.lesson, dayNumber, current.description),
    'Write the question of the day.',
    DailyQuestionSchema,
  );
  const question = response.data?.question?.trim();
  if (!response.success || !question) {
    throw new Error(`Failed to generate daily question: ${response.error}`);
  }

  const text = [
    `🇮🇹 *Domanda del giorno*`,
    `_${current.theme}_`,
    ``,
    ...(current.description ? [current.description.trim(), ``, `*Domanda:*`] : []),
    question,
    ``,
    `Responda por texto ou áudio que o Don corrige.`,
    ``,
    `📚 Estude a lição no app: ${scheduleConfig.appUrl}/lesson-time?lessonId=${encodeURIComponent(current.lessonId)}`,
    `Para avançar nos temas, pratique pelo aplicativo: é lá que o seu progresso conta.`,
  ].join('\n');

  return { parts: [{ text }] };
}

const randomPause = () =>
  new Promise((resolve) => setTimeout(resolve, 1500 + Math.random() * 2500));

const shortPause = () => new Promise((resolve) => setTimeout(resolve, 800 + Math.random() * 1200));

export async function sendPart(chatId: string, part: MessagePart) {
  if (part.imageBase64) await wahaService.sendImage(chatId, part.imageBase64, part.text);
  else await wahaService.sendText(chatId, part.text);
  if (part.voiceBase64) await wahaService.sendVoice(chatId, part.voiceBase64);
}

export async function runScheduleTick(date: Date = new Date()): Promise<{ sent: number; failed: number }> {
  const users = await mongoDb.find<any[]>('users', {
    premium: true,
    'whatsConfig.phone': { $nin: ['', null] },
    'whatsConfig.configs.0': { $exists: true },
  });

  let sent = 0;
  let failed = 0;
  for (const user of users) {
    const { phone, timezone, configs } = user.whatsConfig;

    for (const config of configs as WhatsSchedule[]) {
      if (!isDue(config, timezone, user.whatsLastSent?.[config.type], date)) continue;

      const { dateKey } = localNow(timezone, date)!;
      const lastSentField = `whatsLastSent.${config.type}`;

      const claim = await mongoDb.updateOne(
        'users',
        { userId: user.userId, [lastSentField]: { $ne: dateKey } },
        { $set: { [lastSentField]: dateKey } },
      );
      if (claim.modifiedCount === 0) continue;

      try {
        const message: ScheduledMessage | null = config.type === 'verbs'
          ? await buildVerbsMessage(user)
          : await buildQuestionMessage(user, dateKey);
        if (!message) {
          logger.info({ userId: user.userId, type: config.type }, 'WhatsApp agendado: nada pra enviar');
          continue;
        }

        const chatId = await wahaService.findChatId(phone);
        if (!chatId) throw new Error('phone is not on WhatsApp');

        const [first, ...rest] = message.parts;
        await sendPart(chatId, first);
        for (const part of rest) {
          await shortPause();
          await sendPart(chatId, part).catch((error: any) => {
            logger.warn({ userId: user.userId, type: config.type, error: error.message }, 'Uma das mensagens do envio falhou');
          });
        }
        if (message.readVerbs) {
          await mongoDb.updateOne('users', { userId: user.userId }, { $set: { whatsReadVerbs: message.readVerbs } });
        }
        await appendToConversation(user.userId, dateKey, [
          { role: 'assistant', content: message.parts.map((part) => part.text).join('\n\n') },
        ]);

        sent++;
        logger.info({ userId: user.userId, type: config.type }, 'WhatsApp agendado enviado');
      } catch (error: any) {
        failed++;
        await mongoDb.updateOne(
          'users',
          { userId: user.userId, [lastSentField]: dateKey },
          { $unset: { [lastSentField]: '' } },
        );
        logger.error({ userId: user.userId, type: config.type, error: error.message }, 'Falha no WhatsApp agendado');
      }

      await randomPause();
    }
  }

  return { sent, failed };
}
