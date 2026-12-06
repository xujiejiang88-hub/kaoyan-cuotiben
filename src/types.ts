export type SubjectId = 'math2' | 'pchem889' | 'eng2';

export type ReviewOutcome = 'again' | 'good';

export type ThemeChoice = 'system' | 'light' | 'dark';

export type Effort = 'low' | 'medium' | 'high';

export interface ReviewEvent {
  at: number;
  outcome: ReviewOutcome;
  quality: number;
  ease: number;
  intervalDays: number;
  dueAt: number;
}

export interface Question {
  id: string;
  subject: SubjectId;
  topic: string;
  stem: string;
  wrongAnswer: string;
  correctAnswer: string;
  notes: string;
  imageId: string | null;
  explanation: string;
  explanationModel: string | null;
  createdAt: number;
  updatedAt: number;
  ease: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  reviewHistory: ReviewEvent[];
  example: boolean;
}

export interface ImageRecord {
  id: string;
  mime: string;
  blob: Blob;
  createdAt: number;
}

export interface BackupImage {
  id: string;
  questionId: string | null;
  mime: string;
  dataUrl: string;
}

export interface BackupFile {
  app: 'kaoyan-cuotiben';
  version: 1;
  exportedAt: string;
  questions: Question[];
  images: BackupImage[];
}

export type DueFilter = 'all' | 'due' | 'later' | 'overdue';

export interface ListFilter {
  subject: SubjectId | 'all';
  topic: string;
  due: DueFilter;
  text: string;
}
