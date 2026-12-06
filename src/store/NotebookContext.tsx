import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { buildExamples } from '../data/examples';
import { blobToDataUrl, buildBackup, dataUrlToBlob } from '../lib/backup';
import { clearDatabase, getImage, listQuestions, putImage, putQuestion, removeImage, removeQuestion } from '../lib/db';
import { applyReview, qualityFor } from '../lib/sm2';
import type { BackupFile, Question, ReviewOutcome } from '../types';

interface ImportResult {
  added: number;
  updated: number;
  images: number;
  skippedImages: number;
}

interface NotebookContextValue {
  ready: boolean;
  dbError: string | null;
  questions: Question[];
  now: number;
  toast: string | null;
  notify: (message: string) => void;
  saveQuestion: (question: Question, image: { blob: Blob; mime: string } | null) => Promise<void>;
  deleteQuestion: (id: string) => Promise<void>;
  grade: (id: string, outcome: ReviewOutcome) => Promise<Question>;
  exportData: () => Promise<BackupFile>;
  importData: (file: BackupFile) => Promise<ImportResult>;
  loadExamples: () => Promise<number>;
  clearExamples: () => Promise<number>;
  clearAll: () => Promise<void>;
}

const NotebookContext = createContext<NotebookContextValue | null>(null);

export function NotebookProvider({ children }: { children: ReactNode }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [ready, setReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const questionsRef = useRef(questions);
  questionsRef.current = questions;
  const toastTimer = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    const all = await listQuestions();
    all.sort((a, b) => b.updatedAt - a.updatedAt);
    setQuestions(all);
    setNow(Date.now());
  }, []);

  useEffect(() => {
    let cancelled = false;
    void listQuestions()
      .then((all) => {
        if (cancelled) return;
        all.sort((a, b) => b.updatedAt - a.updatedAt);
        setQuestions(all);
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setDbError('打不开本地数据库。无痕模式，或浏览器禁止了本站存储时，会出现这种情况。');
      });
    const bump = () => setNow(Date.now());
    document.addEventListener('visibilitychange', bump);
    window.addEventListener('focus', bump);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', bump);
      window.removeEventListener('focus', bump);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const saveQuestion = useCallback(
    async (question: Question, image: { blob: Blob; mime: string } | null) => {
      if (image) {
        if (!question.imageId) throw new Error('missing image id');
        await putImage({ id: question.imageId, blob: image.blob, mime: image.mime, createdAt: Date.now() });
      }
      const previous = questionsRef.current.find((item) => item.id === question.id);
      if (previous?.imageId && previous.imageId !== question.imageId) await removeImage(previous.imageId);
      await putQuestion(question);
      await refresh();
    },
    [refresh],
  );

  const deleteQuestion = useCallback(
    async (id: string) => {
      const previous = questionsRef.current.find((item) => item.id === id);
      if (previous?.imageId) await removeImage(previous.imageId);
      await removeQuestion(id);
      await refresh();
    },
    [refresh],
  );

  const grade = useCallback(async (id: string, outcome: ReviewOutcome) => {
    const current = questionsRef.current.find((item) => item.id === id);
    if (!current) throw new Error('missing question');
    const at = Date.now();
    const next = applyReview(current, outcome, at);
    const updated: Question = {
      ...current,
      ...next,
      updatedAt: at,
      reviewHistory: [
        ...current.reviewHistory,
        {
          at,
          outcome,
          quality: qualityFor(outcome),
          ease: next.ease,
          intervalDays: next.intervalDays,
          dueAt: next.dueAt,
        },
      ],
    };
    await putQuestion(updated);
    setQuestions((items) => items.map((item) => (item.id === id ? updated : item)));
    setNow(at);
    return updated;
  }, []);

  const exportData = useCallback(async () => {
    const images = [];
    for (const question of questionsRef.current) {
      if (!question.imageId) continue;
      const record = await getImage(question.imageId);
      if (!record) continue;
      images.push({
        id: record.id,
        questionId: question.id,
        mime: record.mime || record.blob.type || 'image/jpeg',
        dataUrl: await blobToDataUrl(record.blob),
      });
    }
    return buildBackup(questionsRef.current, images, new Date().toISOString());
  }, []);

  const importData = useCallback(
    async (file: BackupFile) => {
      const existing = new Set(questionsRef.current.map((item) => item.id));
      let added = 0;
      let updated = 0;
      for (const question of file.questions) {
        if (existing.has(question.id)) updated += 1;
        else added += 1;
        await putQuestion(question);
      }
      let images = 0;
      let skippedImages = 0;
      for (const image of file.images) {
        try {
          const blob = dataUrlToBlob(image.dataUrl);
          await putImage({
            id: image.id,
            mime: image.mime || blob.type || 'image/jpeg',
            blob,
            createdAt: Date.now(),
          });
          images += 1;
        } catch {
          skippedImages += 1;
        }
      }
      await refresh();
      return { added, updated, images, skippedImages };
    },
    [refresh],
  );

  const loadExamples = useCallback(async () => {
    const existing = new Set(questionsRef.current.map((item) => item.id));
    let added = 0;
    for (const example of buildExamples(Date.now())) {
      if (existing.has(example.id)) continue;
      await putQuestion(example);
      added += 1;
    }
    await refresh();
    return added;
  }, [refresh]);

  const clearExamples = useCallback(async () => {
    const examples = questionsRef.current.filter((item) => item.example);
    for (const example of examples) {
      if (example.imageId) await removeImage(example.imageId);
      await removeQuestion(example.id);
    }
    await refresh();
    return examples.length;
  }, [refresh]);

  const clearAll = useCallback(async () => {
    await clearDatabase();
    await refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      ready,
      dbError,
      questions,
      now,
      toast,
      notify,
      saveQuestion,
      deleteQuestion,
      grade,
      exportData,
      importData,
      loadExamples,
      clearExamples,
      clearAll,
    }),
    [
      ready,
      dbError,
      questions,
      now,
      toast,
      notify,
      saveQuestion,
      deleteQuestion,
      grade,
      exportData,
      importData,
      loadExamples,
      clearExamples,
      clearAll,
    ],
  );

  return <NotebookContext.Provider value={value}>{children}</NotebookContext.Provider>;
}

export function useNotebook(): NotebookContextValue {
  const value = useContext(NotebookContext);
  if (!value) throw new Error('NotebookProvider missing');
  return value;
}
