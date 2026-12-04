import 'dotenv/config';
import { CONVERSATION_THEMES_SEED } from '../data/conversation-themes';
import { mongoDb } from '../infra/mongodb';
import logger from '../logger';

async function seedConversationThemes() {
  await mongoDb.connect();

  let inserted = 0;
  let updated = 0;
  const orderByLevel: Record<string, number> = {};
  try {
    for (const theme of CONVERSATION_THEMES_SEED) {
      orderByLevel[theme.level] = (orderByLevel[theme.level] ?? 0) + 1;
      const fields = {
        level: theme.level,
        order: orderByLevel[theme.level],
        title: theme.title,
        titleIt: theme.titleIt,
        description: theme.description,
      };
      const existing = await mongoDb.findOne('conversation_themes', { themeId: theme.themeId });
      if (existing) {
        await mongoDb.updateOne('conversation_themes', { themeId: theme.themeId }, { $set: fields });
        updated++;
        continue;
      }
      await mongoDb.insertOne('conversation_themes', {
        themeId: theme.themeId,
        ...fields,
        createdAt: new Date().toISOString(),
      });
      inserted++;
    }
  } finally {
    await mongoDb.disconnect();
  }

  logger.info({ inserted, updated, total: CONVERSATION_THEMES_SEED.length }, 'Seed de temas de conversa concluído');
}

seedConversationThemes().catch((error) => {
  logger.error({ error: error.message }, 'Seed de temas de conversa falhou');
  process.exit(1);
});
