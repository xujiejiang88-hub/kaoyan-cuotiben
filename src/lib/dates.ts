export const EXAM_START = { year: 2026, month: 12, day: 19 } as const;

export function startOfLocalDay(ts: number): number {
  const date = new Date(ts);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export function addLocalDays(dayStart: number, days: number): number {
  const date = new Date(dayStart);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

export function daysUntilExam(now: Date = new Date()): number {
  const exam = new Date(EXAM_START.year, EXAM_START.month - 1, EXAM_START.day);
  exam.setHours(0, 0, 0, 0);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Math.round((exam.getTime() - today.getTime()) / 86_400_000);
}

export function examCountdownLabel(now: Date = new Date()): string {
  const days = daysUntilExam(now);
  if (days > 1) return `距 12 月 19 日还有 ${days} 天`;
  if (days === 1) return '明天开考';
  if (days === 0) return '今天是考试第一天';
  return '2026 年 12 月这场已经考完';
}

export function examChip(now: Date = new Date()): string {
  const days = daysUntilExam(now);
  if (days > 0) return `还有 ${days} 天`;
  if (days === 0) return '今天开考';
  return '这场已考完';
}

export function formatDue(dueAt: number, now: number): string {
  const diff = Math.round((startOfLocalDay(dueAt) - startOfLocalDay(now)) / 86_400_000);
  if (diff < 0) return `逾期 ${-diff} 天`;
  if (diff === 0) return '今天';
  if (diff === 1) return '明天';
  if (diff < 14) return `${diff} 天后`;
  const date = new Date(dueAt);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function intervalLabel(intervalDays: number): string {
  if (intervalDays <= 0) return '今天再看';
  if (intervalDays === 1) return '明天再看';
  return `${intervalDays} 天后再看`;
}

export function formatDateTime(ts: number): string {
  const date = new Date(ts);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDay(ts: number): string {
  const date = new Date(ts);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}
