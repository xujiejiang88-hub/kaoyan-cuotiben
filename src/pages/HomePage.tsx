import { isDue } from '../lib/sm2';
import { SUBJECTS } from '../lib/topics';
import { QuestionCard } from '../components/QuestionCard';
import { useNotebook } from '../store/NotebookContext';

export function HomePage() {
  const { questions, now, loadExamples, clearExamples, notify } = useNotebook();
  const due = questions.filter((question) => isDue(question, now));
  const examples = questions.some((question) => question.example);
  const recent = [...questions].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4);

  return (
    <section className="page">
      <p className="lead">数学二 · 889 物理化学 · 英语二</p>
      <article className="stat-card">
        <div>
          <p className="stat-label">今日待复习</p>
          <p className="stat-num">{due.length}</p>
        </div>
        <ul className="stat-split">
          {SUBJECTS.map((subject) => (
            <li key={subject.id}>
              <span className={`dot subject-${subject.id}`} />
              {subject.short}
              <strong>{due.filter((question) => question.subject === subject.id).length}</strong>
            </li>
          ))}
        </ul>
        {due.length > 0 ? (
          <a className="btn btn-primary" href="#/review">
            开始复习
          </a>
        ) : (
          <p className="hint">今天没有到期的题。新记下的错题会立刻出现在这里。</p>
        )}
      </article>

      {examples ? (
        <div className="banner">
          <p>标着「示例」的题是预置的，用来熟悉复习，不是你的错题。</p>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={() => void clearExamples().then((count) => notify(count ? `已清除 ${count} 道示例` : '没有示例题'))}
          >
            清除示例
          </button>
        </div>
      ) : null}

      {questions.length === 0 ? (
        <div className="empty">
          <h1>先记下今天错的那一道</h1>
          <p>题目、照片和复习记录都留在这台手机上。可以先看三道标好「示例」的题，熟悉间隔复习。</p>
          <a className="btn btn-primary" href="#/add">
            记下第一道
          </a>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void loadExamples().then((count) => notify(count ? '已放入 3 道示例' : '示例已经在了'))}
          >
            载入 3 道示例
          </button>
        </div>
      ) : (
        <div className="stack">
          <div className="section-head">
            <h2>最近记下</h2>
            <a href="#/list">全部 {questions.length}</a>
          </div>
          {recent.map((question) => (
            <QuestionCard key={question.id} question={question} now={now} />
          ))}
        </div>
      )}
    </section>
  );
}
