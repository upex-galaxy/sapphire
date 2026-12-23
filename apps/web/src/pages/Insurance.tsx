import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { api, type Claim, type Policy } from '../api.ts';
import { StatusBadge } from '../components/Shell.tsx';
import { dateOnly, money } from '../format.ts';
import type { MessageKey } from '../i18n.ts';
import { useApp } from '../state.tsx';
import { TID } from '../testids.ts';
import { ClaimsTable } from './Clinic.tsx';

interface Eligibility {
  result: 'ELIGIBLE' | 'NOT_ELIGIBLE';
  reason: 'ACTIVE' | 'NO_POLICY' | 'NOT_STARTED' | 'EXPIRED';
  serviceDate: string;
  policy: Policy | null;
}

export function Insurance() {
  const { t, lang, user, err } = useApp();
  const [member, setMember] = useState('');
  const [date, setDate] = useState('2027-01-04');
  const [result, setResult] = useState<Eligibility | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);

  useEffect(() => {
    if (user?.role !== 'patient') return;
    api<Policy>('/insurance/policy').then((p) => setMember(p.memberId)).catch(() => undefined);
    api<{ items: Claim[] }>('/claims').then((r) => setClaims(r.items));
  }, [user?.role]);

  const check = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    try {
      setResult(await api<Eligibility>('/insurance/eligibility', { json: { memberId: member, serviceDate: date } }));
    } catch (ex) {
      setError(err(ex));
    }
  };

  return (
    <>
      <h1 style={{ fontSize: '2rem' }}>{t('ins.title')}</h1>
      <section className="card" aria-labelledby="elig-title" style={{ maxInlineSize: '36rem' }}>
        <h2 id="elig-title">{t('ins.check')}</h2>
        <form className="stack" onSubmit={check}>
          <label>
            {t('ins.member')}
            <input data-testid={TID.eligibilityMember} value={member} onChange={(e) => setMember(e.target.value)} placeholder="SAP-0001" required />
          </label>
          <label>
            {t('ins.serviceDate')}
            <input data-testid={TID.eligibilityDate} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <button type="submit" className="btn" data-testid={TID.eligibilitySubmit}>
            {t('ins.checkSubmit')}
          </button>
        </form>
        {error && (
          <p role="alert" className="msg error">
            {error}
          </p>
        )}
        {result && (
          <div role="status" data-testid={TID.eligibilityResult} style={{ display: 'grid', gap: '0.5rem' }}>
            <span className={`badge ${result.result}`}>{result.result === 'ELIGIBLE' ? t('ins.eligible') : t('ins.notEligible')}</span>
            <p>{t(`reason.${result.reason}` as MessageKey)}</p>
            {result.policy && (
              <dl className="facts">
                <dt>{t('ins.plan')}</dt>
                <dd>{result.policy.planName}</dd>
                <dt>{t('ins.validity')}</dt>
                <dd className="num">
                  {dateOnly(result.policy.startDate, lang)} – {dateOnly(result.policy.endDate, lang)}
                </dd>
                <dt>{t('ins.deductible')}</dt>
                <dd className="num">
                  {money(result.policy.deductibleMetCents, lang)} / {money(result.policy.deductibleCents, lang)}
                </dd>
                <dt>{t('ins.coinsurance')}</dt>
                <dd className="num">{result.policy.coinsurancePct}%</dd>
              </dl>
            )}
          </div>
        )}
      </section>
      {user?.role === 'patient' && <ClaimsTable claims={claims} title={t('claims.title.mine')} />}
    </>
  );
}

export function Claims() {
  const { t, user } = useApp();
  const [status, setStatus] = useState('');
  const [claims, setClaims] = useState<Claim[]>([]);
  useEffect(() => {
    api<{ items: Claim[] }>(`/claims${status ? `?status=${status}` : ''}`).then((r) => setClaims(r.items));
  }, [status]);
  return (
    <>
      <div className="row spread">
        <h1 style={{ fontSize: '2rem' }}>{user?.role === 'patient' ? t('claims.title.mine') : t('claims.title.review')}</h1>
        <label>
          {t('claims.filter')}
          <select data-testid={TID.claimFilter} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{t('claims.all')}</option>
            {(['SUBMITTED', 'APPROVED', 'DENIED'] as const).map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ClaimsTable claims={claims} title={t('claims.title.review')} />
    </>
  );
}

export function ClaimDetail({ id }: { id: number }) {
  const { t, lang, user, err } = useApp();
  const [claim, setClaim] = useState<Claim | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setClaim(await api<Claim>(`/claims/${id}`));
    } catch (ex) {
      setError(err(ex));
    }
  }, [id, err]);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async () => {
    setError(null);
    try {
      await api(`/claims/${id}/decision`, { method: 'POST' });
    } catch (ex) {
      setError(err(ex));
    }
    await load();
  };

  return (
    <>
      <a href={user?.role === 'claims_analyst' ? '#/claims' : '#/insurance'}>{t('claims.back')}</a>
      {error && (
        <p role="alert" className="msg error">
          {error}
        </p>
      )}
      {claim && (
        <section className="card" aria-labelledby="claim-title">
          <div className="row spread">
            <h1 id="claim-title" style={{ fontSize: '1.8rem' }}>
              {t('claims.detail')} #{claim.id}
            </h1>
            <StatusBadge status={claim.status} kind="claim" id={claim.id} />
          </div>
          <dl className="facts">
            <dt>{t('appt.patient')}</dt>
            <dd>{claim.patientName}</dd>
            <dt>{t('appt.doctor')}</dt>
            <dd>{claim.doctorName}</dd>
            <dt>{t('claims.service')}</dt>
            <dd className="num">{dateOnly(claim.serviceAt, lang)}</dd>
            <dt>{t('claims.allowed')}</dt>
            <dd className="num">{money(claim.allowedCents, lang)}</dd>
            <dt>{t('claims.patientShare')}</dt>
            <dd className="num" data-testid={TID.claimPatientShare}>
              {money(claim.patientShareCents, lang)}
            </dd>
            <dt>{t('claims.payerShare')}</dt>
            <dd className="num" data-testid={TID.claimPayerShare}>
              {money(claim.payerShareCents, lang)}
            </dd>
            {claim.denialReason && (
              <>
                <dt>{t('claims.denial')}</dt>
                <dd>{t(`reason.${claim.denialReason}` as MessageKey)}</dd>
              </>
            )}
          </dl>
          {claim.status === 'SUBMITTED' && user?.role === 'claims_analyst' && (
            <button type="button" className="btn" data-testid={TID.decideClaim(claim.id)} onClick={decide}>
              {t('claims.decide')}
            </button>
          )}
          {claim.ledger && claim.ledger.length > 0 && (
            <>
              <h3>{t('claims.ledger')}</h3>
              <ul style={{ margin: 0, paddingInlineStart: '1.1rem' }}>
                {claim.ledger.map((l) => (
                  <li key={l.id}>
                    {t(`ledger.${l.kind}` as MessageKey)}: <span className="num">{money(l.amountCents, lang)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </>
  );
}
