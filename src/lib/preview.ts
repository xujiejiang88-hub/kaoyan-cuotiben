const TEX_WORDS: Record<string, string> = {
  lim: 'lim',
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  ln: 'ln',
  log: 'log',
  Delta: 'Δ',
  delta: 'δ',
  to: '→',
  infty: '∞',
  times: '×',
  cdot: '·',
  circ: '°',
  pm: '±',
  leq: '≤',
  geq: '≥',
  neq: '≠',
  mathrm: '',
  mathbf: '',
  text: '',
  left: '',
  right: '',
  quad: ' ',
  qquad: ' ',
};

function texToPlain(tex: string): string {
  let text = tex;
  text = text.replace(/\^\{\\circ\}/g, '°').replace(/\^\\circ/g, '°');
  text = text.replace(/\^\{2\}/g, '²').replace(/\^2/g, '²');
  text = text.replace(/\^\{3\}/g, '³').replace(/\^3/g, '³');
  for (let pass = 0; pass < 4; pass += 1) {
    text = text.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)');
    text = text.replace(/\\dfrac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)');
  }
  text = text.replace(/\\([A-Za-z]+)/g, (_, name: string) => TEX_WORDS[name] ?? '');
  text = text.replace(/_\{([^{}]+)\}/g, '($1)');
  text = text.replace(/[{}_]/g, '');
  text = text.replace(/([Δδ])\s+(?=[A-Za-z])/g, '$1');
  return text.replace(/\s+/g, ' ').trim();
}

export function previewText(stem: string, hasImage: boolean): string {
  const flat = stem
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex: string) => ` ${texToPlain(tex)} `)
    .replace(/\$([^$\n]+)\$/g, (_, tex: string) => ` ${texToPlain(tex)} `)
    .replace(/[#>*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!flat) return hasImage ? '（照片题）' : '（空白题目）';
  return flat.length > 140 ? `${flat.slice(0, 140)}…` : flat;
}
