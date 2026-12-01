import 'dotenv/config';
import { describeMotivations } from '../data/motivations';
import { mongoDb } from '../infra/mongodb';

const args = process.argv.slice(2);
const userId = args.find((arg) => !arg.startsWith('--'));
const APPLY = args.includes('--apply');

const describe = (user: any) =>
  `${user.name || '(sem nome)'} | ${user.email || 'sem e-mail'} | ${user.whatsConfig?.phone || 'sem celular'} | ${describeMotivations(user)} | ${user.userId}`;

(async () => {
  await mongoDb.connect();
  try {
    const database = process.env.MONGODB_DB_NAME || 'chatitalia';
    const host = (process.env.MONGODB_URI || '').replace(/^.*@/, '').replace(/[/?].*$/, '') || 'localhost';
    console.log(`banco: ${host}/${database} | ${APPLY ? 'APLICANDO' : 'simulação (use --apply)'}`);

    if (!userId) {
      const users = await mongoDb.find<any[]>('users', {});
      const pending = users.filter((user) => user.premium !== true && user.premiumRequestedAt);
      const active = users.filter((user) => user.premium === true);
      console.log(`\nesperando liberação: ${pending.length}`);
      for (const user of pending) console.log(`- ${describe(user)} | pediu em ${user.premiumRequestedAt}`);
      console.log(`\nassinantes: ${active.length}`);
      for (const user of active) console.log(`- ${describe(user)} | desde ${user.premiumEnabledAt ?? '?'}`);
      return;
    }

    const user = await mongoDb.findOne('users', { userId });
    if (!user) {
      console.log(`nenhum usuário com userId ${userId}`);
      return;
    }
    console.log(`${describe(user)} | premium hoje: ${user.premium === true}`);
    if (user.premium === true || !APPLY) return;

    await mongoDb.updateOne('users', { userId }, {
      $set: {
        premium: true,
        premiumEnabledAt: new Date().toISOString(),
      },
      $unset: { premiumRequestedAt: '' },
    });
    console.log('feito: assinatura liberada.');
  } finally {
    await mongoDb.disconnect();
  }
})().catch((error) => {
  console.error('ERRO', error.message);
  process.exit(1);
});
