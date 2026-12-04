import Queue from 'bull';
import logger from '../../logger';

export const pushQueue = new Queue('push', {
    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
    },
});

pushQueue.on('error', (error) => {
    logger.error({ error }, 'Push queue error');
});

pushQueue.on('failed', (job, error) => {
    logger.error({ jobId: job.id, error: error.message }, 'Push job failed');
});
