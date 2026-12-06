import { describe, expect, it } from 'vitest';
import { classifyLocal, parseClassification } from './classify';

describe('local classification', () => {
  it('maps math, physical chemistry, and English keywords', () => {
    expect(classifyLocal('求极限 lim (1-cos x)/x^2')).toMatchObject({ subject: 'math2', topic: '极限与连续' });
    expect(classifyLocal('计算二重积分 ∬_D (x+y) dσ')).toMatchObject({ subject: 'math2', topic: '二重积分' });
    expect(classifyLocal('求矩阵 A 的特征值')).toMatchObject({ subject: 'math2', topic: '特征值与二次型' });
    expect(classifyLocal('吉布斯自由能与化学平衡常数 K')).toMatchObject({
      subject: 'pchem889',
      topic: '化学平衡',
    });
    expect(classifyLocal('能斯特方程算电极电势')).toMatchObject({ subject: 'pchem889', topic: '电化学' });
    expect(classifyLocal('这道完形填空 The rate was slow')).toMatchObject({ subject: 'eng2', topic: '完形' });
    expect(classifyLocal('小作文：建议信')).toMatchObject({ subject: 'eng2', topic: '写作' });
  });

  it('returns null when the text has no subject signal', () => {
    expect(classifyLocal('')).toBeNull();
    expect(classifyLocal('今天把笔记本整理了一下')).toBeNull();
  });

  it('parses a Grok JSON classification and ignores prose around it', () => {
    expect(parseClassification('分类如下 {"subject":"eng2","topic":"翻译"}')).toEqual({
      subject: 'eng2',
      topic: '翻译',
    });
    expect(parseClassification('{"subject":"nope","topic":"翻译"}')).toBeNull();
    expect(parseClassification('不是 json')).toBeNull();
  });
});
