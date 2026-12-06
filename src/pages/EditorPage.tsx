import { useEffect, useState, type FormEvent } from 'react';
import { useImageUrl } from '../components/ui';
import { classifyLocal } from '../lib/classify';
import { blobToDataUrl } from '../lib/backup';
import { getImage } from '../lib/db';
import { classifyWithGrok, transcribeImage } from '../lib/grok';
import { compressImage, ImageError } from '../lib/images';
import { freshCard } from '../lib/sm2';
import { loadApiKey, loadSettings, supportsVision } from '../lib/settings';
import { SUBJECTS, topicsFor } from '../lib/topics';
import { navigate } from '../router';
import { useNotebook } from '../store/NotebookContext';
import type { Question, SubjectId } from '../types';

type FreshImage = { blob: Blob; mime: string };

export function EditorPage({ existing }: { existing: Question | null }) {
  const { saveQuestion, notify } = useNotebook();
  const presets = (subject: SubjectId) => [...topicsFor(subject)];
  const initialSubject = existing?.subject ?? 'math2';
  const initialTopic = existing?.topic ?? presets(initialSubject)[0];
  const [subject, setSubject] = useState<SubjectId>(initialSubject);
  const [topicChoice, setTopicChoice] = useState(presets(initialSubject).includes(initialTopic) ? initialTopic : '__custom__');
  const [customTopic, setCustomTopic] = useState(presets(initialSubject).includes(initialTopic) ? '' : initialTopic);
  const [stem, setStem] = useState(existing?.stem ?? '');
  const [wrongAnswer, setWrongAnswer] = useState(existing?.wrongAnswer ?? '');
  const [correctAnswer, setCorrectAnswer] = useState(existing?.correctAnswer ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [fresh, setFresh] = useState<FreshImage | null>(null);
  const [cleared, setCleared] = useState(false);
  const [freshUrl, setFreshUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [classHint, setClassHint] = useState('');
  const keptId = !fresh && !cleared ? existing?.imageId ?? null : null;
  const keptUrl = useImageUrl(keptId);
  const preview = freshUrl ?? keptUrl;

  useEffect(() => {
    if (!fresh) {
      setFreshUrl(null);
      return;
    }
    const url = URL.createObjectURL(fresh.blob);
    setFreshUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [fresh]);

  const topic = (topicChoice === '__custom__' ? customTopic : topicChoice).trim();

  function chooseSubject(next: SubjectId) {
    setSubject(next);
    if (topicChoice !== '__custom__' && !topicsFor(next).includes(topicChoice)) setTopicChoice(topicsFor(next)[0]);
  }

  function applyTopic(nextSubject: SubjectId, nextTopic: string) {
    setSubject(nextSubject);
    if (topicsFor(nextSubject).includes(nextTopic)) {
      setTopicChoice(nextTopic);
      setCustomTopic('');
    } else {
      setTopicChoice('__custom__');
      setCustomTopic(nextTopic);
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setFresh({ blob: compressed.blob, mime: compressed.mime });
      setCleared(false);
      setError('');
    } catch (caught) {
      setError(caught instanceof ImageError ? caught.message : '图片没有读出来');
    }
  }

  async function currentDataUrl(): Promise<string | null> {
    if (fresh) return blobToDataUrl(fresh.blob);
    if (keptId) {
      const record = await getImage(keptId);
      return record ? blobToDataUrl(record.blob) : null;
    }
    return null;
  }

  async function classify() {
    const text = [stem, wrongAnswer, correctAnswer, notes].filter(Boolean).join('\n');
    if (!text.trim() && !fresh && !keptId) {
      setError('先写一点题目，或放一张照片。');
      return;
    }
    setBusy('正在归类…');
    setError('');
    const settings = loadSettings();
    const apiKey = loadApiKey();
    try {
      if (apiKey && text.trim()) {
        const remote = await classifyWithGrok({ ...settings, apiKey }, text);
        if (remote) {
          applyTopic(remote.subject, remote.topic);
          setClassHint('Grok 的判断，可以再改。');
          return;
        }
      }
      const local = classifyLocal(text);
      if (!local) {
        setClassHint(apiKey ? '没判断出来，请手选。' : '没有密钥，本地关键词也没对上，请手选。');
        return;
      }
      applyTopic(local.subject, local.topic);
      setClassHint(apiKey ? `Grok 没有给出可用结果，已按关键词「${local.term}」归类。` : `未填写密钥，按关键词「${local.term}」归类。`);
    } catch (caught) {
      const local = classifyLocal(text);
      if (local) {
        applyTopic(local.subject, local.topic);
        setClassHint(`接口失败，已改用关键词「${local.term}」。${caught instanceof Error ? caught.message : ''}`);
      } else {
        setError(caught instanceof Error ? caught.message : '归类失败');
      }
    } finally {
      setBusy('');
    }
  }

  async function transcribe() {
    const settings = loadSettings();
    const apiKey = loadApiKey();
    if (!apiKey) {
      setError('识别照片需要在设置里填写 xAI 密钥。');
      return;
    }
    if (!supportsVision(settings.model)) {
      setError('识图请把模型换成 grok-4.7。文档里写明支持图片输入的是这个模型。');
      return;
    }
    setBusy('正在识别照片…');
    setError('');
    try {
      const dataUrl = await currentDataUrl();
      if (!dataUrl) throw new Error('没有可用的照片');
      const text = await transcribeImage({ ...settings, apiKey }, dataUrl);
      setStem((current) => (current.trim() ? `${current.trim()}\n\n${text.trim()}` : text.trim()));
      notify('已写入识别结果，请核对后再保存');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '识别失败');
    } finally {
      setBusy('');
    }
  }

  async function save(explain: boolean) {
    if (!stem.trim() && !fresh && !keptId) {
      setError('写上题目，或者留一张照片。');
      return;
    }
    if (!topic) {
      setError('填一个知识点。');
      return;
    }
    if (stem.length > 20_000) {
      setError('题目太长了，先删到两万字以内。');
      return;
    }
    const at = Date.now();
    const id = existing?.id ?? crypto.randomUUID();
    let imageId = existing?.imageId ?? null;
    let payload: { blob: Blob; mime: string } | null = null;
    if (fresh) {
      imageId = crypto.randomUUID();
      payload = fresh;
    } else if (cleared || !existing?.imageId) {
      imageId = null;
    }
    const question: Question = {
      ...(existing ?? {
        id,
        ...freshCard(at),
        createdAt: at,
        reviewHistory: [],
        example: false,
        explanation: '',
        explanationModel: null,
      }),
      id,
      subject,
      topic,
      stem: stem.trim(),
      wrongAnswer: wrongAnswer.trim(),
      correctAnswer: correctAnswer.trim(),
      notes: notes.trim(),
      imageId,
      updatedAt: at,
    };
    setBusy('正在保存…');
    try {
      await saveQuestion(question, payload);
      notify(existing ? '已保存修改' : '已记下');
      navigate(explain ? `/q/${encodeURIComponent(id)}?explain=1` : `/q/${encodeURIComponent(id)}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '保存失败');
      setBusy('');
    }
  }

  return (
    <section className="page">
      <h1>{existing ? '修改错题' : '记下错题'}</h1>
      <form
        className="form"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void save(false);
        }}
      >
        <fieldset>
          <legend>科目</legend>
          <div className="segmented">
            {SUBJECTS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={subject === item.id}
                onClick={() => chooseSubject(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </fieldset>

        <label>
          知识点
          <select value={topicChoice} onChange={(event) => setTopicChoice(event.target.value)}>
            {topicsFor(subject).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
            <option value="__custom__">自定义…</option>
          </select>
        </label>
        {topicChoice === '__custom__' ? (
          <label>
            自定义知识点
            <input value={customTopic} maxLength={40} onChange={(event) => setCustomTopic(event.target.value)} placeholder="例如：旋转曲面" />
          </label>
        ) : null}
        <div className="row-actions">
          <button type="button" className="btn btn-ghost btn-small" disabled={Boolean(busy)} onClick={() => void classify()}>
            自动归类
          </button>
          {classHint ? <p className="hint">{classHint}</p> : <p className="hint">有密钥时问 Grok，否则用本地关键词。</p>}
        </div>

        <label>
          题目
          <textarea value={stem} onChange={(event) => setStem(event.target.value)} rows={8} placeholder="粘贴题干。公式用 $...$ 或 $$...$$。" />
        </label>
        <label>
          我的错误答案
          <textarea value={wrongAnswer} onChange={(event) => setWrongAnswer(event.target.value)} rows={3} placeholder="当时怎么写的，错在哪一句" />
        </label>
        <label>
          正确答案（可选）
          <textarea value={correctAnswer} onChange={(event) => setCorrectAnswer(event.target.value)} rows={3} placeholder="如果已经对过答案，写在这里" />
        </label>
        <label>
          备注
          <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} placeholder="考试时为什么会这么写" />
        </label>

        <div className="photo-box">
          <p>照片</p>
          {preview ? <img src={preview} alt="题目照片预览" /> : <p className="hint">可以拍照或从相册选。保存前会压成较小的 JPG。</p>}
          <div className="row-actions">
            <label className="btn btn-ghost btn-small">
              拍照
              <input
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={(event) => {
                  void onFile(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </label>
            <label className="btn btn-ghost btn-small">
              相册
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(event) => {
                  void onFile(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </label>
            {preview ? (
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => {
                  setFresh(null);
                  setCleared(true);
                }}
              >
                移除
              </button>
            ) : null}
            {preview ? (
              <button type="button" className="btn btn-ghost btn-small" disabled={Boolean(busy)} onClick={() => void transcribe()}>
                用 Grok 识别
              </button>
            ) : null}
          </div>
        </div>

        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        {busy ? <p className="hint">{busy}</p> : null}

        <div className="dock">
          <button type="submit" className="btn btn-primary" disabled={Boolean(busy)}>
            保存
          </button>
          <button type="button" className="btn btn-ghost" disabled={Boolean(busy)} onClick={() => void save(true)}>
            保存并讲解
          </button>
        </div>
      </form>
    </section>
  );
}
