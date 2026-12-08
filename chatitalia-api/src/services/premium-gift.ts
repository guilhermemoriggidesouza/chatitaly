import { clerkClient } from '@clerk/express';
import { whatsSchedule as scheduleConfig } from '../config';
import { WhatsConfig } from '../infra/models/user';
import logger from '../logger';
import { DEFAULT_WHATS_CONFIGS, DEFAULT_WHATS_TIMEZONE } from './whatsapp-schedule';

export const GIFT_DAYS = 7;
export const GIFT_GRANTED_BY = 'gift-7d';
export const ADMIN_EMAIL = 'guilhermemoriggidesouza@gmail.com';
const FROM = process.env.EMAIL_FROM || 'Guilherme do Don Italiano <guilherme@yourlesson.online>';
const PREMIUM_PRICE = 'R$ 14,99';

type Email = { subject: string; text: string; html: string };

const firstName = (name?: string) => (name || '').trim().split(/\s+/)[0] || '';
const greeting = (name?: string) => (firstName(name) ? `Olá, ${firstName(name)}!` : 'Olá!');

const SIGNATURE_TEXT = ['Grazie mille e buono studio!', 'Guilherme', 'Don Italiano · yourlesson'];

const paragraph = (content: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;">${content}</p>`;
const button = (href: string, label: string) =>
  `<p style="margin:24px 0;text-align:center;"><a href="${href}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#ff5d5d;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;">${label}</a></p>`;

const layout = (name: string | undefined, body: string) => `<!doctype html>
<html lang="pt-BR">
<body style="margin:0;padding:24px 12px;background:#fff4f4;font-family:Arial,Helvetica,sans-serif;color:#1f1f1f;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;">
    <tr><td style="height:6px;background:linear-gradient(90deg,#009246 0 33%,#ffffff 33% 66%,#ff5d5d 66% 100%);"></td></tr>
    <tr><td style="padding:28px 28px 8px;">
      <p style="margin:0 0 6px;font-size:22px;font-weight:800;">${greeting(name)}</p>
      ${body}
      <p style="margin:0 0 4px;font-size:16px;line-height:1.6;">Grazie mille e buono studio!</p>
      <p style="margin:0 0 24px;font-size:16px;line-height:1.6;"><strong>Guilherme</strong><br><span style="color:#666666;">Don Italiano · yourlesson</span></p>
    </td></tr>
  </table>
</body>
</html>`;

const GIFT_FEATURES = [
  'a rotina diária de estudos com o Don, com etapas, dias e horário escolhidos por você;',
  'aviso da rotina no WhatsApp ou no celular;',
  'todas as lições de todos os níveis;',
  'conversa livre com o Don no site;',
  'a lista de verbos com a conjugação completa.',
];

export function buildGiftEmail(name?: string): Email {
  const url = `${scheduleConfig.appUrl}/rotina`;
  const subject = firstName(name)
    ? `${firstName(name)}, você ganhou um presente secreto 🎁`
    : 'Você ganhou um presente secreto 🎁';
  const intro = 'Aqui é o Guilherme, criador do Don Italiano. Obrigado por ter se cadastrado no Don.';
  const gift = `Quem entra no Don ganha um presente secreto, e o seu já está liberado: ${GIFT_DAYS} dias de Premium grátis, sem precisar de cartão.`;
  const after = `Quando os ${GIFT_DAYS} dias acabarem, você pode continuar com o Premium por ${PREMIUM_PRICE}/mês. Se não quiser, nada é cobrado, porque não pedimos cartão.`;
  const help = 'Se tiver qualquer dúvida ou sugestão, responda este e-mail. Eu leio todas as respostas.';

  const text = [
    greeting(name),
    '',
    intro,
    '',
    gift,
    '',
    `Nesses ${GIFT_DAYS} dias você tem:`,
    ...GIFT_FEATURES.map((feature) => `- ${feature}`),
    '',
    `É só entrar com a sua conta e começar: ${url}`,
    '',
    after,
    '',
    help,
    '',
    ...SIGNATURE_TEXT,
  ].join('\n');

  const html = layout(
    name,
    [
      paragraph(intro),
      paragraph(
        `Quem entra no Don ganha um presente secreto, e o seu já está liberado: <strong style="color:#009246;">${GIFT_DAYS} dias de Premium grátis, sem precisar de cartão</strong>.`,
      ),
      paragraph(`Nesses ${GIFT_DAYS} dias você tem:`),
      `<ul style="margin:0 0 16px;padding-left:20px;font-size:16px;line-height:1.6;">${GIFT_FEATURES.map((feature) => `<li>${feature}</li>`).join('')}</ul>`,
      button(url, `Começar meus ${GIFT_DAYS} dias`),
      paragraph(after),
      paragraph(help),
    ].join('\n      '),
  );

  return { subject, text, html };
}

export function buildGiftExpiredEmail(name?: string): Email {
  const url = `${scheduleConfig.appUrl}/plans`;
  const subject = firstName(name)
    ? `${firstName(name)}, seus ${GIFT_DAYS} dias de Premium terminaram`
    : `Seus ${GIFT_DAYS} dias de Premium terminaram`;
  const ended = `Os seus ${GIFT_DAYS} dias de Premium grátis no Don Italiano terminaram. Espero que você tenha aproveitado a rotina, as lições e as conversas com o Don.`;
  const free = 'A sua conta continua ativa: você segue com a primeira lição de cada nível e a conversa por voz sobre ela.';
  const offer = `Para voltar a ter a rotina diária, todas as lições, a conversa livre e a lista de verbos, assine o Premium por ${PREMIUM_PRICE}/mês:`;
  const help = 'Se tiver qualquer dúvida ou sugestão, responda este e-mail. Eu leio todas as respostas.';

  const text = [greeting(name), '', ended, '', free, '', `${offer} ${url}`, '', help, '', ...SIGNATURE_TEXT].join('\n');

  const html = layout(
    name,
    [paragraph(ended), paragraph(free), paragraph(offer), button(url, 'Continuar com o Premium'), paragraph(help)].join('\n      '),
  );

  return { subject, text, html };
}

export function giftPremiumFields(whatsConfig?: WhatsConfig | null) {
  const now = Date.now();
  const defaultWhatsConfig: WhatsConfig | undefined = whatsConfig?.configs?.length
    ? undefined
    : {
        phone: whatsConfig?.phone ?? '',
        timezone: whatsConfig?.timezone || DEFAULT_WHATS_TIMEZONE,
        configs: DEFAULT_WHATS_CONFIGS,
      };
  return {
    premium: true,
    premiumEnabledAt: new Date(now).toISOString(),
    premiumExpiresAt: new Date(now + GIFT_DAYS * 24 * 60 * 60 * 1000).toISOString(),
    premiumGrantedBy: GIFT_GRANTED_BY,
    ...(defaultWhatsConfig ? { whatsConfig: defaultWhatsConfig } : {}),
  };
}

export async function sendGiftEmail(to: string, name?: string) {
  await sendEmail(to, buildGiftEmail(name));
  logger.info({ to }, 'Presente premium: e-mail do presente enviado');
}

export async function sendEmail(to: string, email: Email) {
  if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY ausente no .env');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: FROM, to: [to], reply_to: ADMIN_EMAIL, ...email }),
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Resend ${response.status}: ${body}`);
  return body;
}

export async function userEmail(user: { userId: string; email?: string }) {
  if (user.email) return user.email;
  try {
    const clerkUser = await clerkClient.users.getUser(user.userId);
    return clerkUser.primaryEmailAddress?.emailAddress ?? clerkUser.emailAddresses[0]?.emailAddress;
  } catch (error: any) {
    logger.warn({ userId: user.userId, error: error.message }, 'Presente premium: e-mail do usuário não encontrado no Clerk');
    return undefined;
  }
}
