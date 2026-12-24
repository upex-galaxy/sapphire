import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiRequestError, hasToken, type SessionUser, setToken } from './api.ts';
import { detectLang, errorMessage, type Lang, type MessageKey, translate } from './i18n.ts';

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  err: (e: unknown) => string;
  user: SessionUser | null;
  signIn: (email: string, password: string) => Promise<SessionUser>;
  signOut: () => void;
  route: string;
  go: (path: string) => void;
}

const AppCtx = createContext<Ctx | null>(null);

export const useApp = () => {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('AppCtx missing');
  return ctx;
};

const readRoute = () => window.location.hash.replace(/^#/, '') || '/';

export function Providers({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => detectLang(localStorage.getItem('sapphire.lang'), navigator.language));
  const [user, setUser] = useState<SessionUser | null>(() => {
    const raw = sessionStorage.getItem('sapphire.user');
    return raw && hasToken() ? (JSON.parse(raw) as SessionUser) : null;
  });
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === 'es' ? 'UPEX Sapphire — Clínica y seguro' : 'UPEX Sapphire — Clinic and insurance';
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem('sapphire.lang', l);
    setLangState(l);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      lang,
      setLang,
      t: (key, vars) => translate(lang, key, vars),
      err: (e) => (e instanceof ApiRequestError ? errorMessage(lang, e.code) : errorMessage(lang, 'INTERNAL')),
      user,
      signIn: async (email, password) => {
        const res = await api<{ token: string; user: SessionUser }>('/auth/login', { json: { email, password } });
        setToken(res.token);
        sessionStorage.setItem('sapphire.user', JSON.stringify(res.user));
        setUser(res.user);
        return res.user;
      },
      signOut: () => {
        setToken(null);
        sessionStorage.removeItem('sapphire.user');
        setUser(null);
        window.location.hash = '#/';
      },
      route,
      go: (path) => {
        window.location.hash = `#${path}`;
      },
    }),
    [lang, setLang, user, route],
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
