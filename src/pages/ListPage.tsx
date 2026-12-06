import { useMemo, useState } from 'react';
import { QuestionCard } from '../components/QuestionCard';
import { filterQuestions, sortForList } from '../lib/filter';
import { SUBJECTS, topicsFor } from '../lib/topics';
import { useNotebook } from '../store/NotebookContext';
import type { DueFilter, SubjectId } from '../types';

const DUE_OPTIONS: { id: DueFilter; label: string }[] = [
  { id: 'all', label: '全部进度' },
  { id: 'due', label: '待复习' },
  { id: 'overdue', label: '逾期' },
  { id: 'later', label: '未到期' },
];

export function ListPage() {
  const { questions, now } = useNotebook();
  const [subject, setSubject] = useState<SubjectId | 'all'>('all');
  const [topic, setTopic] = useState('');
  const [due, setDue] = useState<DueFilter>('all');
  const [text, setText] = useState('');

  const topics = useMemo(() => {
    const used = questions.filter((question) => subject === 'all' || question.subject === subject).map((question) => question.topic);
    const defaults = subject === 'all' ? [] : [...topicsFor(subject)];
    return [...new Set([...defaults, ...used])];
  }, [questions, subject]);

  const visible = useMemo(
    () => sortForList(filterQuestions(questions, { subject, topic, due, text }, now), now),
    [questions, subject, topic, due, text, now],
  );

  return (
    <section className="page">
      <h1>错题</h1>
      <label className="search">
        <span className="sr-only">搜索</span>
        <input
          type="search"
          value={text}
          placeholder="搜索题目、笔记、讲解"
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <div className="chips" role="toolbar" aria-label="科目">
        <button type="button" className="chip" aria-pressed={subject === 'all'} onClick={() => { setSubject('all'); setTopic(''); }}>
          全部
        </button>
        {SUBJECTS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="chip"
            aria-pressed={subject === item.id}
            onClick={() => {
              setSubject(item.id);
              setTopic('');
            }}
          >
            {item.short}
          </button>
        ))}
      </div>
      <div className="filters">
        <label>
          进度
          <select value={due} onChange={(event) => setDue(event.target.value as DueFilter)}>
            {DUE_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          知识点
          <select value={topic} onChange={(event) => setTopic(event.target.value)}>
            <option value="">全部知识点</option>
            {topics.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="hint">{visible.length} 道</p>
      {visible.length === 0 ? (
        <div className="empty compact">
          <p>{questions.length === 0 ? '还没有错题。' : '没有符合筛选的题。'}</p>
          {questions.length === 0 ? (
            <a className="btn btn-primary" href="#/add">
              去记下
            </a>
          ) : null}
        </div>
      ) : (
        <div className="stack">
          {visible.map((question) => (
            <QuestionCard key={question.id} question={question} now={now} />
          ))}
        </div>
      )}
    </section>
  );
}
