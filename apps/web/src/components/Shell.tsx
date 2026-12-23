import { useEffect, useState } from 'react';
import { api, type DemoAccounts } from '../api.ts';
import { useApp } from '../state.tsx';
import { TID } from '../testids.ts';
import { Logo } from './Logo.tsx';

const SCHEME_KEY = 'color-scheme';
const schemeMeta = () => document.querySelector('meta[name="color-scheme"]') as HTMLMetaElement;
const systemScheme = () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

function renderedScheme(): 'light' | 'dark' {
  const content = schemeMeta().content;
  return content === 'light' || content === 'dark' ? content : systemScheme();
}

function toggleScheme() {
  const target = renderedScheme() === 'dark' ? 'light' : 'dark';
  try {
    if (target === systemScheme()) localStorage.removeItem(SCHEME_KEY);
    else localStorage.setItem(SCHEME_KEY, target);
  } catch {
    // storage blocked: the scheme still applies for this page view
  }
  schemeMeta().content = target === systemScheme() ? 'light dark' : target;
}

function ThemeToggle() {
  const { t } = useApp();
  const [, force] = useState(0);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== SCHEME_KEY) return;
      schemeMeta().content = e.newValue ?? 'light dark';
      force((n) => n + 1);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  const label = renderedScheme() === 'dark' ? t('theme.toLight') : t('theme.toDark');
  return (
    <button
      type="button"
      className="icon-btn"
      data-testid={TID.themeToggle}
      aria-label={label}
      title={label}
      onClick={() => {
        toggleScheme();
        force((n) => n + 1);
      }}
    >
      <svg className="when-light" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg className="when-dark" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    </button>
  );
}

function RoleSwitch() {
  const { t, user, signIn, go } = useApp();
  const [demo, setDemo] = useState<DemoAccounts | null>(null);
  useEffect(() => {
    api<DemoAccounts>('/meta/demo-accounts').then(setDemo).catch(() => setDemo(null));
  }, []);
  if (!user || !demo) return null;
  return (
    <select
      data-testid={TID.roleSwitch}
      aria-label={t('nav.switchRole')}
      value={demo.accounts.find((a) => a.role === user.role)?.email ?? ''}
      onChange={async (e) => {
        await signIn(e.target.value, demo.password);
        go('/home');
      }}
    >
      {demo.accounts.map((a) => (
        <option key={a.email} value={a.email}>
          {t(`role.${a.role}`)}
        </option>
      ))}
    </select>
  );
}

export function Header() {
  const { t, lang, setLang, user, signOut, route } = useApp();
  const links: Array<[string, string, string]> = [];
  if (user?.role === 'patient') {
    links.push(['/home', t('nav.home'), TID.navHome], ['/book', t('nav.book'), TID.navBook], ['/appointments', t('nav.appointments'), TID.navAppointments], ['/insurance', t('nav.insurance'), TID.navInsurance]);
  } else if (user?.role === 'receptionist') {
    links.push(['/home', t('nav.home'), TID.navHome], ['/appointments', t('nav.clinic'), TID.navAppointments], ['/book', t('nav.book'), TID.navBook], ['/insurance', t('nav.insurance'), TID.navInsurance]);
  } else if (user?.role === 'claims_analyst') {
    links.push(['/home', t('nav.home'), TID.navHome], ['/claims', t('nav.claims'), TID.navClaims], ['/insurance', t('nav.insurance'), TID.navInsurance]);
  }
  return (
    <header className="header">
      <div className="header-inner">
        <a className="brand" href="#/" aria-label="UPEX Sapphire">
          <Logo />
          UPEX Sapphire
        </a>
        {user && (
          <nav className="nav" aria-label="Main">
            {links.map(([path, label, tid]) => (
              <a key={path} href={`#${path}`} data-testid={tid} aria-current={route === path || route.startsWith(`${path}/`) ? 'page' : undefined}>
                {label}
              </a>
            ))}
          </nav>
        )}
        <div className="tools">
          <div className="seg" role="group" aria-label={t('lang.label')}>
            <button type="button" data-testid={TID.langEs} aria-pressed={lang === 'es'} onClick={() => setLang('es')}>
              ES
            </button>
            <button type="button" data-testid={TID.langEn} aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
              EN
            </button>
          </div>
          <ThemeToggle />
          {user ? (
            <>
              <RoleSwitch />
              <button type="button" className="btn ghost small" data-testid={TID.signOut} onClick={signOut}>
                {t('nav.signOut')}
              </button>
            </>
          ) : (
            <a className="btn small" href="#/login">
              {t('nav.signIn')}
            </a>
          )}
        </div>
      </div>
    </header>
  );
}

export function StatusBadge({ status, id, kind }: { status: string; id?: number; kind: 'appointment' | 'claim' }) {
  const { t } = useApp();
  const tid = id ? (kind === 'claim' ? TID.claimStatus(id) : TID.appointmentStatus(id)) : undefined;
  return (
    <span className={`badge ${status}`} data-testid={tid}>
      {t(`status.${status}` as never)}
    </span>
  );
}
