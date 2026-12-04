import { Datastore } from '../infra/mongodb';

export type ConversationTheme = {
  themeId: string;
  level: string;
  order: number;
  title: string;
  titleIt: string;
  description: string;
};

export type ConversationThemeProgress = {
  themeId: string;
  completedAt: string;
  considerations: string;
};

export async function findConversationTheme(db: Datastore, themeId: string): Promise<ConversationTheme | null> {
  return (await db.findOne('conversation_themes', { themeId })) ?? null;
}

export async function listConversationThemes(db: Datastore, level: string): Promise<ConversationTheme[]> {
  const themes = (await db.find<ConversationTheme[]>('conversation_themes', { level })) ?? [];
  return [...themes].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function isFreeConversationTheme(theme: Pick<ConversationTheme, 'order'> | null): boolean {
  return theme?.order === 1;
}

export async function completeConversationTheme(
  db: Datastore,
  userId: string | undefined,
  themeId: string | undefined,
  considerations: string,
): Promise<void> {
  if (!userId || !themeId) return;
  const user = await db.findOne('users', { userId });
  const alreadyDone = (user?.conversationThemes ?? []).some(
    (progress: ConversationThemeProgress) => progress.themeId === themeId,
  );
  const progress: ConversationThemeProgress = {
    themeId,
    completedAt: new Date().toISOString(),
    considerations,
  };
  if (alreadyDone) {
    await db.updateOne(
      'users',
      { userId, 'conversationThemes.themeId': themeId },
      { $set: { 'conversationThemes.$': progress } },
    );
    return;
  }
  await db.updateOne('users', { userId }, { $push: { conversationThemes: progress } });
}
