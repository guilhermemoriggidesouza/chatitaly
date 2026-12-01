export interface LLMConfig {
  apiKey?: string;
  model?: string;
  errorModel?: string;
  plannerModel?: string;
  responseModel?: string;
  temperature?: number;
  httpReferer?: string;
  xTitle?: string;
  baseURL?: string;
  sttModel?: string;
  sttFallbackModel?: string;
  providerSort?: 'price' | 'throughput' | 'latency';
}

export interface TTSConfig {
  enabled: boolean;
  piperBin: string;
  piperModel: string;
}

export interface MongoDBConfig {
  uri: string;
  dbName: string;
}

const mongoUri = process.env.MONGODB_URI || 'mongodb://root:example@localhost:27017';
const mongoDbName = process.env.MONGODB_DB_NAME || 'chatitalia';

export const mongodb: MongoDBConfig = {
  uri: mongoUri,
  dbName: mongoDbName,
};

export const config: LLMConfig = {
  apiKey: process.env.OPENROUTER_API_KEY,
  model: 'anthropic/claude-haiku-5.5',
  errorModel: 'anthropic/claude-haiku-5.5',
  plannerModel: 'anthropic/claude-haiku-5.5',
  responseModel: 'anthropic/claude-haiku-5.5',
  sttModel: 'xiaomi/mimo-v2.6-flash',
  sttFallbackModel: 'google/gemini-3.5-flash-lite',
  httpReferer: '',
  xTitle: 'IA Devs - Transforming Services into Tools',
  temperature: 0.3,
  baseURL: 'https://openrouter.ai/api/v1',
  providerSort: 'latency',
};

export interface RagConfig {
  chunkSize: number;
  chunkOverlap: number;
  topKMessage: number;
  topKTheme: number;
  embeddingModel: string;
}

export const rag: RagConfig = {
  chunkSize: 1000,
  chunkOverlap: 150,
  topKMessage: 4,
  topKTheme: 4,
  embeddingModel: 'Xenova/paraphrase-multilingual-MiniLM-L12-v2',
};

export const tts: TTSConfig = {
  enabled: true,
  piperBin: 'piper',
  piperModel: '/opt/voices/it_IT-riccardo-x_low.onnx',
};

export interface WahaConfig {
  baseURL: string;
  apiKey: string;
  session: string;
  adminPhone: string;
  webhookHmacKey: string;
}

export const waha: WahaConfig = {
  baseURL: process.env.WAHA_URL || 'http://localhost:3001',
  apiKey: process.env.WAHA_API_KEY || '',
  session: process.env.WAHA_SESSION || 'default',
  adminPhone: process.env.WAHA_ADMIN_PHONE || '',
  webhookHmacKey: process.env.WAHA_WEBHOOK_HMAC_KEY || '',
};

export interface WhatsScheduleConfig {
  appUrl: string;
  catchUpMinutes: number;
  chromePath: string;
}

const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export const whatsSchedule: WhatsScheduleConfig = {
  appUrl: process.env.APP_URL || 'https://donitaliano.yourlesson.online',
  catchUpMinutes: 10,
  chromePath: process.env.CHROME_PATH || (process.platform === 'darwin' ? MAC_CHROME : '/usr/bin/chromium'),
};
