import { addLocalDays, startOfLocalDay } from '../lib/dates';
import { DEFAULT_EASE } from '../lib/sm2';
import type { Question } from '../types';

export const EXAMPLE_IDS = {
  math: 'example-math-limit',
  chem: 'example-pchem-expansion',
  eng: 'example-eng-rule',
} as const;

export function buildExamples(now: number): Question[] {
  const today = startOfLocalDay(now);
  const yesterday = addLocalDays(today, -1);
  return [
    {
      id: EXAMPLE_IDS.math,
      subject: 'math2',
      topic: '极限与连续',
      stem: '求极限\n\n$$\\lim_{x \\to 0} \\frac{1-\\cos x}{x^2}$$',
      wrongAnswer: '我写成了 $0$。分子分母都趋向 $0$，就当成没有极限了。',
      correctAnswer: '$\\dfrac{1}{2}$',
      notes: '示例题。等价无穷小和洛必达都能做，别在 $0/0$ 时直接写 0。',
      imageId: null,
      explanation: `这是 $\\frac{0}{0}$ 型，不是“没有极限”。

**错在哪：** $1-\\cos x$ 和 $x^2$ 同时趋向 0，商的极限要单独求，不能把两个 0 约成 0。

**等价无穷小：** 当 $x \\to 0$ 时，$1-\\cos x \\sim \\frac{1}{2}x^2$，所以

$$\\lim_{x \\to 0} \\frac{1-\\cos x}{x^2} = \\lim_{x \\to 0} \\frac{\\frac{1}{2}x^2}{x^2} = \\frac{1}{2}$$

**洛必达：** 分子分母求导得 $\\frac{\\sin x}{2x}$，再求一次得 $\\frac{\\cos x}{2}$，代入 $x=0$ 仍是 $\\frac{1}{2}$。

记忆要点：见到 $1-\\cos x$，先想起 $\\frac{1}{2}x^2$。`,
      explanationModel: null,
      createdAt: addLocalDays(today, -2) + 36_000_000,
      updatedAt: yesterday + 72_000_000,
      ease: 1.96,
      intervalDays: 1,
      repetitions: 0,
      dueAt: today,
      reviewHistory: [
        {
          at: yesterday + 72_000_000,
          outcome: 'again',
          quality: 1,
          ease: 1.96,
          intervalDays: 1,
          dueAt: today,
        },
      ],
      example: true,
    },
    {
      id: EXAMPLE_IDS.chem,
      subject: 'pchem889',
      topic: '热力学第一定律',
      stem: '理想气体向真空自由膨胀，绝热。判断：$\\Delta U = 0$，所以 $Q = 0$ 且 $W = -P\\Delta V$。哪里错了？',
      wrongAnswer: '我用始态压强算了体积功，得到 $W < 0$，又为了凑 $\\Delta U = 0$ 硬写了一个 $Q$。',
      correctAnswer: '自由膨胀 $P_{外}=0$，所以 $W=0$；绝热 $Q=0$，因而 $\\Delta U=0$，$\\Delta T=0$。',
      notes: '示例题。自由膨胀不能套 $-P\\Delta V$ 里的始态压强。',
      imageId: null,
      explanation: `按本题的符号，$\\Delta U = Q + W$。

**过程量：** 向真空膨胀，外界压强是 0，体积功 $W = 0$。题目又说绝热，所以 $Q = 0$。于是 $\\Delta U = 0$。

**状态量：** 理想气体的 $U$ 只是温度的函数，$\\Delta U = 0$ 推出 $\\Delta T = 0$。

**错在哪：** $-P\\Delta V$ 里的 $P$ 必须是外压。始态气体自己的压强不能拿来算自由膨胀的功。这个过程不可逆，$\\Delta S > 0$，但不能因此改写 $\\Delta U$。

记忆要点：自由膨胀，外压为零，功为零。`,
      explanationModel: null,
      createdAt: yesterday + 10_000_000,
      updatedAt: yesterday + 10_000_000,
      ease: DEFAULT_EASE,
      intervalDays: 0,
      repetitions: 0,
      dueAt: today,
      reviewHistory: [],
      example: true,
    },
    {
      id: EXAMPLE_IDS.eng,
      subject: 'eng2',
      topic: '翻译',
      stem: '英译汉：\n\nThe discovery that the reaction rate doubles with every $10^{\\circ}\\mathrm{C}$ rise is often a useful rule of thumb, but it is not a law.',
      wrongAnswer: '发现反应速率每上升 10 度就加倍，这经常是有用的拇指规则，但不是法律。',
      correctAnswer: '反应速率随温度每升高 10℃ 而加倍，这一现象常常是有用的经验法则，但并不是定律。',
      notes: '示例题。rule of thumb 不是「拇指规则」，law 在科学语境里是定律。',
      imageId: null,
      explanation: `**错在哪：** 两个词都被字面译死了。rule of thumb 是经验法则；科学文章里的 law 是定律，不是法律。

**拆句子：** The discovery that ... 里的 that 从句说明 discovery 的内容，翻译时可以先说发现的内容，再收一句「这一现象」。doubles with every 10°C rise 是「每升高 10℃ 变为原来的两倍」。

**参考译文：** 反应速率随温度每升高 10℃ 而加倍，这一现象常常是有用的经验法则，但并不是定律。

记忆要点：rule of thumb = 经验法则；科学语境的 law = 定律。`,
      explanationModel: null,
      createdAt: today + 9_000_000,
      updatedAt: today + 9_000_000,
      ease: DEFAULT_EASE,
      intervalDays: 6,
      repetitions: 2,
      dueAt: addLocalDays(today, 6),
      reviewHistory: [
        {
          at: addLocalDays(today, -6) + 9_000_000,
          outcome: 'good',
          quality: 4,
          ease: DEFAULT_EASE,
          intervalDays: 1,
          dueAt: addLocalDays(today, -5),
        },
        {
          at: today + 9_000_000,
          outcome: 'good',
          quality: 4,
          ease: DEFAULT_EASE,
          intervalDays: 6,
          dueAt: addLocalDays(today, 6),
        },
      ],
      example: true,
    },
  ];
}
