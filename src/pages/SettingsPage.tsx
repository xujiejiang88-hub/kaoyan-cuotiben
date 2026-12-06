import { useState } from 'react';
import { Modal } from '../components/ui';
import { parseBackup } from '../lib/backup';
import { KNOWN_MODELS, loadApiKey, loadSettings, saveApiKey, saveSettings, type AppSettings } from '../lib/settings';
import { testApiKey } from '../lib/grok';
import { normalizeBaseUrl } from '../lib/urls';
import { useNotebook } from '../store/NotebookContext';
import type { Effort, ThemeChoice } from '../types';

export function SettingsPage() {
  const { exportData, importData, loadExamples, clearExamples, clearAll, notify, questions } = useNotebook();
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [apiKey, setApiKey] = useState(() => loadApiKey());
  const [showKey, setShowKey] = useState(false);
  const [customModel, setCustomModel] = useState(() => !KNOWN_MODELS.some((model) => model.id === loadSettings().model));
  const [baseDraft, setBaseDraft] = useState(() => loadSettings().baseUrl);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  function commit(next: AppSettings) {
    setSettings(next);
    saveSettings(next);
  }

  async function checkKey() {
    setError('');
    setStatus('正在验证…');
    try {
      const message = await testApiKey({ ...settings, apiKey, baseUrl: baseDraft });
      setStatus(message);
    } catch (caught) {
      setStatus('');
      setError(caught instanceof Error ? caught.message : '验证失败');
    }
  }

  function saveBase() {
    const next = normalizeBaseUrl(baseDraft);
    if (!next) {
      setError('接口地址只接受 https，或本机 http://localhost 。');
      return;
    }
    setBaseDraft(next);
    commit({ ...settings, baseUrl: next });
    setError('');
    notify('接口地址已保存');
  }

  async function onExport() {
    const file = await exportData();
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cuotiben-${file.exportedAt.slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify('备份已下载，里面没有密钥');
  }

  async function onImport(file: File | undefined) {
    if (!file) return;
    setError('');
    try {
      const text = await file.text();
      const parsed = parseBackup(text);
      const result = await importData(parsed);
      notify(`导入完成：新增 ${result.added}，覆盖 ${result.updated}，照片 ${result.images}`);
      if (result.skippedImages) setError(`${result.skippedImages} 张照片损坏，已跳过。`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '导入失败');
    }
  }

  const modelValue = customModel ? '__custom__' : settings.model;

  return (
    <section className="page">
      <h1>设置</h1>
      <section className="block">
        <h2>Grok</h2>
        <p className="hint">
          密钥存在这台浏览器的 localStorage，不会写进备份，也不会发给除下面这个地址以外的服务器。默认模型是 grok-4.7：xAI
          当前推荐的对话模型，并且支持图片理解。
        </p>
        <label>
          API 密钥
          <input
            type={showKey ? 'text' : 'password'}
            value={apiKey}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="xai-…"
            onChange={(event) => setApiKey(event.target.value)}
            onBlur={() => saveApiKey(apiKey)}
          />
        </label>
        <div className="row-actions">
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setShowKey((value) => !value)}>
            {showKey ? '隐藏' : '显示'}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={() => {
              setApiKey('');
              saveApiKey('');
              notify('密钥已从本机删除');
            }}
          >
            清除密钥
          </button>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => void checkKey()}>
            测试密钥
          </button>
        </div>
        <p className="hint">
          到 <a href="https://console.x.ai/team/default/api-keys" target="_blank" rel="noreferrer">console.x.ai</a> 创建密钥。测试只请求模型列表，不生成讲解。
        </p>

        <label>
          模型
          <select
            value={KNOWN_MODELS.some((model) => model.id === settings.model) && !customModel ? settings.model : modelValue}
            onChange={(event) => {
              const value = event.target.value;
              if (value === '__custom__') {
                setCustomModel(true);
                return;
              }
              setCustomModel(false);
              commit({ ...settings, model: value });
            }}
          >
            {KNOWN_MODELS.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label}
              </option>
            ))}
            <option value="__custom__">自定义模型 ID…</option>
          </select>
        </label>
        {customModel ? (
          <label>
            自定义模型 ID
            <input
              value={settings.model}
              spellCheck={false}
              onChange={(event) => commit({ ...settings, model: event.target.value.trim() })}
              placeholder="grok-4.7"
            />
          </label>
        ) : null}
        <p className="hint">识图请用 grok-4.7。只做文字讲解可以换 grok-4.3，更便宜。</p>

        <label>
          推理强度
          <select value={settings.effort} onChange={(event) => commit({ ...settings, effort: event.target.value as Effort })}>
            <option value="low">低 · 更快、更省</option>
            <option value="medium">中 · 默认</option>
            <option value="high">高 · 更慢</option>
          </select>
        </label>
        <p className="hint">grok-4.7 不设置时默认是 high。这里默认发 medium，避免手机上干等。</p>

        <details>
          <summary>接口地址</summary>
          <label>
            Base URL
            <input value={baseDraft} spellCheck={false} onChange={(event) => setBaseDraft(event.target.value)} />
          </label>
          <button type="button" className="btn btn-ghost btn-small" onClick={saveBase}>
            保存地址
          </button>
          <p className="hint">默认 https://api.x.ai/v1 。只有在网络拦截官方接口时，才改成你自己的 HTTPS 转发。</p>
        </details>
        {status ? <p className="hint">{status}</p> : null}
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      <section className="block">
        <h2>外观</h2>
        <label>
          主题
          <select value={settings.theme} onChange={(event) => commit({ ...settings, theme: event.target.value as ThemeChoice })}>
            <option value="system">跟随系统</option>
            <option value="light">浅色纸张</option>
            <option value="dark">深色</option>
          </select>
        </label>
      </section>

      <section className="block">
        <h2>备份</h2>
        <p className="hint">当前 {questions.length} 道题。JSON 备份含题目和照片，不含密钥。导入时相同编号会覆盖，不会删除本机多出来的题。</p>
        <div className="row-actions">
          <button type="button" className="btn btn-primary btn-small" onClick={() => void onExport()}>
            导出 JSON
          </button>
          <label className="btn btn-ghost btn-small">
            导入 JSON
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(event) => {
                void onImport(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </label>
        </div>
      </section>

      <section className="block">
        <h2>示例与清空</h2>
        <div className="row-actions">
          <button type="button" className="btn btn-ghost btn-small" onClick={() => void loadExamples().then((count) => notify(count ? `已放入 ${count} 道示例` : '示例已经在了'))}>
            载入示例
          </button>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => void clearExamples().then((count) => notify(count ? `已清除 ${count} 道示例` : '没有示例'))}>
            清除示例
          </button>
          <button type="button" className="btn btn-danger btn-small" onClick={() => setConfirmClear(true)}>
            清空全部错题
          </button>
        </div>
      </section>

      <section className="block privacy">
        <h2>隐私</h2>
        <p>错题、照片和复习记录只在这台浏览器的 IndexedDB 里。没有账号，也没有统计。</p>
        <p>只有你点「识别」「讲解」或「测试密钥」时，才会把内容发到上面的接口地址。请求带 store: false，让 xAI 不要为了续聊而保存这次回复。题目文字和照片仍然会作为当次请求送出。</p>
        <p>模型会错。讲解用来对照，不能代替教材和真题解析。</p>
      </section>

      {confirmClear ? (
        <Modal
          title="清空这台设备上的错题？"
          body="全部题目和照片会被删除。密钥还在。建议先导出 JSON。"
          confirmLabel="清空"
          danger
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => {
            void clearAll().then(() => {
              setConfirmClear(false);
              notify('已清空错题');
            });
          }}
        />
      ) : null}
    </section>
  );
}
