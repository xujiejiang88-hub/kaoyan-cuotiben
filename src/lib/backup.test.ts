import { describe, expect, it } from 'vitest';
import { buildExamples } from '../data/examples';
import {
  BackupError,
  base64ToBytes,
  buildBackup,
  bytesToDataUrl,
  dataUrlToBlob,
  parseBackup,
} from './backup';

describe('backup', () => {
  it('round-trips questions and images without a secret field', () => {
    const questions = buildExamples(Date.parse('2026-12-06T12:00:00Z'));
    const bytes = new Uint8Array([0, 1, 2, 250, 255]);
    const images = [
      {
        id: 'img-1',
        questionId: questions[0].id,
        mime: 'image/png',
        dataUrl: bytesToDataUrl(bytes, 'image/png'),
      },
    ];
    const file = buildBackup(questions, images, '2026-12-06T00:00:00.000Z');
    expect(file).not.toHaveProperty('apiKey');
    expect(JSON.stringify(file)).not.toContain('sk-test-secret');
    expect(Object.keys(file).sort()).toEqual(['app', 'exportedAt', 'images', 'questions', 'version']);

    const parsed = parseBackup(JSON.stringify(file));
    expect(parsed.questions).toEqual(questions);
    expect(parsed.images[0]?.dataUrl).toBe(images[0].dataUrl);
    expect(Array.from(base64ToBytes(parsed.images[0]!.dataUrl.split(',')[1]!))).toEqual(Array.from(bytes));
  });

  it('decodes a data URL back into the same bytes', async () => {
    const bytes = new Uint8Array([9, 8, 7, 6]);
    const blob = dataUrlToBlob(bytesToDataUrl(bytes, 'image/jpeg'));
    expect(blob.type).toBe('image/jpeg');
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(bytes);
  });

  it('rejects foreign files, newer versions, secrets, and bad subjects', () => {
    expect(() => parseBackup('{"app":"other","version":1,"questions":[]}')).toThrow(BackupError);
    expect(() => parseBackup('{"app":"kaoyan-cuotiben","version":2,"questions":[]}')).toThrow(/版本/);
    expect(() => parseBackup('{"app":"kaoyan-cuotiben","version":1,"apiKey":"xai-secret","questions":[]}')).toThrow(/密钥/);
    expect(() => parseBackup('not json')).toThrow(BackupError);
    const broken = {
      app: 'kaoyan-cuotiben',
      version: 1,
      exportedAt: '2026-12-06T00:00:00.000Z',
      questions: [{ id: 'a', subject: 'physics', stem: 'x' }],
      images: [],
    };
    expect(() => parseBackup(JSON.stringify(broken))).toThrow(/科目/);
  });

  it('fills missing review history and keeps an empty stem', () => {
    const raw = {
      app: 'kaoyan-cuotiben',
      version: 1,
      exportedAt: '2026-12-06T00:00:00.000Z',
      questions: [{ id: 'photo-1', subject: 'eng2', stem: '', topic: '阅读' }],
      images: [],
    };
    const parsed = parseBackup(JSON.stringify(raw));
    expect(parsed.questions[0]).toMatchObject({
      id: 'photo-1',
      subject: 'eng2',
      stem: '',
      topic: '阅读',
      reviewHistory: [],
      example: false,
    });
  });
});
