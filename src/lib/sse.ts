export interface SseFrame {
  event: string;
  data: string;
}

export function parseSseFrames(buffer: string): { frames: SseFrame[]; rest: string } {
  const chunks = buffer.split(/\r?\n\r?\n/);
  const rest = chunks.pop() ?? '';
  const frames: SseFrame[] = [];
  for (const chunk of chunks) {
    if (!chunk.trim()) continue;
    let event = '';
    const dataLines: string[] = [];
    for (const line of chunk.split(/\r?\n/)) {
      if (!line || line.startsWith(':')) continue;
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
    }
    if (dataLines.length) frames.push({ event, data: dataLines.join('\n') });
  }
  return { frames, rest };
}

/** Answer text only. Reasoning summaries and legacy reasoning_content are ignored. */
export function visibleTextDelta(frame: SseFrame): string | null {
  if (frame.data === '[DONE]') return null;
  let payload: unknown;
  try {
    payload = JSON.parse(frame.data);
  } catch {
    return null;
  }
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  const type = typeof record.type === 'string' ? record.type : frame.event;
  if (type === 'response.output_text.delta' && typeof record.delta === 'string') return record.delta;

  const choices = record.choices;
  if (!Array.isArray(choices) || !choices[0] || typeof choices[0] !== 'object') return null;
  const delta = (choices[0] as { delta?: unknown }).delta;
  if (!delta || typeof delta !== 'object') return null;
  const content = (delta as { content?: unknown }).content;
  return typeof content === 'string' && content ? content : null;
}

export function extractOutputText(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const record = payload as Record<string, unknown>;
  if (typeof record.output_text === 'string' && record.output_text) return record.output_text;
  if (Array.isArray(record.output)) {
    const parts: string[] = [];
    for (const item of record.output) {
      if (!item || typeof item !== 'object') continue;
      const content = (item as { content?: unknown }).content;
      if (!Array.isArray(content)) continue;
      for (const part of content) {
        if (!part || typeof part !== 'object') continue;
        const typed = part as { type?: unknown; text?: unknown };
        if (typed.type === 'output_text' && typeof typed.text === 'string') parts.push(typed.text);
      }
    }
    if (parts.length) return parts.join('');
  }
  const choices = record.choices;
  if (Array.isArray(choices) && choices[0] && typeof choices[0] === 'object') {
    const message = (choices[0] as { message?: { content?: unknown } }).message;
    if (message && typeof message.content === 'string') return message.content;
  }
  return '';
}
