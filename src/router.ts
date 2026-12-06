export type Route =
  | { name: 'home' }
  | { name: 'list' }
  | { name: 'add' }
  | { name: 'settings' }
  | { name: 'review' }
  | { name: 'detail'; id: string; explain: boolean }
  | { name: 'edit'; id: string };

export function parseHash(hash: string): Route {
  const raw = (hash.startsWith('#') ? hash.slice(1) : hash) || '/';
  const [path, query = ''] = raw.split('?');
  const explain = new URLSearchParams(query).get('explain') === '1';
  if (path === '/' || path === '') return { name: 'home' };
  if (path === '/list') return { name: 'list' };
  if (path === '/add') return { name: 'add' };
  if (path === '/settings') return { name: 'settings' };
  if (path === '/review') return { name: 'review' };
  const detail = /^\/q\/([^/]+)$/.exec(path);
  if (detail) return { name: 'detail', id: decodeURIComponent(detail[1]), explain };
  const edit = /^\/edit\/([^/]+)$/.exec(path);
  if (edit) return { name: 'edit', id: decodeURIComponent(edit[1]) };
  return { name: 'home' };
}

export function navigate(hash: string): void {
  const next = hash.startsWith('#') ? hash : `#${hash}`;
  if (window.location.hash === next) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else window.location.hash = next;
}
