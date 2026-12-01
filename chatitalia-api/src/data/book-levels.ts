import { mongoDb } from '../infra/mongodb';

export const BOOK_LEVEL_GROUPS = [
  { label: 'A1', levels: ['A1'] },
  { label: 'A2', levels: ['A2'] },
  { label: 'B1', levels: ['B1'] },
  { label: 'B2', levels: ['B2'] },
  { label: 'C1', levels: ['C1'] },
  { label: 'C2', levels: ['C2'] },
];

export async function orderedBooks(): Promise<any[]> {
  const books = await mongoDb.find<any[]>('books', {});
  return books
    .slice()
    .sort((a, b) => String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? '')))
    .slice(0, BOOK_LEVEL_GROUPS.length);
}

export async function levelsForBook(bookId?: string): Promise<string[]> {
  if (!bookId) return [];
  const index = (await orderedBooks()).findIndex((book) => book.bookId === bookId);
  return BOOK_LEVEL_GROUPS[index]?.levels ?? [];
}
