import { config } from '../config';
import logger from '../logger';

const formatFor = (mimetype: string): string => {
  if (mimetype.includes('ogg') || mimetype.includes('opus')) return 'ogg';
  if (mimetype.includes('mpeg') || mimetype.includes('mp3')) return 'mp3';
  if (mimetype.includes('mp4') || mimetype.includes('m4a') || mimetype.includes('aac')) return 'm4a';
  if (mimetype.includes('webm')) return 'webm';
  return 'wav';
};

const TRANSCRIBE_SYSTEM = [
  `Sei un trascrittore. Uno studente BRASILIANO che impara l'italiano ha inviato un messaggio vocale (di solito in italiano, a volte con parole in portoghese).`,
  `Trascrivi le parole che ha detto con l'ortografia italiana standard (es. "ho", "hanno", "perché", "residenza"). Scrivi i numeri in lettere ("venti", non "20").`,
  `Le parole portoghesi restano in portoghese.`,
  `Rispondi SOLO con la trascrizione, senza virgolette né commenti. Se non si capisce niente, rispondi solo "-".`,
].join('\n');

const hasAsianScript = (text: string) => /[぀-ヿ㐀-鿿가-힯]/.test(text);

const PRIMARY_TIMEOUT_MS = 5000;
const FALLBACK_TIMEOUT_MS = 15000;

export class STTService {
  constructor(private readonly model?: string) {}

  lastCost = 0;

  async transcribe(audio: Buffer, mimetype: string = 'audio/wav', lastDonMessage?: string): Promise<string> {
    const context = (lastDonMessage || '').slice(0, 600);

    let raw: string;
    if (this.model) {
      raw = await this.request(this.model, audio, mimetype, context, FALLBACK_TIMEOUT_MS);
    } else {
      const primary = config.sttModel || 'xiaomi/mimo-v2.6-flash';
      try {
        raw = await this.request(primary, audio, mimetype, context, PRIMARY_TIMEOUT_MS);
      } catch (error: any) {
        const fallback = config.sttFallbackModel || 'google/gemini-3.5-flash-lite';
        logger.warn({ primary, fallback, error: error.message }, 'STT: modelo principal falhou/demorou, usando o reserva');
        raw = await this.request(fallback, audio, mimetype, context, FALLBACK_TIMEOUT_MS);
      }
    }

    const text = raw
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^["«“]|["»”]$/g, '');

    if (!text || text === '-') return '';

    if (hasAsianScript(text)) {
      logger.warn({ text }, 'STT: transcrição em escrita asiática, descartada');
      return '';
    }

    logger.info({ text, context: Boolean(context), cost: this.lastCost }, 'STT: áudio transcrito');
    return text;
  }

  private async request(
    model: string,
    audio: Buffer,
    mimetype: string,
    context: string,
    timeoutMs: number,
  ): Promise<string> {
    const res = await fetch(`${config.baseURL}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model,
        temperature: 0,
        usage: { include: true },
        provider: { sort: 'latency', allow_fallbacks: true },
        messages: [
          { role: 'system', content: TRANSCRIBE_SYSTEM },
          {
            role: 'user',
            content: [
              { type: 'text', text: context ? `Ultimo messaggio del Don: "${context}"` : 'Trascrivi:' },
              { type: 'input_audio', input_audio: { data: audio.toString('base64'), format: formatFor(mimetype) } },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      logger.error({ model, status: res.status, detail }, 'STT (OpenRouter) falhou');
      throw new Error(`openrouter ${res.status}`);
    }

    const data: any = await res.json();
    this.lastCost = Number(data.usage?.cost ?? 0);
    return String(data.choices?.[0]?.message?.content || '');
  }
}
