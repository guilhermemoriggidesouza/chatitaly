import 'dotenv/config';
import { mongoDb } from '../infra/mongodb';

const args = process.argv.slice(2);
const userId = args.find((arg) => !arg.startsWith('--'));
const DELETE = args.includes('--delete');
const APPLY = args.includes('--apply');

const PREMIUM_FIELDS = ['premium', 'premiumEnabledAt', 'premiumRequestedAt', 'premiumCancelRequest', 'whatsLastSent'];

(async () => {
  if (!userId) {
    console.error('Uso: npm run user:clean -- <userId> [--delete] [--apply]');
    process.exit(1);
  }

  await mongoDb.connect();
  try {
    const database = process.env.MONGODB_DB_NAME || 'chatitalia';
    const host = (process.env.MONGODB_URI || '').replace(/^.*@/, '').replace(/[/?].*$/, '') || 'localhost';
    console.log(`banco: ${host}/${database} | modo: ${DELETE ? 'APAGAR o usuário' : 'tirar o premium'} | ${APPLY ? 'APLICANDO' : 'simulação (use --apply)'}`);

    const user = await mongoDb.findOne('users', { userId });
    if (!user) {
      console.log(`nenhum usuário com userId ${userId}`);
      return;
    }

    const conversations = await mongoDb.find<any[]>('whatsapp_conversations', { userId });
    const present = PREMIUM_FIELDS.filter((field) => user[field] !== undefined);
    console.log(`usuário: ${user.name || '(sem nome)'} | premium: ${Boolean(user.premium)} | WhatsApp: ${user.whatsConfig?.phone ? 'configurado' : 'não'} | conversas salvas: ${conversations.length}`);

    if (DELETE) {
      console.log(`vai apagar: o usuário e ${conversations.length} conversa(s) do WhatsApp`);
      if (!APPLY) return;
      await mongoDb.deleteOne('users', { userId });
      for (const conversation of conversations) {
        await mongoDb.deleteOne('whatsapp_conversations', { _id: conversation._id });
      }
      console.log('apagado.');
      return;
    }

    if (!present.length) {
      console.log('nada a limpar: o usuário já está sem assinatura.');
      return;
    }
    console.log(`vai remover os campos: ${present.join(', ')}`);
    if (!APPLY) return;
    await mongoDb.updateOne('users', { userId }, {
      $unset: Object.fromEntries(present.map((field) => [field, ''])),
      ...(user.whatsConfig ? { $set: { 'whatsConfig.configs': null } } : {}),
    });
    console.log('feito: o usuário está sem assinatura.');
  } finally {
    await mongoDb.disconnect();
  }
})().catch((error) => {
  console.error('ERRO', error.message);
  process.exit(1);
});
