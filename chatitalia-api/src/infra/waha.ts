import { waha as wahaConfig } from '../config';
import { TTSService } from './tts';
import logger from '../logger';

export function phoneVariants(phone: string): string[] {
  const match = phone.match(/^55(\d{2})9?(\d{8})$/);
  return match ? [`55${match[1]}9${match[2]}`, `55${match[1]}${match[2]}`] : [phone];
}

export function normalizePhone(value: unknown): string | null {
  const raw = String(value ?? '').trim();
  const digits = raw.replace(/\D/g, '').replace(/^0+/, '');
  const hasCountryCode = raw.startsWith('+');
  const phone = !hasCountryCode && (digits.length === 10 || digits.length === 11) ? `55${digits}` : digits;
  return phone.length >= 11 && phone.length <= 15 ? phone : null;
}

const RETRY_DELAYS = [2000, 5000];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class WahaService {
  private async request<T = any>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await fetch(`${wahaConfig.baseURL}${path}`, {
          method,
          headers: {
            'X-Api-Key': wahaConfig.apiKey,
            ...(body ? { 'Content-Type': 'application/json' } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        });

        const text = await res.text();
        if (res.ok) return (text ? JSON.parse(text) : undefined) as T;

        const error: any = new Error(`waha ${res.status}: ${text.slice(0, 300)}`);
        error.retryable = res.status >= 500;
        throw error;
      } catch (error: any) {
        const retryable = error.retryable ?? true;
        if (!retryable || attempt >= RETRY_DELAYS.length) throw error;
        logger.warn({ path, attempt: attempt + 1, error: error.message.slice(0, 120) }, 'WAHA falhou; tentando de novo');
        await wait(RETRY_DELAYS[attempt]);
      }
    }
  }

  private ownPhone?: string;

  async botPhone(): Promise<string | null> {
    if (this.ownPhone) return this.ownPhone;
    const me = await this.request<{ id?: string }>('GET', `/api/sessions/${wahaConfig.session}/me`);
    const phone = me?.id?.split('@')[0]?.replace(/\D/g, '');
    if (phone) this.ownPhone = phone;
    return phone || null;
  }

  async findChatId(phone: string): Promise<string | null> {
    const query = new URLSearchParams({ phone, session: wahaConfig.session });
    const contact = await this.request<{ numberExists: boolean; chatId?: string }>(
      'GET',
      `/api/contacts/check-exists?${query}`,
    );
    return contact?.numberExists && contact.chatId ? contact.chatId : null;
  }

  async phoneFromChatId(chatId: string): Promise<string | null> {
    if (chatId.endsWith('@c.us')) return chatId.replace('@c.us', '');
    if (chatId.endsWith('@lid')) {
      const result = await this.request<{ pn?: string }>(
        'GET',
        `/api/${wahaConfig.session}/lids/${encodeURIComponent(chatId)}`,
      );
      return result?.pn ? result.pn.replace('@c.us', '') : null;
    }
    return null;
  }

  async downloadMedia(mediaUrl: string): Promise<Buffer> {
    const { pathname } = new URL(mediaUrl);
    const res = await fetch(`${wahaConfig.baseURL}${pathname}`, {
      headers: { 'X-Api-Key': wahaConfig.apiKey },
    });
    if (!res.ok) throw new Error(`waha ${res.status} ao baixar mídia`);
    return Buffer.from(await res.arrayBuffer());
  }

  async withTyping<T>(chatId: string, task: () => Promise<T>): Promise<T> {
    const body = { session: wahaConfig.session, chatId };
    const startTyping = () => this.request('POST', '/api/startTyping', body).catch(() => undefined);

    await startTyping();
    const refresh = setInterval(startTyping, 8000);
    try {
      return await task();
    } finally {
      clearInterval(refresh);
      await this.request('POST', '/api/stopTyping', body).catch(() => undefined);
    }
  }

  async sendText(chatId: string, text: string): Promise<void> {
    await this.request('POST', '/api/sendText', { session: wahaConfig.session, chatId, text });
  }

  async sendImage(chatId: string, pngBase64: string, caption: string): Promise<void> {
    await this.request('POST', '/api/sendImage', {
      session: wahaConfig.session,
      chatId,
      file: { mimetype: 'image/png', filename: 'verbo.png', data: pngBase64 },
      caption,
    });
  }

  async sendVoice(chatId: string, wavBase64: string): Promise<void> {
    await this.request('POST', '/api/sendVoice', {
      session: wahaConfig.session,
      chatId,
      file: { mimetype: 'audio/wav', filename: 'don.wav', data: wavBase64 },
      convert: true,
    });
  }

  async sendTextAndVoice(chatId: string, text: string, spokenText: string = text): Promise<boolean> {
    await this.sendText(chatId, text);

    const dataUri = await new TTSService().synthesize(spokenText);
    const wavBase64 = dataUri.split(',')[1];
    if (!wavBase64) return false;

    await this.sendVoice(chatId, wavBase64);
    return true;
  }
}

export const wahaService = new WahaService();
