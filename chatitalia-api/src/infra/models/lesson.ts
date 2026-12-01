export type Lesson = {
  lessonId: string;
  lessonHash: string;
  bookId: string;
  title: string;
  fileUri: string;
  pages: number[];
  order: number;
  userId: string;
  status: 'PROCESSED' | string;
  createdAt: string;
  updatedAt: string;
  lessonContent: string;
};