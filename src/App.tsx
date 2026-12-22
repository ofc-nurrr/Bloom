import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AdminPage } from './components/AdminPage.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { SurpriseExperience } from './components/SurpriseExperience.tsx';

type RouteMatch =
  | { page: 'home' }
  | { page: 'admin' }
  | { page: 'surprise'; uniqueCode: string };

function matchRoute(pathname: string): RouteMatch {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin' || clean === '/create') {
    return { page: 'admin' };
  }
  const surpriseMatch = clean.match(/^\/s\/([^/]+)$/);
  if (surpriseMatch) {
    return { page: 'surprise', uniqueCode: decodeURIComponent(surpriseMatch[1]) };
  }
  return { page: 'home' };
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const route = matchRoute(pathname);

  return (
    <MotionConfig reducedMotion="user">
      {route.page === 'admin' ? (
        <AdminPage onNavigate={navigate} />
      ) : route.page === 'surprise' ? (
        <SurpriseExperience uniqueCode={route.uniqueCode} onNavigate={navigate} />
      ) : (
        <LandingPage onNavigate={navigate} />
      )}
    </MotionConfig>
  );
}
