import 'dotenv/config';
import 'express-async-errors';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { clerkMiddleware } from '@clerk/express';
import logger from './logger';
import { notFoundHandler, errorHandler, installProcessGuards } from './middleware/error';
import uploadRoutes from './routes/upload';
import pdfRoutes from './routes/pdf';
import userRoutes from './routes/user';
import bookRoutes from './routes/book';
import transcribeRoutes from './routes/transcribe';
import ragRoutes from './routes/rag';
import verbRoutes from './routes/verb';
import whatsappRoutes from './routes/whatsapp';
import whatsappWebhookRoutes from './routes/whatsapp-webhook';
import chatRoutes from './routes/chat';
import { mongoDb } from './infra/mongodb';
import { connectNeo4j, disconnectNeo4j } from './infra/neo4j';
import { lessonQueue } from './queue/queues/lesson';
import { whatsappQueue } from './queue/queues/whatsapp';
import { TTSService } from './infra/tts';

installProcessGuards();

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT ? Number(process.env.PORT) : 8080;

app.use(cors());
app.use(express.json({
  verify: (req, _res, buf) => {
    (req as any).rawBody = buf;
  },
}));

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

app.use(clerkMiddleware());

app.use('/upload', uploadRoutes);
app.use('/pdf', pdfRoutes);
app.use('/books', bookRoutes);
app.use('/transcribe', transcribeRoutes);
app.use('/rag', ragRoutes);
app.use('/verbs', verbRoutes);
app.use('/whatsapp', whatsappRoutes);
app.use('/whatsapp', whatsappWebhookRoutes);
app.use('/clerk/user', userRoutes);
app.use('/user', userRoutes);
app.use('/chat', chatRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

(async () => {
  try {
    await mongoDb.connect();

    try {
      await connectNeo4j();
    } catch (error) {
      logger.warn({ error }, 'Neo4j indisponível no boot — RAG fica desligado até reconectar');
    }

    const server = app.listen(PORT, () => {
      logger.info({ port: PORT }, 'Server listening');
    });

    new TTSService().warmUp();

    const shutdown = async (signal: string) => {
      logger.info({ signal }, 'Received shutdown signal');

      server.close(async () => {
        try {
          await lessonQueue.close();
          await whatsappQueue.close();
          logger.info('Queue closed');

          await mongoDb.disconnect();
          logger.info('Disconnected from MongoDB');

          await disconnectNeo4j();

          process.exit(0);
        } catch (error: any) {
          logger.error({ error }, 'Error during shutdown');
          process.exit(1);
        }
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error: any) {
    logger.error({ error }, 'Failed to start server');
    process.exit(1);
  }
})();

