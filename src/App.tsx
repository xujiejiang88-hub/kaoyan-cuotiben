import { useEffect, useState } from 'react';
import { EditorPage } from './pages/EditorPage';
import { DetailPage } from './pages/DetailPage';
import { HomePage } from './pages/HomePage';
import { ListPage } from './pages/ListPage';
import { ReviewPage } from './pages/ReviewPage';
import { SettingsPage } from './pages/SettingsPage';
import { examChip } from './lib/dates';
import { isDue } from './lib/sm2';
import { parseHash, type Route } from './router';
import { NotebookProvider, useNotebook } from './store/NotebookContext';

function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const sync = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  return route;
}

function Shell() {
  const route = useRoute();
  const { ready, dbError, questions, now, toast } = useNotebook();
  const dueCount = questions.filter((question) => isDue(question, now)).length;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  const current = (name: Route['name']) => (route.name === name ? 'page' : undefined);
  const question = route.name === 'detail' || route.name === 'edit' ? questions.find((item) => item.id === route.id) : undefined;

  return (
    <div className="shell">
      <header className="top">
        <div>
          <p className="brand-kicker">2027 考研</p>
          <p className="brand">错题本</p>
        </div>
        <p className="countdown">{examChip(new Date(now))}</p>
      </header>
      {toast ? (
        <p className="toast" role="status">
          {toast}
        </p>
      ) : null}
      <main className="main">
        {dbError ? (
          <p className="error" role="alert">
            {dbError}
          </p>
        ) : !ready ? (
          <p className="hint loading">正在打开错题本…</p>
        ) : route.name === 'home' ? (
          <HomePage />
        ) : route.name === 'list' ? (
          <ListPage />
        ) : route.name === 'add' ? (
          <EditorPage key="new" existing={null} />
        ) : route.name === 'settings' ? (
          <SettingsPage />
        ) : route.name === 'review' ? (
          <ReviewPage key="review" />
        ) : route.name === 'edit' ? (
          question ? <EditorPage key={question.id} existing={question} /> : <Missing />
        ) : route.name === 'detail' ? (
          question ? <DetailPage key={question.id} question={question} autoExplain={route.explain} /> : <Missing />
        ) : (
          <HomePage />
        )}
      </main>
      <nav className="nav" aria-label="主导航">
        <a href="#/" aria-current={current('home')}>
          复习
          {dueCount > 0 ? <span className="nav-count">{dueCount > 99 ? '99+' : dueCount}</span> : null}
        </a>
        <a href="#/list" aria-current={current('list')}>
          错题
        </a>
        <a className="nav-add" href="#/add" aria-current={current('add')}>
          记下
        </a>
        <a href="#/settings" aria-current={current('settings')}>
          设置
        </a>
      </nav>
    </div>
  );
}

function Missing() {
  return (
    <section className="page">
      <div className="empty">
        <p>这道题不在本机上。</p>
        <a className="btn btn-primary" href="#/list">
          返回错题
        </a>
      </div>
    </section>
  );
}

export function App() {
  return (
    <NotebookProvider>
      <Shell />
    </NotebookProvider>
  );
}
