import type { SubjectId } from '../types';

export interface SubjectInfo {
  id: SubjectId;
  label: string;
  short: string;
  topics: readonly string[];
}

export const SUBJECTS: readonly SubjectInfo[] = [
  {
    id: 'math2',
    label: '数学二',
    short: '数学',
    topics: [
      '极限与连续',
      '导数与微分',
      '中值定理与导数应用',
      '不定积分',
      '定积分及其应用',
      '多元函数微分学',
      '二重积分',
      '常微分方程',
      '行列式',
      '矩阵',
      '向量与线性方程组',
      '特征值与二次型',
    ],
  },
  {
    id: 'pchem889',
    label: '889 物理化学',
    short: '物化',
    topics: [
      '气体',
      '热力学第一定律',
      '热力学第二定律',
      '多组分系统',
      '相平衡与相图',
      '化学平衡',
      '电化学',
      '化学动力学',
      '表面与胶体',
    ],
  },
  {
    id: 'eng2',
    label: '英语二',
    short: '英语',
    topics: ['词汇', '阅读', '新题型', '完形', '翻译', '写作', '长难句'],
  },
] as const;

const byId = new Map(SUBJECTS.map((subject) => [subject.id, subject]));

export function isSubject(value: unknown): value is SubjectId {
  return value === 'math2' || value === 'pchem889' || value === 'eng2';
}

export function subjectInfo(id: SubjectId): SubjectInfo {
  const info = byId.get(id);
  if (!info) throw new Error(`unknown subject ${id}`);
  return info;
}

export function subjectLabel(id: SubjectId): string {
  return subjectInfo(id).label;
}

export function topicsFor(id: SubjectId): readonly string[] {
  return subjectInfo(id).topics;
}

export function topicListForPrompt(): string {
  return SUBJECTS.map((subject) => `${subject.label}（${subject.id}）：${subject.topics.join('、')}`).join('\n');
}
