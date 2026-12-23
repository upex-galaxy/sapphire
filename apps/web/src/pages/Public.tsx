import { type FormEvent, useEffect, useState } from 'react';
import { api, type DemoAccounts } from '../api.ts';
import { Logo } from '../components/Logo.tsx';
import { useApp } from '../state.tsx';
import { TID } from '../testids.ts';

function useDemoAccounts() {
  const [demo, setDemo] = useState<DemoAccounts | null>(null);
  useEffect(() => {
    api<DemoAccounts>('/meta/demo-accounts').then(setDemo).catch(() => setDemo(null));
  }, []);
  return demo;
}

export function Landing() {
  const { t, lang, signIn, go } = useApp();
  const demo = useDemoAccounts();
  const money = (n: number) => new Intl.NumberFormat(lang === 'es' ? 'es-ES' : 'en-US', { style: 'currency', currency: 'USD' }).format(n);
  const enter = async (email: string) => {
    if (!demo) return;
    await signIn(email, demo.password);
    go('/home');
  };
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>{t('landing.title')}</h1>
          <p>{t('landing.lead')}</p>
          <div className="row">
            <a className="btn" href="#/login">
              {t('landing.cta')}
            </a>
            <span className="muted">{t('landing.demoNote')}</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="preview">
            <h3>{t('landing.previewVisit')}</h3>
            <strong>{lang === 'es' ? 'Dra. Elena Marín · Medicina general' : 'Dr. Elena Marín · General medicine'}</strong>
            <span className="num muted">{lang === 'es' ? 'lun, 4 ene · 9:30' : 'Mon, Jan 4 · 9:30 AM'}</span>
          </div>
          <div className="preview">
            <h3>{t('landing.previewClaim')}</h3>
            <div className="split-bar">
              <i className="p" style={{ inlineSize: '40%' }} />
              <i className="i" style={{ inlineSize: '60%' }} />
            </div>
            <div className="legend">
              <span>
                {t('landing.previewPatient')} <b>{money(80)}</b>
              </span>
              <span>
                {t('landing.previewPayer')} <b>{money(120)}</b>
              </span>
            </div>
          </div>
          <div className="row" style={{ position: 'relative', zIndex: 1 }}>
            <span style={{ inlineSize: '2.2rem' }}>
              <Logo />
            </span>
            <span>{t('app.tagline')}</span>
          </div>
        </div>
      </section>
      <section aria-labelledby="roles-title" className="card" style={{ background: 'transparent', border: 0, boxShadow: 'none', padding: 0 }}>
        <h2 id="roles-title">{t('landing.rolesTitle')}</h2>
        <div className="roles">
          {(['patient', 'receptionist', 'claims_analyst'] as const).map((role) => {
            const account = demo?.accounts.find((a) => a.role === role);
            return (
              <article key={role} className="card role-card">
                <h3>
                  <span className={`role-dot ${role}`} />
                  {t(`role.${role}`)}
                </h3>
                <p className="muted">{t(`landing.role.${role}`)}</p>
                <button type="button" className="btn ghost" data-testid={TID.demoAccount(role)} disabled={!account} onClick={() => account && enter(account.email)}>
                  {t('landing.useAccount')} {t(`role.${role}`)}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}

export function Login() {
  const { t, signIn, go, err } = useApp();
  const demo = useDemoAccounts();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
      go('/home');
    } catch (ex) {
      setError(err(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login card">
      <h2>{t('login.title')}</h2>
      <form className="stack" onSubmit={submit} noValidate>
        <label>
          {t('login.email')}
          <input data-testid={TID.loginEmail} type="email" name="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          {t('login.password')}
          <input data-testid={TID.loginPassword} type="password" name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && (
          <p role="alert" className="msg error" data-testid={TID.loginError}>
            {error}
          </p>
        )}
        <button type="submit" className="btn" data-testid={TID.loginSubmit} disabled={busy}>
          {t('login.submit')}
        </button>
      </form>
      {demo && (
        <div className="stack" style={{ display: 'grid', gap: '0.5rem' }}>
          <h3>{t('login.demo')}</h3>
          <p className="muted">
            {t('login.demoHint')} <code>{demo.password}</code>
          </p>
          <div className="row">
            {demo.accounts.map((a) => (
              <button
                key={a.email}
                type="button"
                className="btn ghost small"
                onClick={() => {
                  setEmail(a.email);
                  setPassword(demo.password);
                }}
              >
                {t(`role.${a.role}`)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
