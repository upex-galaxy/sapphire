import { useCallback, useEffect, useState } from 'react';
import { api, type Appointment, type Claim, type Doctor, type Policy, type Slot } from '../api.ts';
import { StatusBadge } from '../components/Shell.tsx';
import { dateOnly, dateTime, money, timeOnly, weekday } from '../format.ts';
import { useApp } from '../state.tsx';
import { TID } from '../testids.ts';

const REFERENCE_DAY = '2027-01-04';

function nextWeekdays(from: string, count: number): string[] {
  const out: string[] = [];
  const d = new Date(`${from}T00:00:00Z`);
  while (out.length < count) {
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

export function Home() {
  const { t, lang, user } = useApp();
  const [next, setNext] = useState<Appointment | null>(null);
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      if (user?.role === 'patient') {
        const [appts, pol] = await Promise.all([api<{ items: Appointment[] }>('/appointments'), api<Policy>('/insurance/policy').catch(() => null)]);
        setNext(appts.items.find((a) => (a.status === 'BOOKED' || a.status === 'CHECKED_IN') && a.startsAt >= `${REFERENCE_DAY}T00:00:00`) ?? null);
        setPolicy(pol);
      }
      const c = await api<{ items: Claim[] }>('/claims').catch(() => ({ items: [] }));
      setClaims(c.items.slice(0, 5));
      setLoaded(true);
    })();
  }, [user?.role]);

  if (!user) return null;
  const pct = policy ? Math.min(100, Math.round((policy.deductibleMetCents / Math.max(1, policy.deductibleCents)) * 100)) : 0;
  return (
    <>
      <div className="row spread">
        <h1 style={{ fontSize: '2rem' }}>{t('home.hello', { name: user.name })}</h1>
        <span className="badge COMPLETED">{t(`role.${user.role}`)}</span>
      </div>
      {user.role === 'patient' ? (
        <div className="grid">
          <section className="card" aria-labelledby="next-title">
            <h2 id="next-title">{t('home.next')}</h2>
            {next ? (
              <>
                <p className="big num">{dateTime(next.startsAt, lang)}</p>
                <p>
                  {next.doctorName} <span className="muted">· {next.specialty}</span>
                </p>
                <StatusBadge status={next.status} kind="appointment" id={next.id} />
              </>
            ) : (
              <p className="muted">{loaded ? t('home.noNext') : t('common.loading')}</p>
            )}
          </section>
          <section className="card" aria-labelledby="cov-title">
            <h2 id="cov-title">{t('home.coverage')}</h2>
            {policy ? (
              <>
                <dl className="facts">
                  <dt>{t('ins.plan')}</dt>
                  <dd>{policy.planName}</dd>
                  <dt>{t('ins.member')}</dt>
                  <dd className="num">{policy.memberId}</dd>
                  <dt>{t('ins.validity')}</dt>
                  <dd className="num">
                    {dateOnly(policy.startDate, lang)} – {dateOnly(policy.endDate, lang)}
                  </dd>
                </dl>
                <div>
                  <div className="row spread">
                    <span className="muted">{t('ins.deductible')}</span>
                    <span className="num">
                      {money(policy.deductibleMetCents, lang)} / {money(policy.deductibleCents, lang)}
                    </span>
                  </div>
                  <div className="meter" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={t('ins.deductible')}>
                    <i style={{ inlineSize: `${pct}%` }} />
                  </div>
                </div>
              </>
            ) : (
              <p className="muted">{loaded ? t('home.noPolicy') : t('common.loading')}</p>
            )}
          </section>
        </div>
      ) : (
        <p className="muted">{t('home.staffIntro')}</p>
      )}
      <ClaimsTable claims={claims} title={t('home.recentClaims')} />
    </>
  );
}

export function ClaimsTable({ claims, title, linkRows = true }: { claims: Claim[]; title: string; linkRows?: boolean }) {
  const { t, lang } = useApp();
  return (
    <div className="table-wrapper" role="region" tabIndex={0} aria-labelledby="claims-caption">
      <table>
        <caption id="claims-caption">{title}</caption>
        <thead>
          <tr>
            <th scope="col">{t('claims.id')}</th>
            <th scope="col">{t('appt.patient')}</th>
            <th scope="col">{t('claims.service')}</th>
            <th scope="col">{t('claims.allowed')}</th>
            <th scope="col">{t('claims.patientShare')}</th>
            <th scope="col">{t('claims.payerShare')}</th>
            <th scope="col">{t('appt.status')}</th>
          </tr>
        </thead>
        <tbody>
          {claims.length === 0 && (
            <tr>
              <td className="muted">{t('claims.empty')}</td>
            </tr>
          )}
          {claims.map((c) => (
            <tr key={c.id} data-testid={TID.claimRow(c.id)}>
              <th scope="row">{linkRows ? <a href={`#/claims/${c.id}`}>#{c.id}</a> : `#${c.id}`}</th>
              <td data-label={t('appt.patient')}>{c.patientName}</td>
              <td data-label={t('claims.service')} className="num">
                {dateOnly(c.serviceAt, lang)}
              </td>
              <td data-label={t('claims.allowed')} className="num">
                {money(c.allowedCents, lang)}
              </td>
              <td data-label={t('claims.patientShare')} className="num">
                {money(c.patientShareCents, lang)}
              </td>
              <td data-label={t('claims.payerShare')} className="num">
                {money(c.payerShareCents, lang)}
              </td>
              <td data-label={t('appt.status')}>
                <StatusBadge status={c.status} kind="claim" id={c.id} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Book() {
  const { t, lang, user, err } = useApp();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [doctorId, setDoctorId] = useState<number | null>(null);
  const [days] = useState(() => nextWeekdays(REFERENCE_DAY, 5));
  const [day, setDay] = useState(days[0] as string);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotId, setSlotId] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [patientId, setPatientId] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Appointment | null>(null);

  useEffect(() => {
    api<{ items: Doctor[] }>('/doctors').then((r) => {
      setDoctors(r.items);
      setDoctorId(r.items[0]?.id ?? null);
    });
  }, []);

  const loadSlots = useCallback(async () => {
    if (!doctorId) return;
    const r = await api<{ items: Slot[] }>(`/slots?doctorId=${doctorId}&date=${day}`);
    setSlots(r.items);
    setSlotId(null);
  }, [doctorId, day]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const confirm = async () => {
    if (!slotId) return;
    setError(null);
    setDone(null);
    try {
      const appt = await api<Appointment>('/appointments', { json: { slotId, reason: reason || undefined, ...(user?.role === 'receptionist' ? { patientId: Number(patientId) } : {}) } });
      setDone(appt);
      await loadSlots();
    } catch (ex) {
      setError(err(ex));
      await loadSlots();
    }
  };

  return (
    <>
      <h1 style={{ fontSize: '2rem' }}>{t('book.title')}</h1>
      <div className="grid">
        <section className="card" aria-labelledby="doc-title">
          <h2 id="doc-title">{t('book.doctor')}</h2>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {doctors.map((d) => (
              <button key={d.id} type="button" className="doctor-card" data-testid={TID.doctorOption(d.id)} aria-pressed={doctorId === d.id} onClick={() => setDoctorId(d.id)}>
                <strong>{d.name}</strong>
                <small>
                  {d.specialty} · <span className="num">{money(d.feeCents, lang)}</span>
                </small>
              </button>
            ))}
          </div>
        </section>
        <section className="card" aria-labelledby="slots-title">
          <h2 id="slots-title">{t('book.date')}</h2>
          <div className="row">
            {days.map((d) => (
              <button key={d} type="button" className="chip" aria-pressed={day === d} onClick={() => setDay(d)}>
                {weekday(d, lang)}
              </button>
            ))}
          </div>
          <h3>{t('book.slots')}</h3>
          {slots.length === 0 ? (
            <p className="muted">{t('book.noSlots')}</p>
          ) : (
            <div className="slot-grid">
              {slots.map((s) => (
                <button key={s.id} type="button" className="chip" data-testid={TID.slotOption(s.id)} aria-pressed={slotId === s.id} onClick={() => setSlotId(s.id)}>
                  {timeOnly(s.startsAt, lang)}
                </button>
              ))}
            </div>
          )}
          {user?.role === 'receptionist' && (
            <label>
              {t('book.patientId')}
              <input type="number" min={1} value={patientId} onChange={(e) => setPatientId(e.target.value)} />
            </label>
          )}
          <label>
            {t('book.reason')}
            <input value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
          </label>
          <button type="button" className="btn" data-testid={TID.bookConfirm} disabled={!slotId} onClick={confirm}>
            {t('book.confirm')}
          </button>
          {error && (
            <p role="alert" className="msg error" data-testid={TID.bookError}>
              {error}
            </p>
          )}
          {done && (
            <p role="status" className="msg success" data-testid={TID.bookSuccess}>
              {t('book.success')}: {dateTime(done.startsAt, lang)}
            </p>
          )}
        </section>
      </div>
    </>
  );
}

export function Appointments() {
  const { t, lang, user, err } = useApp();
  const staff = user?.role === 'receptionist';
  const [items, setItems] = useState<Appointment[]>([]);
  const [day, setDay] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await api<{ items: Appointment[] }>(`/appointments${day ? `?date=${day}` : ''}`);
    setItems(r.items);
  }, [day]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (path: string, json?: unknown) => {
    setError(null);
    try {
      await api(path, { method: 'POST', json });
    } catch (ex) {
      setError(err(ex));
    }
    await load();
  };

  return (
    <>
      <div className="row spread">
        <h1 style={{ fontSize: '2rem' }}>{staff ? t('appt.title.clinic') : t('appt.title.mine')}</h1>
        {staff && (
          <label>
            {t('book.date')}
            <select value={day} onChange={(e) => setDay(e.target.value)}>
              <option value="">{t('appt.allDays')}</option>
              {nextWeekdays('2026-12-28', 10).map((d) => (
                <option key={d} value={d}>
                  {weekday(d, lang)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {error && (
        <p role="alert" className="msg error">
          {error}
        </p>
      )}
      <div className="table-wrapper" role="region" tabIndex={0} aria-labelledby="appt-caption">
        <table>
          <caption id="appt-caption">{staff ? t('appt.title.clinic') : t('appt.title.mine')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('appt.when')}</th>
              {staff && <th scope="col">{t('appt.patient')}</th>}
              <th scope="col">{t('appt.doctor')}</th>
              <th scope="col">{t('appt.status')}</th>
              <th scope="col">{t('appt.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td className="muted">{t('appt.empty')}</td>
              </tr>
            )}
            {items.map((a) => (
              <tr key={a.id} data-testid={TID.appointmentRow(a.id)}>
                <th scope="row" className="num">
                  {dateTime(a.startsAt, lang)}
                </th>
                {staff && <td data-label={t('appt.patient')}>{a.patientName}</td>}
                <td data-label={t('appt.doctor')}>{a.doctorName}</td>
                <td data-label={t('appt.status')}>
                  <StatusBadge status={a.status} kind="appointment" id={a.id} />
                </td>
                <td>
                  <div className="actions">
                  {a.status === 'BOOKED' && (
                    <button type="button" className="btn small" data-testid={TID.checkIn(a.id)} onClick={() => act(`/appointments/${a.id}/check-in`)}>
                      {t('appt.checkIn')}
                    </button>
                  )}
                  {a.status === 'BOOKED' && (
                    <button type="button" className="btn ghost small" data-testid={TID.cancelAppointment(a.id)} onClick={() => act(`/appointments/${a.id}/cancel`)}>
                      {t('appt.cancel')}
                    </button>
                  )}
                  {staff && (a.status === 'BOOKED' || a.status === 'CHECKED_IN') && (
                    <button type="button" className="btn small" data-testid={TID.completeVisit(a.id)} onClick={() => act(`/appointments/${a.id}/complete`)}>
                      {t('appt.complete')}
                    </button>
                  )}
                  {a.status === 'COMPLETED' && !a.claimId && (
                    <button type="button" className="btn small" data-testid={TID.submitClaim(a.id)} onClick={() => act('/claims', { appointmentId: a.id })}>
                      {t('appt.submitClaim')}
                    </button>
                  )}
                  {a.claimId && <a href={`#/claims/${a.claimId}`}>{t('appt.claimSent', { id: a.claimId })}</a>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
