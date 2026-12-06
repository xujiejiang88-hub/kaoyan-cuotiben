import { isSubject } from './topics';
import type { BackupFile, BackupImage, Question, ReviewEvent, ReviewOutcome, SubjectId } from '../types';

export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupError';
  }
}

const SECRET_KEYS = ['apiKey', 'api_key', 'xaiKey', 'authorization', 'token'];

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    const slice = bytes.subarray(index, index + chunk);
    let part = '';
    for (let offset = 0; offset < slice.length; offset += 1) part += String.fromCharCode(slice[offset]!);
    binary += part;
  }
  return btoa(binary);
}

export function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function bytesToDataUrl(bytes: Uint8Array, mime: string): string {
  return `data:${mime};base64,${bytesToBase64(bytes)}`;
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return bytesToDataUrl(bytes, blob.type || 'application/octet-stream');
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl);
  if (!match) throw new BackupError('图片数据不是 data URL');
  const mime = match[1] || 'application/octet-stream';
  const isBase64 = Boolean(match[2]);
  const payload = match[3] ?? '';
  if (!isBase64) {
    return new Blob([decodeURIComponent(payload)], { type: mime });
  }
  const bytes = base64ToBytes(payload);
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return new Blob([copy], { type: mime });
}

export function buildBackup(questions: readonly Question[], images: readonly BackupImage[], exportedAt: string): BackupFile {
  return {
    app: 'kaoyan-cuotiben',
    version: 1,
    exportedAt,
    questions: questions.map(cloneQuestion),
    images: images.map((image) => ({ ...image })),
  };
}

export function parseBackup(raw: string): BackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new BackupError('这不是合法的 JSON 文件');
  }
  if (!parsed || typeof parsed !== 'object') throw new BackupError('备份内容为空');
  const record = parsed as Record<string, unknown>;
  for (const key of SECRET_KEYS) {
    if (key in record) throw new BackupError('备份里不该有密钥字段，已拒绝导入');
  }
  if (record.app !== 'kaoyan-cuotiben') throw new BackupError('这不是考研错题本的备份');
  if (record.version !== 1) throw new BackupError('备份版本不受支持，请先更新这个页面');
  if (!Array.isArray(record.questions)) throw new BackupError('备份里没有错题列表');
  const questions = record.questions.map((item, index) => sanitizeQuestion(item, index));
  const images = Array.isArray(record.images) ? record.images.map((item, index) => sanitizeImage(item, index)) : [];
  const exportedAt = typeof record.exportedAt === 'string' ? record.exportedAt : new Date().toISOString();
  return { app: 'kaoyan-cuotiben', version: 1, exportedAt, questions, images };
}

function cloneQuestion(question: Question): Question {
  return {
    ...question,
    reviewHistory: question.reviewHistory.map((event) => ({ ...event })),
  };
}

function sanitizeQuestion(input: unknown, index: number): Question {
  if (!input || typeof input !== 'object') throw new BackupError(`第 ${index + 1} 题格式不对`);
  const record = input as Record<string, unknown>;
  const id = requiredString(record.id, `第 ${index + 1} 题缺少编号`);
  if (!isSubject(record.subject)) throw new BackupError(`第 ${index + 1} 题的科目无法识别`);
  const subject: SubjectId = record.subject;
  const now = Date.now();
  return {
    id,
    subject,
    topic: stringOr(record.topic, '综合').slice(0, 40),
    stem: stringOr(record.stem, ''),
    wrongAnswer: stringOr(record.wrongAnswer, ''),
    correctAnswer: stringOr(record.correctAnswer, ''),
    notes: stringOr(record.notes, ''),
    imageId: typeof record.imageId === 'string' && record.imageId ? record.imageId : null,
    explanation: stringOr(record.explanation, ''),
    explanationModel: typeof record.explanationModel === 'string' ? record.explanationModel : null,
    createdAt: finiteNumber(record.createdAt, now),
    updatedAt: finiteNumber(record.updatedAt, now),
    ease: Math.max(1.3, finiteNumber(record.ease, 2.5)),
    intervalDays: Math.max(0, Math.round(finiteNumber(record.intervalDays, 0))),
    repetitions: Math.max(0, Math.round(finiteNumber(record.repetitions, 0))),
    dueAt: finiteNumber(record.dueAt, now),
    reviewHistory: Array.isArray(record.reviewHistory) ? record.reviewHistory.map(sanitizeEvent) : [],
    example: record.example === true,
  };
}

function sanitizeEvent(input: unknown): ReviewEvent {
  const record = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const outcome: ReviewOutcome = record.outcome === 'good' ? 'good' : 'again';
  return {
    at: finiteNumber(record.at, Date.now()),
    outcome,
    quality: finiteNumber(record.quality, outcome === 'good' ? 4 : 1),
    ease: finiteNumber(record.ease, 2.5),
    intervalDays: finiteNumber(record.intervalDays, 1),
    dueAt: finiteNumber(record.dueAt, Date.now()),
  };
}

function sanitizeImage(input: unknown, index: number): BackupImage {
  if (!input || typeof input !== 'object') throw new BackupError(`第 ${index + 1} 张图片格式不对`);
  const record = input as Record<string, unknown>;
  if (typeof record.id !== 'string' || !record.id) throw new BackupError(`第 ${index + 1} 张图片缺少编号`);
  if (typeof record.dataUrl !== 'string' || !record.dataUrl.startsWith('data:')) {
    throw new BackupError(`第 ${index + 1} 张图片数据损坏`);
  }
  return {
    id: record.id,
    questionId: typeof record.questionId === 'string' ? record.questionId : null,
    mime: typeof record.mime === 'string' && record.mime ? record.mime : 'image/jpeg',
    dataUrl: record.dataUrl,
  };
}

function requiredString(value: unknown, message: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new BackupError(message);
  return value;
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
