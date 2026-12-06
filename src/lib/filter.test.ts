import { describe, expect, it } from 'vitest';
import { buildExamples } from '../data/examples';
import { filterQuestions, sortForReview } from './filter';
import { freshCard } from './sm2';
import type { Question } from '../types';

const now = new Date(2026, 11, 6, 12).getTime();

function question(partial: Partial<Question>): Question {
  return {
    id: partial.id ?? 'q',
    subject: partial.subject ?? 'math2',
    topic: partial.topic ?? '极限与连续',
    stem: partial.stem ?? '题干',
    wrongAnswer: partial.wrongAnswer ?? '',
    correctAnswer: partial.correctAnswer ?? '',
    notes: partial.notes ?? '',
    imageId: partial.imageId ?? null,
    explanation: partial.explanation ?? '',
    explanationModel: partial.explanationModel ?? null,
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
    example: partial.example ?? false,
    reviewHistory: partial.reviewHistory ?? [],
    ...freshCard(now),
    ...partial,
  };
}

describe('filter', () => {
  it('filters by subject, topic, due state, and text', () => {
    const samples = buildExamples(now);
    expect(filterQuestions(samples, { subject: 'eng2', topic: '', due: 'all', text: '' }, now)).toHaveLength(1);
    expect(filterQuestions(samples, { subject: 'all', topic: '翻译', due: 'all', text: '' }, now).map((item) => item.id)).toEqual([
      'example-eng-rule',
    ]);
    expect(filterQuestions(samples, { subject: 'all', topic: '', due: 'due', text: '' }, now)).toHaveLength(2);
    expect(filterQuestions(samples, { subject: 'all', topic: '', due: 'later', text: '' }, now)).toHaveLength(1);
    expect(filterQuestions(samples, { subject: 'all', topic: '', due: 'all', text: 'rule of thumb' }, now)).toHaveLength(1);
    expect(filterQuestions(samples, { subject: 'math2', topic: '', due: 'due', text: '真空' }, now)).toHaveLength(0);
  });

  it('puts overdue cards before later ones in the review order', () => {
    const later = question({ id: 'later', dueAt: now + 86_400_000, createdAt: 1 });
    const older = question({ id: 'older', dueAt: now - 10, createdAt: 2 });
    const newer = question({ id: 'newer', dueAt: now - 10, createdAt: 3 });
    expect(sortForReview([later, newer, older]).map((item) => item.id)).toEqual(['older', 'newer', 'later']);
  });
});
