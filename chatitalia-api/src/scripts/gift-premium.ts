import 'dotenv/config';
import { clerkClient } from '@clerk/express';
import { mongoDb } from '../infra/mongodb';
import { ADMIN_EMAIL, buildGiftEmail, giftPremiumFields, sendEmail } from '../services/premium-gift';

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const TEST = args.includes('--test');
const email = args.find((arg) => !arg.startsWith('--'))?.trim().toLowerCase();

(async () => {
  if (!email) throw new Error('uso: gift-premium <email> [--test | --apply]');

  const { data } = await clerkClient.users.getUserList({ emailAddress: [email] });
  if (data.length !== 1) throw new Error(`esperava 1 usuário no Clerk com ${email}, achei ${data.length}`);
  const clerkUser = data[0];

  await mongoDb.connect();
  try {
    const user: any = await mongoDb.findOne('users', { userId: clerkUser.id });
    if (!user) throw new Error(`usuário ${clerkUser.id} não está no banco`);
    if (user.premium === true) throw new Error(`${email} já é premium`);

    const message = buildGiftEmail(user.name);
    const fields = giftPremiumFields(user.whatsConfig);
    console.log(`usuário: ${user.name} (${user.userId}) | premium até ${fields.premiumExpiresAt}`);
    console.log(`\nassunto: ${message.subject}\n\n${message.text}\n`);

    if (TEST) {
      console.log(`teste: enviando só para ${ADMIN_EMAIL}`);
      console.log(await sendEmail(ADMIN_EMAIL, message));
      return;
    }
    if (!APPLY) {
      console.log('simulação (use --test ou --apply)');
      return;
    }

    const result = await mongoDb.updateOne('users', { userId: user.userId, premium: { $ne: true } }, { $set: fields });
    if (result.modifiedCount === 0) throw new Error('premium não foi gravado');
    console.log('premium liberado.');

    console.log(await sendEmail(email, message));
    console.log(`e-mail enviado para ${email}.`);
  } finally {
    await mongoDb.disconnect();
  }
})().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
