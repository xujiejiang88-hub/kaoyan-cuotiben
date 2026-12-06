import { isSubject, topicsFor } from './topics';
import type { SubjectId } from '../types';

export interface LocalClassification {
  subject: SubjectId;
  topic: string;
  term: string;
}

interface Rule {
  subject: SubjectId;
  topic: string;
  weight: number;
  pattern: RegExp;
  term: string;
}

function rule(subject: SubjectId, topic: string, weight: number, source: string, term = source): Rule {
  return { subject, topic, weight, pattern: new RegExp(source, 'i'), term };
}

const RULES: Rule[] = [
  rule('math2', '极限与连续', 3, '极限'),
  rule('math2', '极限与连续', 3, '\\\\lim|\\blim\\b'),
  rule('math2', '极限与连续', 2, '等价无穷小|无穷小|连续'),
  rule('math2', '导数与微分', 3, '导数|微分|洛必达|偏导'),
  rule('math2', '中值定理与导数应用', 3, '中值定理|泰勒|罗尔|拉格朗日|柯西中值|单调|凹凸|极值|拐点'),
  rule('math2', '不定积分', 3, '不定积分'),
  rule('math2', '定积分及其应用', 3, '定积分|换元积分|分部积分|反常积分'),
  rule('math2', '定积分及其应用', 2, '积分'),
  rule('math2', '多元函数微分学', 3, '多元|偏导数|全微分|方向导数'),
  rule('math2', '二重积分', 4, '二重积分'),
  rule('math2', '常微分方程', 4, '微分方程|特征方程|通解'),
  rule('math2', '行列式', 3, '行列式'),
  rule('math2', '矩阵', 3, '矩阵|逆矩阵|初等变换|秩'),
  rule('math2', '向量与线性方程组', 3, '线性方程组|向量组|基础解系|克拉默'),
  rule('math2', '特征值与二次型', 4, '特征值|特征向量|二次型|正交矩阵|相似对角'),

  rule('pchem889', '气体', 2, '理想气体|范德华|压缩因子'),
  rule('pchem889', '热力学第一定律', 4, '热力学第一定律|盖斯|焓|内能|ΔU|\\\\Delta U'),
  rule('pchem889', '热力学第二定律', 4, '热力学第二定律|熵|卡诺|克劳修斯|吉布斯自由能|亥姆霍兹'),
  rule('pchem889', '多组分系统', 4, '化学势|偏摩尔|活度|逸度|拉乌尔|亨利定律|多组分'),
  rule('pchem889', '相平衡与相图', 4, '相图|相平衡|杠杆规则|克拉佩龙|克劳修斯-克拉佩龙|共沸点|低共熔'),
  rule('pchem889', '化学平衡', 5, '平衡常数'),
  rule('pchem889', '化学平衡', 4, '化学平衡|标准平衡|等温方程'),
  rule('pchem889', '电化学', 4, '电化学|能斯特|电极电位|电极电势|电解|电导|法拉第'),
  rule('pchem889', '化学动力学', 4, '反应速率|速率常数|半衰期|阿伦尼乌斯|基元反应|动力学'),
  rule('pchem889', '表面与胶体', 4, '表面张力|吸附|胶体|胶束|朗缪尔|吉布斯吸附|双电层'),

  rule('eng2', '完形', 4, '完形|完型|cloze'),
  rule('eng2', '翻译', 4, '翻译|translate|英译汉|汉译英'),
  rule('eng2', '写作', 4, '写作|作文|小作文|大作文|书信'),
  rule('eng2', '新题型', 4, '新题型|七选五|小标题|段落排序'),
  rule('eng2', '词汇', 3, '词汇|词义辨析|近义词'),
  rule('eng2', '长难句', 3, '长难句|从句|非谓语'),
  rule('eng2', '阅读', 2, '阅读理解|主旨|推断'),
];

export function classifyLocal(text: string): LocalClassification | null {
  const source = text.trim();
  if (!source) return null;

  const scores = new Map<string, { subject: SubjectId; topic: string; score: number; term: string }>();
  for (const item of RULES) {
    if (!item.pattern.test(source)) continue;
    const key = `${item.subject}:${item.topic}`;
    const current = scores.get(key);
    if (!current) {
      scores.set(key, { subject: item.subject, topic: item.topic, score: item.weight, term: item.term });
    } else {
      current.score += item.weight;
    }
  }

  const englishWords = source.match(/\b[A-Za-z]{2,}\b/g)?.length ?? 0;
  if (englishWords >= 12 && !scores.has('eng2:阅读') && ![...scores.keys()].some((key) => key.startsWith('eng2:'))) {
    scores.set('eng2:阅读', { subject: 'eng2', topic: '阅读', score: 2, term: '英文段落' });
  }

  let best: { subject: SubjectId; topic: string; score: number; term: string } | null = null;
  for (const candidate of scores.values()) {
    if (!best || candidate.score > best.score) best = candidate;
  }
  if (!best || best.score <= 0) return null;
  return { subject: best.subject, topic: best.topic, term: best.term };
}

export function parseClassification(text: string): { subject: SubjectId; topic: string } | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]) as { subject?: unknown; topic?: unknown };
    if (!isSubject(parsed.subject)) return null;
    const rawTopic = typeof parsed.topic === 'string' ? parsed.topic.trim() : '';
    const known = topicsFor(parsed.subject);
    const topic = known.find((item) => item === rawTopic) ?? rawTopic.slice(0, 40);
    if (!topic) return null;
    return { subject: parsed.subject, topic };
  } catch {
    return null;
  }
}
