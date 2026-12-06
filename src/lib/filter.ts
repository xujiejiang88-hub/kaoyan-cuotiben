import { isDue, isOverdue } from './sm2';
import { subjectLabel } from './topics';
import type { ListFilter, Question } from '../types';

export function normalizeSearch(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function haystack(question: Question): string {
  return normalizeSearch(
    [
      subjectLabel(question.subject),
      question.topic,
      question.stem,
      question.wrongAnswer,
      question.correctAnswer,
      question.notes,
      question.explanation,
    ].join('\n'),
  );
}

export function matchesFilter(question: Question, filter: ListFilter, now: number): boolean {
  if (filter.subject !== 'all' && question.subject !== filter.subject) return false;
  if (filter.topic && question.topic !== filter.topic) return false;
  if (filter.due === 'due' && !isDue(question, now)) return false;
  if (filter.due === 'later' && isDue(question, now)) return false;
  if (filter.due === 'overdue' && !isOverdue(question, now)) return false;
  const text = normalizeSearch(filter.text);
  if (text && !haystack(question).includes(text)) return false;
  return true;
}

export function filterQuestions(questions: readonly Question[], filter: ListFilter, now: number): Question[] {
  return questions.filter((question) => matchesFilter(question, filter, now));
}

export function sortForList(questions: readonly Question[], now: number): Question[] {
  return [...questions].sort((a, b) => {
    const aDue = isDue(a, now) ? 0 : 1;
    const bDue = isDue(b, now) ? 0 : 1;
    return aDue - bDue || b.updatedAt - a.updatedAt;
  });
}

export function sortForReview(questions: readonly Question[]): Question[] {
  return [...questions].sort((a, b) => a.dueAt - b.dueAt || a.createdAt - b.createdAt);
}
