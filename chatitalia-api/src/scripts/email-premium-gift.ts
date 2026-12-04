import 'dotenv/config';
import { clerkClient } from '@clerk/express';
import { mongoDb } from '../infra/mongodb';

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const TEST = args.includes('--test');

const ADMIN_EMAIL = 'guilhermemoriggidesouza@gmail.com';
const FROM = process.env.EMAIL_FROM || 'Guilherme do Don Italiano <guilherme@yourlesson.online>';
const EXCLUDED_USER_IDS = ['user_3MqPTqEWIDt2hUykMu4HC1tYTeC'];
const APP_URL = 'https://donitaliano.yourlesson.online/lesson-time';

export const SUBJECT = 'Promoção de sexta-feira: o Don Italiano ficou maluco';

const firstName = (name?: string) => (name || '').trim().split(/\s+/)[0] || '';

export function buildText(name?: string) {
  const greeting = firstName(name) ? `Olá, ${firstName(name)}!` : 'Olá!';
  return [
    greeting,
    '',
    'Aqui é o Guilherme, criador do Don Italiano. Antes de tudo, obrigado por ter se inscrito no Don.',
    '',
    'Percebi que você não voltou a usar o Don para estudar. E, para provar que o app funciona de verdade, decidi liberar para você o acesso Premium vitalício, de graça.',
    '',
    `É só entrar com a sua conta e começar: ${APP_URL}`,
    '',
    'Se tiver qualquer problema ou sugestão sobre o Don Italiano, responda este e-mail. Eu leio todas as respostas.',
    '',
    'Grazie mille e buono studio!',
    'Guilherme',
    'Don Italiano · yourlesson',
  ].join('\n');
}

export function buildHtml(name?: string) {
  const greeting = firstName(name) ? `Olá, ${firstName(name)}!` : 'Olá!';
  return `<!doctype html>
<html lang="pt-BR">
<body style="margin:0;padding:24px 12px;background:#fff4f4;font-family:Arial,Helvetica,sans-serif;color:#1f1f1f;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;">
    <tr><td style="height:6px;background:linear-gradient(90deg,#009246 0 33%,#ffffff 33% 66%,#ff5d5d 66% 100%);"></td></tr>
    <tr><td style="padding:28px 28px 8px;">
      <p style="margin:0 0 6px;font-size:22px;font-weight:800;">${greeting}</p>
      <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">Aqui é o Guilherme, criador do Don Italiano. Antes de tudo, obrigado por ter se inscrito no Don.</p>
      <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">Percebi que você não voltou a usar o Don para estudar. E, para provar que o app funciona de verdade, decidi liberar para você o <strong style="color:#009246;">acesso Premium vitalício</strong>, de graça.</p>
      <p style="margin:24px 0;text-align:center;">
        <a href="${APP_URL}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#ff5d5d;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;">Voltar a estudar com o Don</a>
      </p>
      <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">Se tiver qualquer problema ou sugestão sobre o Don Italiano, é só responder este e-mail. Eu leio todas as respostas.</p>
      <p style="margin:0 0 4px;font-size:16px;line-height:1.6;">Grazie mille e buono studio!</p>
      <p style="margin:0 0 24px;font-size:16px;line-height:1.6;"><strong>Guilherme</strong><br><span style="color:#666666;">Don Italiano · yourlesson</span></p>
    </td></tr>
  </table>
</body>
</html>`;
}

async function loadClerkEmails() {
  const emails = new Map<string, string>();
  for (let offset = 0; ; offset += 500) {
    const { data, totalCount } = await clerkClient.users.getUserList({ limit: 500, offset });
    for (const user of data) {
      const email = user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress;
      if (email) emails.set(user.id, email);
    }
    if (!data.length || offset + data.length >= totalCount) break;
  }
  return emails;
}

async function sendBatch(emails: { to: string; name?: string }[]) {
  const response = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(
      emails.map(({ to, name }) => ({
        from: FROM,
        to: [to],
        reply_to: ADMIN_EMAIL,
        subject: SUBJECT,
        html: buildHtml(name),
        text: buildText(name),
      }))
    ),
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Resend ${response.status}: ${body}`);
  return body;
}

(async () => {
  if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY ausente no .env');

  if (TEST) {
    console.log(`teste: enviando só para ${ADMIN_EMAIL} | remetente: ${FROM}`);
    console.log(await sendBatch([{ to: ADMIN_EMAIL, name: 'Guilherme' }]));
    return;
  }

  await mongoDb.connect();
  try {
    const database = process.env.MONGODB_DB_NAME || 'chatitalia';
    const host = (process.env.MONGODB_URI || '').replace(/^.*@/, '').replace(/[/?].*$/, '') || 'localhost';
    console.log(`banco: ${host}/${database} | remetente: ${FROM} | ${APPLY ? 'ENVIANDO' : 'simulação (use --apply para enviar)'}`);

    const users = (await mongoDb.find<any[]>('users', {})).filter((user) => !EXCLUDED_USER_IDS.includes(user.userId));
    const clerkEmails = await loadClerkEmails();
    const withEmail = users
      .map((user) => ({ to: String(clerkEmails.get(user.userId) || user.email || '').trim().toLowerCase(), name: user.name }))
      .filter((recipient) => recipient.to);
    const recipients = withEmail.filter((recipient, index, list) => list.findIndex((item) => item.to === recipient.to) === index);

    console.log(`usuários: ${users.length} | com e-mail: ${recipients.length} | sem e-mail: ${users.length - withEmail.length}`);
    console.log(`\nassunto: ${SUBJECT}\n\n${buildText(recipients[0]?.name)}\n`);
    for (const recipient of recipients) console.log(`  - ${recipient.to}`);

    if (!APPLY) return;

    for (let index = 0; index < recipients.length; index += 100) {
      console.log(await sendBatch(recipients.slice(index, index + 100)));
    }
    console.log(`feito: ${recipients.length} e-mail(s) enviados.`);
  } finally {
    await mongoDb.disconnect();
  }
})().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
