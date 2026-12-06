import { useMemo, useState } from 'react';
import { MarkdownView, SubjectPill, useImageUrl } from '../components/ui';
import { intervalLabel } from '../lib/dates';
import { sortForReview } from '../lib/filter';
import { advanceQueue } from '../lib/session';
import { isDue } from '../lib/sm2';
import { subjectLabel } from '../lib/topics';
import { useNotebook } from '../store/NotebookContext';
import type { ReviewOutcome } from '../types';

export function ReviewPage() {
  const { questions, now, grade, notify } = useNotebook();
  const initial = useMemo(
    () => sortForReview(questions.filter((question) => isDue(question, now))).map((question) => question.id),
    // Snapshot when the page opens. Later grades must not rebuild the queue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [queue, setQueue] = useState(initial);
  const [againCounts, setAgainCounts] = useState<Record<string, number>>({});
  const [showNotes, setShowNotes] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState<string | null>(null);
  const current = questions.find((question) => question.id === queue[0]);
  const imageUrl = useImageUrl(current?.imageId ?? null);

  async function answer(outcome: ReviewOutcome) {
    if (!current || busy) return;
    setBusy(true);
    try {
      const updated = await grade(current.id, outcome);
      const next = advanceQueue(queue, outcome, againCounts);
      setAgainCounts(next.againCounts);
      setQueue(next.queue);
      setShowNotes(false);
      setShowExplanation(false);
      if (next.queue.length === 0) setFinished(next.requeued ? null : intervalLabel(updated.intervalDays));
      notify(next.requeued ? '这轮末尾还会再看一次，日程上是明天' : intervalLabel(updated.intervalDays));
      if (navigator.vibrate) navigator.vibrate(12);
    } finally {
      setBusy(false);
    }
  }

  if (!current) {
    return (
      <section className="page">
        <h1>复习</h1>
        <div className="empty">
          <p>{finished ? `这轮结束了。上一题${finished}。` : '今天没有到期的题。'}</p>
          <a className="btn btn-primary" href="#/">
            回首页
          </a>
          <a className="btn btn-ghost" href="#/list">
            看全部错题
          </a>
        </div>
      </section>
    );
  }

  const repeat = (againCounts[current.id] ?? 0) > 0;

  return (
    <section className="page review">
      <p className="kicker-row">
        <span>还剩 {new Set(queue).size} 道</span>
        <SubjectPill id={current.subject} />
        <span>{subjectLabel(current.subject)}</span>
        {current.example ? <span className="badge">示例</span> : null}
      </p>
      <h1>{current.topic}</h1>
      {repeat ? <p className="hint">上一轮还是错的，再看一次。</p> : <p className="hint">先盖住讲解，自己想一遍。</p>}
      {imageUrl ? <img className="shot" src={imageUrl} alt="题目照片" /> : null}
      {current.stem ? <MarkdownView text={current.stem} /> : <p className="hint">这道题只有照片。</p>}

      {(current.wrongAnswer || current.correctAnswer || current.notes) && (
        <button type="button" className="btn btn-ghost" onClick={() => setShowNotes((value) => !value)}>
          {showNotes ? '收起我的答案' : '看我当时的答案'}
        </button>
      )}
      {showNotes ? (
        <div className="block">
          {current.wrongAnswer ? (
            <>
              <h2>错误答案</h2>
              <MarkdownView text={current.wrongAnswer} />
            </>
          ) : null}
          {current.correctAnswer ? (
            <>
              <h2>记下的正确答案</h2>
              <MarkdownView text={current.correctAnswer} />
            </>
          ) : null}
          {current.notes ? (
            <>
              <h2>备注</h2>
              <MarkdownView text={current.notes} />
            </>
          ) : null}
        </div>
      ) : null}

      <button type="button" className="btn btn-ghost" onClick={() => setShowExplanation((value) => !value)}>
        {showExplanation ? '收起讲解' : current.explanation ? '看讲解' : '还没有讲解'}
      </button>
      {showExplanation ? (
        <div className="block">
          {current.explanation ? (
            <MarkdownView text={current.explanation} />
          ) : (
            <p className="hint">
              可以先记结果，回头在题目页让 Grok 写讲解。
              <a href={`#/q/${encodeURIComponent(current.id)}`}> 打开这道题</a>
            </p>
          )}
        </div>
      ) : null}

      <div className="dock grade">
        <button type="button" className="btn btn-again" disabled={busy} onClick={() => void answer('again')}>
          还是错
        </button>
        <button type="button" className="btn btn-good" disabled={busy} onClick={() => void answer('good')}>
          懂了
        </button>
      </div>
    </section>
  );
}
