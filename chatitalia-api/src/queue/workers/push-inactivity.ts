import { pushQueue } from '../queues/push';
import { runInactivityPush } from '../../services/push';
import logger from '../../logger';

export async function registerPushInactivity() {
    pushQueue.process(1, async () => {
        const result = await runInactivityPush();
        logger.info(result, 'Push de inatividade');
        return result;
    });

    await pushQueue.add(
        {},
        { repeat: { cron: '0 13 * * *' }, removeOnComplete: true, removeOnFail: true },
    );

    logger.info('Push de inatividade registrado (todo dia às 13:00 UTC)');
}
