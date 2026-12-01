import 'dotenv/config';
import { clerkClient } from '@clerk/express';
import { mongoDb } from '../infra/mongodb';

const APPLY = process.argv.includes('--apply');
const PAGE_SIZE = 500;

(async () => {
  await mongoDb.connect();
  try {
    const database = process.env.MONGODB_DB_NAME || 'chatitalia';
    const host = (process.env.MONGODB_URI || '').replace(/^.*@/, '').replace(/[/?].*$/, '') || 'localhost';
    console.log(`banco: ${host}/${database} | ${APPLY ? 'APLICANDO' : 'simulação (use --apply)'}`);

    const clerkEmails = new Map<string, string>();
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data, totalCount } = await clerkClient.users.getUserList({ limit: PAGE_SIZE, offset });
      for (const user of data) {
        const email = user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress;
        if (email) clerkEmails.set(user.id, email.toLowerCase());
      }
      if (!data.length || offset + data.length >= totalCount) break;
    }

    const users = await mongoDb.find<any[]>('users', {});
    const mongoIds = new Set(users.map((u) => u.userId));
    const toUpdate = users.filter((u) => clerkEmails.has(u.userId) && u.email !== clerkEmails.get(u.userId));
    const withoutEmail = users.filter((u) => !clerkEmails.has(u.userId));
    const onlyInClerk = [...clerkEmails.keys()].filter((id) => !mongoIds.has(id));

    console.log(`clerk: ${clerkEmails.size} com e-mail | mongo: ${users.length} usuário(s)`);
    console.log(`a atualizar: ${toUpdate.length} | sem e-mail no Clerk: ${withoutEmail.length} | só no Clerk (ignorados): ${onlyInClerk.length}`);
    if (onlyInClerk.length) console.log(`só no Clerk: ${onlyInClerk.join(', ')}`);

    if (!APPLY) return;

    for (const user of toUpdate) {
      await mongoDb.updateOne('users', { userId: user.userId }, { $set: { email: clerkEmails.get(user.userId) } });
    }
    console.log(`feito: ${toUpdate.length} usuário(s) atualizados.`);
  } finally {
    await mongoDb.disconnect();
  }
})();
