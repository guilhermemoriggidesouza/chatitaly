import 'dotenv/config';
import { mongoDb } from '../infra/mongodb';
import { WhatsConfig } from '../infra/models/user';
import { DEFAULT_WHATS_CONFIGS, DEFAULT_WHATS_TIMEZONE } from '../services/whatsapp-schedule';

const APPLY = process.argv.includes('--apply');

(async () => {
  await mongoDb.connect();
  try {
    const database = process.env.MONGODB_DB_NAME || 'chatitalia';
    const host = (process.env.MONGODB_URI || '').replace(/^.*@/, '').replace(/[/?].*$/, '') || 'localhost';
    console.log(`banco: ${host}/${database} | ${APPLY ? 'APLICANDO' : 'simulação (use --apply)'}`);

    const users = await mongoDb.find<any[]>('users', {});
    const toGrant = users.filter((user) => user.premium !== true);
    console.log(`usuários: ${users.length} | já premium: ${users.length - toGrant.length} | vão ganhar premium: ${toGrant.length}`);
    for (const user of toGrant) console.log(`  - ${user.name || user.email || user.userId}`);

    if (!APPLY) return;

    const now = new Date().toISOString();
    for (const user of toGrant) {
      const whatsConfig: WhatsConfig | undefined = user.whatsConfig?.configs?.length
        ? undefined
        : {
            phone: user.whatsConfig?.phone ?? '',
            timezone: user.whatsConfig?.timezone || DEFAULT_WHATS_TIMEZONE,
            configs: DEFAULT_WHATS_CONFIGS,
          };
      await mongoDb.updateOne(
        'users',
        { userId: user.userId, premium: { $ne: true } },
        { $set: { premium: true, premiumEnabledAt: now, premiumGrantedBy: 'admin', ...(whatsConfig ? { whatsConfig } : {}) } },
      );
    }
    console.log(`feito: premium liberado para ${toGrant.length} usuário(s).`);
  } finally {
    await mongoDb.disconnect();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
