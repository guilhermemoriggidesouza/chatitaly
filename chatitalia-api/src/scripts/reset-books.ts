import 'dotenv/config';
import { mongoDb } from '../infra/mongodb';

const APPLY = process.argv.includes('--apply');

(async () => {
  await mongoDb.connect();
  try {
    const database = process.env.MONGODB_DB_NAME || 'chatitalia';
    const host = (process.env.MONGODB_URI || '').replace(/^.*@/, '').replace(/[/?].*$/, '') || 'localhost';
    console.log(`banco: ${host}/${database} | ${APPLY ? 'APLICANDO' : 'simulação (use --apply)'}`);

    const books = await mongoDb.find<any[]>('books', {});
    const lessons = await mongoDb.find<any[]>('lessons', {});
    const themes = await mongoDb.find<any[]>('themes', {});
    const users = await mongoDb.find<any[]>('users', {});
    const withProgress = users.filter((u) => (u.lessons || []).some((l: any) => l.themeIds?.length || l.finalConsiderations));

    console.log(`livros: ${books.map((b) => b.fileName).join(', ') || '—'}`);
    console.log(`apagar: ${books.length} livro(s), ${lessons.length} lições, ${themes.length} temas`);
    console.log(`limpar livro/progresso de ${users.length} usuário(s); com progresso: ${withProgress.map((u) => u.name || u.userId).join(', ') || 'nenhum'}`);

    if (!APPLY) return;

    await mongoDb.deleteMany('themes', {});
    await mongoDb.deleteMany('lessons', {});
    await mongoDb.deleteMany('books', {});
    await mongoDb.updateMany('users', {}, { $set: { lessons: [] }, $unset: { bookId: '' } });
    console.log('feito. Agora cadastre o livro novo em /upload e rode users:assign-book.');
  } finally {
    await mongoDb.disconnect();
  }
})();
