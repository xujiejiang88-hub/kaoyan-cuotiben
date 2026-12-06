export type GrokErrorKind = 'auth' | 'rate' | 'model' | 'bad' | 'network' | 'empty';

export class GrokError extends Error {
  readonly kind: GrokErrorKind;

  constructor(message: string, kind: GrokErrorKind) {
    super(message);
    this.name = 'GrokError';
    this.kind = kind;
  }
}

export function messageFromBody(body: unknown): string {
  if (!body || typeof body !== 'object') return '';
  const record = body as Record<string, unknown>;
  if (typeof record.error === 'string') return record.error;
  if (record.error && typeof record.error === 'object') {
    const message = (record.error as { message?: unknown }).message;
    if (typeof message === 'string') return message;
  }
  if (typeof record.message === 'string') return record.message;
  return '';
}

export function errorFromStatus(status: number, body: unknown, retryAfter: string | null = null): GrokError {
  const detail = messageFromBody(body).replace(/\s+/g, ' ').trim().slice(0, 240);
  const suffix = detail ? `（${detail}）` : '';
  if (status === 401 || status === 403) {
    return new GrokError(`密钥无效或没有权限${suffix}`, 'auth');
  }
  if (status === 429) {
    const wait = retryAfter ? `，约 ${retryAfter} 秒后再试` : '';
    return new GrokError(`请求太频繁，触发了频率限制${wait}`, 'rate');
  }
  if (status === 413) {
    return new GrokError('图片或题目太长，接口拒绝了这次请求', 'bad');
  }
  if (/does not exist|model|not found/i.test(detail)) {
    return new GrokError(`当前模型不可用，请在设置里改成 grok-4.7${suffix}`, 'model');
  }
  if (status >= 500) return new GrokError(`xAI 服务暂时出错${suffix}`, 'bad');
  return new GrokError(`请求没有成功（HTTP ${status}）${suffix}`, 'bad');
}

export const NETWORK_MESSAGE =
  '连不上 api.x.ai。请检查网络或拦截插件。2026-12-06 实测浏览器跨域预检会返回 Access-Control-Allow-Origin: *，一般不必自建代理。若网络访问不了 x.ai，可在设置里把接口地址改成你自己的 HTTPS 转发；密钥只会发往这个地址。';
