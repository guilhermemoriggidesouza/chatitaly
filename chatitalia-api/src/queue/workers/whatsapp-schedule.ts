import { whatsappScheduleQueue } from '../queues/schedule';
import { runScheduleTick } from '../../services/whatsapp-schedule';
import logger from '../../logger';

export async function registerWhatsAppSchedule() {
    whatsappScheduleQueue.process(1, async () => {
        const result = await runScheduleTick();
        if (result.sent || result.failed) {
            logger.info(result, 'WhatsApp schedule tick');
        }
        return result;
    });

    await whatsappScheduleQueue.add(
        {},
        { repeat: { cron: '* * * * *' }, removeOnComplete: true, removeOnFail: true },
    );

    logger.info('WhatsApp schedule registered (tick a cada minuto)');
}
