import { formatDue } from '../lib/dates';
import { previewText } from '../lib/preview';
import { isDue } from '../lib/sm2';
import type { Question } from '../types';
import { SubjectPill } from './ui';

export function QuestionCard({ question, now }: { question: Question; now: number }) {
  const due = isDue(question, now);
  return (
    <a className={`q-card subject-${question.subject}`} href={`#/q/${encodeURIComponent(question.id)}`}>
      <span className="stripe" aria-hidden="true" />
      <span className="q-body">
        <span className="q-meta">
          <SubjectPill id={question.subject} />
          <span className="topic">{question.topic}</span>
          {question.example ? <span className="badge">示例</span> : null}
          <span className={due ? 'when due' : 'when'}>{formatDue(question.dueAt, now)}</span>
        </span>
        <span className="q-stem">{previewText(question.stem, Boolean(question.imageId))}</span>
        {question.imageId ? <span className="photo-tag">含照片</span> : null}
      </span>
    </a>
  );
}
