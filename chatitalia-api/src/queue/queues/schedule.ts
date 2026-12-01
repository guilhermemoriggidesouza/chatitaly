import Queue from 'bull';
import logger from '../../logger';

export const whatsappScheduleQueue = new Queue('whatsapp-schedule', {
    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
    },
    settings: {
        lockDuration: 300000,
    },
});

whatsappScheduleQueue.on('error', (error) => {
    logger.error({ error }, 'WhatsApp schedule queue error');
});

whatsappScheduleQueue.on('failed', (job, error) => {
    logger.error({ jobId: job.id, error: error.message }, 'WhatsApp schedule tick failed');
});
