import { useEffect, useRef, useState } from 'react';
import { MarkdownView, Modal, SubjectPill, useImageUrl } from '../components/ui';
import { blobToDataUrl } from '../lib/backup';
import { formatDateTime, formatDue, intervalLabel } from '../lib/dates';
import { getImage } from '../lib/db';
import { GrokError } from '../lib/apiError';
import { streamExplanation } from '../lib/grok';
import { isDue } from '../lib/sm2';
import { loadApiKey, loadSettings, supportsVision } from '../lib/settings';
import { subjectLabel } from '../lib/topics';
import { navigate } from '../router';
import { useNotebook } from '../store/NotebookContext';
import type { Question } from '../types';

export function DetailPage({ question, autoExplain }: { question: Question; autoExplain: boolean }) {
  const { saveQuestion, deleteQuestion, notify, now } = useNotebook();
  const imageUrl = useImageUrl(question.imageId);
  const [draft, setDraft] = useState('');
  const [phase, setPhase] = useState<'thinking' | 'writing' | ''>('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const started = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (autoExplain && !started.current) {
      started.current = true;
      void explain();
    }
    // explain is recreated each render; the ref makes this fire once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoExplain]);

  async function explain() {
    const settings = loadSettings();
    const apiKey = loadApiKey();
    if (!apiKey) {
      setError('先到设置里填写 xAI 密钥。密钥只留在这台设备上。');
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);
    setDraft('');
    setError('');
    setPhase('thinking');
    try {
      let dataUrl: string | null = null;
      if (question.imageId) {
        if (!supportsVision(settings.model)) {
          if (!question.stem.trim()) {
            throw new GrokError('这道题只有照片。识图需要 grok-4.7，请先在设置里更换模型。', 'model');
          }
          setError('当前模型不识图，讲解只根据文字。要连照片一起看，请换成 grok-4.7。');
        } else {
          const record = await getImage(question.imageId);
          if (record) dataUrl = await blobToDataUrl(record.blob);
        }
      }
      let built = '';
      const text = await streamExplanation(
        { ...settings, apiKey, signal: controller.signal },
        question,
        dataUrl,
        (chunk) => {
          built += chunk;
          setDraft(built);
        },
        (next) => setPhase(next),
      );
      if (!mounted.current) return;
      await saveQuestion({ ...question, explanation: text.trim(), explanationModel: settings.model, updatedAt: Date.now() }, null);
      setDraft('');
      notify('讲解已保存');
    } catch (caught) {
      if (controller.signal.aborted) return;
      setError(caught instanceof Error ? caught.message : '讲解失败');
    } finally {
      if (mounted.current) {
        setStreaming(false);
        setPhase('');
      }
    }
  }

  async function keepDraft() {
    if (!draft.trim()) return;
    await saveQuestion(
      { ...question, explanation: draft.trim(), explanationModel: loadSettings().model, updatedAt: Date.now() },
      null,
    );
    setDraft('');
    notify('已保存这段讲解');
  }

  return (
    <article className="page">
      <p className="kicker-row">
        <SubjectPill id={question.subject} />
        <span>{subjectLabel(question.subject)}</span>
        {question.example ? <span className="badge">示例</span> : null}
      </p>
      <h1>{question.topic}</h1>
      <p className={isDue(question, now) ? 'when due' : 'when'}>复习 {formatDue(question.dueAt, now)}</p>
      {imageUrl ? <img className="shot" src={imageUrl} alt="这道题的照片" /> : null}
      <MarkdownView text={question.stem} />
      {question.wrongAnswer ? (
        <section className="block">
          <h2>我的错误答案</h2>
          <MarkdownView text={question.wrongAnswer} />
        </section>
      ) : null}
      {question.correctAnswer ? (
        <section className="block">
          <h2>记下的正确答案</h2>
          <MarkdownView text={question.correctAnswer} />
        </section>
      ) : null}
      {question.notes ? (
        <section className="block">
          <h2>备注</h2>
          <MarkdownView text={question.notes} />
        </section>
      ) : null}

      <section className="block">
        <div className="section-head">
          <h2>讲解</h2>
          {question.explanationModel ? <span className="hint">{question.explanationModel}</span> : null}
        </div>
        {streaming ? (
          <>
            <p className="hint">{phase === 'writing' ? '正在写…' : '正在思考…'}</p>
            <pre className="stream">{draft || '…'}</pre>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => abortRef.current?.abort()}>
              停止
            </button>
          </>
        ) : (
          <>
            {question.explanation ? <MarkdownView text={question.explanation} /> : <p className="hint">还没有讲解。</p>}
            {draft ? (
              <>
                <pre className="stream">{draft}</pre>
                <button type="button" className="btn btn-ghost btn-small" onClick={() => void keepDraft()}>
                  保存已生成的内容
                </button>
              </>
            ) : null}
            <button type="button" className="btn btn-primary" onClick={() => void explain()}>
              {question.explanation ? '重新讲解' : '让 Grok 讲解'}
            </button>
          </>
        )}
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      <section className="block">
        <h2>复习记录</h2>
        {question.reviewHistory.length === 0 ? (
          <p className="hint">还没复习过。熟悉度 {question.ease.toFixed(2)}，今天就可以开始。</p>
        ) : (
          <ol className="history">
            {[...question.reviewHistory].reverse().map((event) => (
              <li key={event.at} className={event.outcome}>
                <span>{event.outcome === 'good' ? '懂了' : '还是错'}</span>
                <span>{formatDateTime(event.at)}</span>
                <span>{intervalLabel(event.intervalDays)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="row-actions">
        <a className="btn btn-ghost" href={`#/edit/${encodeURIComponent(question.id)}`}>
          编辑
        </a>
        {isDue(question, now) ? (
          <a className="btn btn-primary" href="#/review">
            去复习
          </a>
        ) : null}
        <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
          删除
        </button>
      </div>
      {confirmDelete ? (
        <Modal
          title="删除这道错题？"
          body="题目、照片、讲解和复习记录会从这台设备移除。导出过的备份文件不会自动更新。"
          confirmLabel="删除"
          danger
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            void deleteQuestion(question.id).then(() => {
              notify('已删除');
              navigate('/list');
            });
          }}
        />
      ) : null}
    </article>
  );
}
