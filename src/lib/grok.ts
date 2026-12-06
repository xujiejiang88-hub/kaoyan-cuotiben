import { errorFromStatus, GrokError, NETWORK_MESSAGE } from './apiError';
import { parseClassification } from './classify';
import { subjectLabel, topicListForPrompt } from './topics';
import { extractOutputText, parseSseFrames, visibleTextDelta } from './sse';
import { supportsEffort, supportsVision } from './settings';
import { normalizeBaseUrl } from './urls';
import type { Effort, Question } from '../types';

export interface GrokConfig {
  apiKey: string;
  model: string;
  baseUrl: string;
  effort: Effort;
  signal?: AbortSignal;
}

type InputContent =
  | string
  | Array<{ type: 'input_text'; text: string } | { type: 'input_image'; image_url: string; detail: 'high' }>;

interface InputMessage {
  role: 'system' | 'user';
  content: InputContent;
}

const EXPLAIN_SYSTEM = `你是一位耐心的考研辅导老师。学生是化学工程专业本科生，准备 2027 考研，科目是数学二、889 物理化学、英语二。
用中文分步讲解这道错题：
- 先点出可能错在哪里
- 再写正确思路，步骤短、能在手机上读完
- 数学和物化公式用 LaTeX：行内 $...$，独立一行 $$...$$
- 英语题给出参考译文或正确选项的理由，并点出词汇或语法坑
- 最后一行以「记忆要点：」开头
- 不要编造题目里没有的条件；图片看不清就直接说
- 不要输出开场白`;

function classifySystem(): string {
  return `你帮学生给考研错题分类。只输出一个 JSON 对象，不要 Markdown。
格式：{"subject":"math2"|"pchem889"|"eng2","topic":"知识点"}
topic 优先从下面的列表里选，列表没有才用不超过 12 个字的中文。
${topicListForPrompt()}`;
}

function withTimeout(signal: AbortSignal | undefined, ms: number): AbortSignal {
  const timeout = AbortSignal.timeout(ms);
  const signals = signal ? [signal, timeout] : [timeout];
  if (typeof AbortSignal.any === 'function') return AbortSignal.any(signals);
  const controller = new AbortController();
  for (const item of signals) {
    if (item.aborted) {
      controller.abort(item.reason);
      break;
    }
    item.addEventListener('abort', () => controller.abort(item.reason), { once: true });
  }
  return controller.signal;
}

async function createResponse(config: GrokConfig, input: InputMessage[], stream: boolean): Promise<Response> {
  const base = normalizeBaseUrl(config.baseUrl);
  if (!base) throw new GrokError('接口地址只接受 https，或本机的 http://localhost', 'bad');
  if (!config.apiKey.trim()) throw new GrokError('还没有填写 API 密钥。打开设置，密钥只保存在这台设备上。', 'auth');

  const body: Record<string, unknown> = {
    model: config.model.trim() || 'grok-4.7',
    store: false,
    stream,
    input,
  };
  if (supportsEffort(config.model)) body.reasoning = { effort: config.effort };

  const signal = withTimeout(config.signal, stream ? 180_000 : 90_000);
  let response: Response;
  try {
    response = await fetch(`${base}/responses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (isAbort(error) || signal.aborted) {
      if (config.signal?.aborted) throw error;
      throw new GrokError('等太久了。可以把设置里的推理强度改成「低」再试。', 'network');
    }
    throw new GrokError(NETWORK_MESSAGE, 'network');
  }
  if (!response.ok) {
    throw errorFromStatus(response.status, await readBody(response), response.headers.get('retry-after'));
  }
  return response;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { error: text.slice(0, 240) };
  }
}

export async function completeText(config: GrokConfig, input: InputMessage[]): Promise<string> {
  const response = await createResponse(config, input, false);
  const payload = await readBody(response);
  const text = extractOutputText(payload).trim();
  if (!text) throw new GrokError('模型没有返回文字', 'empty');
  return text;
}

export async function streamText(
  config: GrokConfig,
  input: InputMessage[],
  onDelta: (chunk: string) => void,
  onPhase?: (phase: 'thinking' | 'writing') => void,
): Promise<string> {
  const response = await createResponse(config, input, true);
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('text/event-stream') || !response.body) {
    const text = extractOutputText(await readBody(response)).trim();
    if (!text) throw new GrokError('模型没有返回文字', 'empty');
    onDelta(text);
    return text;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  let full = '';
  let writing = false;

  const consume = (chunk: string, flush: boolean) => {
    const parsed = parseSseFrames(flush ? `${chunk}\n\n` : chunk);
    pending = flush ? '' : parsed.rest;
    for (const frame of parsed.frames) {
      let payload: { type?: string } | null = null;
      try {
        payload = JSON.parse(frame.data) as { type?: string };
      } catch {
        payload = null;
      }
      const type = payload?.type || frame.event;
      if (!writing && type.includes('reasoning')) onPhase?.('thinking');
      const delta = visibleTextDelta(frame);
      if (delta) {
        if (!writing) {
          writing = true;
          onPhase?.('writing');
        }
        full += delta;
        onDelta(delta);
      }
    }
  };

  try {
    while (true) {
      const step = await reader.read();
      if (step.done) break;
      pending += decoder.decode(step.value, { stream: true });
      consume(pending, false);
    }
    pending += decoder.decode();
    if (pending.trim()) consume(pending, true);
  } catch (error) {
    if (isAbort(error) || config.signal?.aborted) throw error;
    throw new GrokError(NETWORK_MESSAGE, 'network');
  }

  if (!full.trim()) throw new GrokError('模型没有返回文字', 'empty');
  return full;
}

export async function classifyWithGrok(config: GrokConfig, text: string): Promise<{ subject: Question['subject']; topic: string } | null> {
  const answer = await completeText({ ...config, effort: 'low' }, [
    { role: 'system', content: classifySystem() },
    { role: 'user', content: text.slice(0, 6000) },
  ]);
  return parseClassification(answer);
}

export async function transcribeImage(config: GrokConfig, dataUrl: string): Promise<string> {
  if (!supportsVision(config.model)) {
    throw new GrokError('文档标明支持识图的是 grok-4.7。请先在设置里换成这个模型。', 'model');
  }
  return completeText(config, [
    {
      role: 'user',
      content: [
        {
          type: 'input_text',
          text: '请只转录图片里的题目，输出 Markdown。数学公式用 $...$ 或 $$...$$。不要解题。看不清的地方写成【看不清】。',
        },
        { type: 'input_image', image_url: dataUrl, detail: 'high' },
      ],
    },
  ]);
}

export async function streamExplanation(
  config: GrokConfig,
  question: Pick<Question, 'subject' | 'topic' | 'stem' | 'wrongAnswer' | 'correctAnswer' | 'notes'>,
  imageDataUrl: string | null,
  onDelta: (chunk: string) => void,
  onPhase?: (phase: 'thinking' | 'writing') => void,
): Promise<string> {
  const lines = [
    `科目：${subjectLabel(question.subject)}`,
    `知识点：${question.topic || '未填'}`,
    `题目：\n${question.stem || '（题目在图片里）'}`,
  ];
  if (question.wrongAnswer.trim()) lines.push(`学生的错误答案：\n${question.wrongAnswer.trim()}`);
  if (question.correctAnswer.trim()) lines.push(`学生写下的正确答案（可能也不对，请自行判断）：\n${question.correctAnswer.trim()}`);
  if (question.notes.trim()) lines.push(`学生备注：\n${question.notes.trim()}`);
  if (imageDataUrl) lines.push('题目照片也附上了，请一并阅读。');

  const content: InputContent = imageDataUrl
    ? [
        { type: 'input_text', text: lines.join('\n\n') },
        { type: 'input_image', image_url: imageDataUrl, detail: 'high' },
      ]
    : lines.join('\n\n');

  if (imageDataUrl && !supportsVision(config.model)) {
    throw new GrokError('这道题要连图片一起看，请在设置里把模型换成 grok-4.7。', 'model');
  }

  return streamText(
    config,
    [
      { role: 'system', content: EXPLAIN_SYSTEM },
      { role: 'user', content },
    ],
    onDelta,
    onPhase,
  );
}

export async function testApiKey(config: GrokConfig): Promise<string> {
  const base = normalizeBaseUrl(config.baseUrl);
  if (!base) throw new GrokError('接口地址只接受 https，或本机的 http://localhost', 'bad');
  if (!config.apiKey.trim()) throw new GrokError('还没有填写 API 密钥', 'auth');
  const signal = withTimeout(config.signal, 20_000);
  let response: Response;
  try {
    response = await fetch(`${base}/models`, {
      headers: { Authorization: `Bearer ${config.apiKey.trim()}` },
      signal,
    });
  } catch (error) {
    if (isAbort(error)) throw error;
    throw new GrokError(NETWORK_MESSAGE, 'network');
  }
  if (!response.ok) throw errorFromStatus(response.status, await readBody(response), response.headers.get('retry-after'));
  return '密钥可用';
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError');
}
