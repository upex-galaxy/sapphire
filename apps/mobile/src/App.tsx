import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { type ComponentProps, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Appearance, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, useColorScheme, View } from 'react-native';
import { type Appointment, ApiRequestError, type Claim, createClient, type Doctor, type SessionUser, type Slot } from './api.ts';
import { normalizeServerUrl, parseConfigLink, SERVER_URL_KEY } from './config.ts';
import { dateTime, money, timeOnly, weekday } from './format.ts';
import { detectLang, errorMessage, type Lang, type MessageKey, translate } from './i18n.ts';
import { TID } from './testids.ts';
import { badgeColors, type Theme, useTheme } from './theme.ts';

type Tab = 'appointments' | 'book' | 'claims' | 'settings';

const DEMO_PASSWORD = 'Sapphire123!';
const REFERENCE_DAY = '2027-01-04';

function nextWeekdays(from: string, count: number): string[] {
  const out: string[] = [];
  const d = new Date(`${from}T00:00:00Z`);
  while (out.length < count) {
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

export function App() {
  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}

function Root() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const [lang, setLang] = useState<Lang>(() => detectLang(null, Intl.DateTimeFormat().resolvedOptions().locale));
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [tab, setTab] = useState<Tab>('appointments');
  const tokenRef = useRef<string | null>(null);
  const urlRef = useRef<string | null>(null);
  urlRef.current = serverUrl;

  const api = useMemo(() => createClient(() => urlRef.current, () => tokenRef.current), []);
  const t = useCallback((key: MessageKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);
  const err = useCallback((e: unknown) => (e instanceof ApiRequestError ? errorMessage(lang, e.code) : errorMessage(lang, 'INTERNAL')), [lang]);

  const saveServer = useCallback(async (value: string): Promise<boolean> => {
    const url = normalizeServerUrl(value);
    if (!url) return false;
    await AsyncStorage.setItem(SERVER_URL_KEY, url);
    tokenRef.current = null;
    setUser(null);
    setServerUrl(url);
    return true;
  }, []);

  useEffect(() => {
    (async () => {
      const initial = await Linking.getInitialURL();
      const fromLink = initial ? parseConfigLink(initial) : null;
      if (fromLink) await AsyncStorage.setItem(SERVER_URL_KEY, fromLink);
      setServerUrl(fromLink ?? (await AsyncStorage.getItem(SERVER_URL_KEY)));
      setReady(true);
    })();
    const sub = Linking.addEventListener('url', ({ url }) => {
      const server = parseConfigLink(url);
      if (server) void saveServer(server);
    });
    return () => sub.remove();
  }, [saveServer]);

  if (!ready) return <View style={[s.fill, { backgroundColor: theme.bg }]}><ActivityIndicator /></View>;

  const header = (
    <View style={[s.header, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <Text style={[s.brand, { color: theme.text }]} accessibilityRole="header">
        ◆ UPEX Sapphire
      </Text>
      <View style={s.row}>
        <Pressable testID={TID.langEs} accessibilityLabel="ES" onPress={() => setLang('es')} style={[s.pill, { backgroundColor: lang === 'es' ? theme.brand : theme.neutralBg }]}>
          <Text style={{ color: lang === 'es' ? theme.onBrand : theme.muted, fontWeight: '700' }}>ES</Text>
        </Pressable>
        <Pressable testID={TID.langEn} accessibilityLabel="EN" onPress={() => setLang('en')} style={[s.pill, { backgroundColor: lang === 'en' ? theme.brand : theme.neutralBg }]}>
          <Text style={{ color: lang === 'en' ? theme.onBrand : theme.muted, fontWeight: '700' }}>EN</Text>
        </Pressable>
        <Pressable testID={TID.themeToggle} accessibilityLabel={scheme === 'dark' ? t('theme.toLight') : t('theme.toDark')} onPress={() => Appearance.setColorScheme(scheme === 'dark' ? 'light' : 'dark')} style={[s.pill, { backgroundColor: theme.neutralBg }]}>
          <Text style={{ color: theme.text }}>{scheme === 'dark' ? '☾' : '☀'}</Text>
        </Pressable>
      </View>
    </View>
  );

  let body: ReactNode;
  if (!serverUrl || tab === 'settings') {
    body = <Settings theme={theme} t={t} current={serverUrl} onSave={saveServer} onClose={serverUrl ? () => setTab('appointments') : undefined} />;
  } else if (!user) {
    body = (
      <Login
        theme={theme}
        t={t}
        err={err}
        onLogin={async (email, password) => {
          const res = await api<{ token: string; user: SessionUser }>('/auth/login', { json: { email, password } });
          tokenRef.current = res.token;
          setUser(res.user);
          setTab('appointments');
        }}
        onSettings={() => setTab('settings')}
      />
    );
  } else {
    body = (
      <>
        {tab === 'appointments' && <Appointments theme={theme} t={t} err={err} lang={lang} api={api} />}
        {tab === 'book' && <Book theme={theme} t={t} err={err} lang={lang} api={api} onBooked={() => setTab('appointments')} />}
        {tab === 'claims' && <Claims theme={theme} t={t} err={err} lang={lang} api={api} />}
      </>
    );
  }

  return (
    <SafeAreaView style={[s.fill, { backgroundColor: theme.bg }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {header}
      <View style={s.fill}>{body}</View>
      {user && serverUrl && tab !== 'settings' && (
        <View style={[s.tabs, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          {(
            [
              ['appointments', 'nav.appointments', TID.navAppointments],
              ['book', 'nav.book', TID.navBook],
              ['claims', 'nav.claims', TID.navClaims],
              ['settings', 'mobile.server', 'nav-settings'],
            ] as const
          ).map(([id, label, tid]) => (
            <Pressable key={id} testID={tid} accessibilityRole="tab" accessibilityState={{ selected: tab === id }} onPress={() => setTab(id)} style={s.tab}>
              <Text style={{ color: tab === id ? theme.brand : theme.muted, fontWeight: '700' }}>{t(label as MessageKey)}</Text>
            </Pressable>
          ))}
          <Pressable
            testID={TID.signOut}
            accessibilityRole="button"
            onPress={() => {
              tokenRef.current = null;
              setUser(null);
            }}
            style={s.tab}
          >
            <Text style={{ color: theme.muted, fontWeight: '700' }}>{t('nav.signOut')}</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

interface ScreenProps {
  theme: Theme;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
}
interface DataProps extends ScreenProps {
  err: (e: unknown) => string;
  lang: Lang;
  api: ReturnType<typeof createClient>;
}

function Field({ theme, label, ...props }: { theme: Theme; label: string } & ComponentProps<typeof TextInput>) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ color: theme.muted, fontWeight: '600' }}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={theme.muted} autoCapitalize="none" autoCorrect={false} {...props} style={[s.input, { borderColor: theme.line, color: theme.text, backgroundColor: theme.surface }]} />
    </View>
  );
}

function Button({ theme, title, onPress, testID, disabled, ghost }: { theme: Theme; title: string; onPress: () => void; testID: string; disabled?: boolean; ghost?: boolean }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={title} disabled={disabled} onPress={onPress} style={[s.btn, { backgroundColor: ghost ? 'transparent' : theme.brand, borderColor: ghost ? theme.line : theme.brand, opacity: disabled ? 0.5 : 1 }]}>
      <Text style={{ color: ghost ? theme.brand : theme.onBrand, fontWeight: '700' }}>{title}</Text>
    </Pressable>
  );
}

function Badge({ theme, t, status, testID }: ScreenProps & { status: string; testID?: string }) {
  const c = badgeColors(theme, status);
  return (
    <View style={[s.badge, { backgroundColor: c.bg }]}>
      <Text testID={testID} style={{ color: c.fg, fontWeight: '700', fontSize: 12 }}>
        {t(`status.${status}` as MessageKey)}
      </Text>
    </View>
  );
}

function Settings({ theme, t, current, onSave, onClose }: ScreenProps & { current: string | null; onSave: (v: string) => Promise<boolean>; onClose?: () => void }) {
  const [value, setValue] = useState(current ?? '');
  const [error, setError] = useState<string | null>(null);
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Text style={[s.h1, { color: theme.text }]}>{t('mobile.server')}</Text>
      <Text style={{ color: theme.muted }}>{t('mobile.serverHint')}</Text>
      <Field theme={theme} label={t('mobile.serverUrl')} testID={TID.serverUrlInput} value={value} onChangeText={setValue} keyboardType="url" placeholder="http://10.0.2.2:8787" />
      {error && (
        <Text testID={TID.serverUrlError} style={[s.msg, { color: theme.bad, backgroundColor: theme.badBg }]}>
          {error}
        </Text>
      )}
      <Button
        theme={theme}
        title={t('mobile.saveServer')}
        testID={TID.serverUrlSave}
        onPress={async () => {
          const ok = await onSave(value);
          setError(ok ? null : t('mobile.serverInvalid'));
        }}
      />
      {onClose && <Button theme={theme} ghost title={t('claims.back')} testID="settings-close" onPress={onClose} />}
    </ScrollView>
  );
}

function Login({ theme, t, err, onLogin, onSettings }: ScreenProps & { err: (e: unknown) => string; onLogin: (email: string, password: string) => Promise<void>; onSettings: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await onLogin(email, password);
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Text style={[s.h1, { color: theme.text }]}>{t('login.title')}</Text>
      <Field theme={theme} label={t('login.email')} testID={TID.loginEmail} value={email} onChangeText={setEmail} keyboardType="email-address" textContentType="username" />
      <Field theme={theme} label={t('login.password')} testID={TID.loginPassword} value={password} onChangeText={setPassword} secureTextEntry textContentType="password" />
      {error && (
        <Text testID={TID.loginError} accessibilityRole="alert" style={[s.msg, { color: theme.bad, backgroundColor: theme.badBg }]}>
          {error}
        </Text>
      )}
      <Button theme={theme} title={t('login.submit')} testID={TID.loginSubmit} onPress={submit} disabled={busy} />
      <Button
        theme={theme}
        ghost
        title={`${t('role.patient')} demo`}
        testID={TID.demoAccount('patient')}
        onPress={() => {
          setEmail('patient@sapphire.test');
          setPassword(DEMO_PASSWORD);
        }}
      />
      <Button theme={theme} ghost title={t('mobile.server')} testID="open-settings" onPress={onSettings} />
    </ScrollView>
  );
}

function Appointments({ theme, t, err, lang, api }: DataProps) {
  const [items, setItems] = useState<Appointment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      setItems((await api<{ items: Appointment[] }>('/appointments')).items);
    } catch (e) {
      setError(err(e));
    } finally {
      setLoading(false);
    }
  }, [api, err]);
  useEffect(() => {
    void load();
  }, [load]);
  const act = async (path: string, json?: unknown) => {
    setError(null);
    try {
      await api(path, { method: 'POST', json });
    } catch (e) {
      setError(err(e));
    }
    await load();
  };
  return (
    <FlatList
      testID="appointments-list"
      contentContainerStyle={s.page}
      data={items}
      keyExtractor={(a) => String(a.id)}
      refreshing={loading}
      onRefresh={load}
      ListHeaderComponent={
        <View style={{ gap: 8 }}>
          <Text style={[s.h1, { color: theme.text }]}>{t('appt.title.mine')}</Text>
          {error && (
            <Text testID={TID.bookError} accessibilityRole="alert" style={[s.msg, { color: theme.bad, backgroundColor: theme.badBg }]}>
              {error}
            </Text>
          )}
        </View>
      }
      ListEmptyComponent={loading ? <ActivityIndicator /> : <Text style={{ color: theme.muted }}>{t('appt.empty')}</Text>}
      renderItem={({ item: a }) => (
        <View testID={TID.appointmentRow(a.id)} style={[s.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <Text style={[s.strong, { color: theme.text }]}>{dateTime(a.startsAt, lang)}</Text>
            <Badge theme={theme} t={t} status={a.status} testID={TID.appointmentStatus(a.id)} />
          </View>
          <Text style={{ color: theme.muted }}>
            {a.doctorName} · {a.specialty}
          </Text>
          <View style={s.row}>
            {a.status === 'BOOKED' && <Button theme={theme} title={t('appt.checkIn')} testID={TID.checkIn(a.id)} onPress={() => act(`/appointments/${a.id}/check-in`)} />}
            {a.status === 'BOOKED' && <Button theme={theme} ghost title={t('appt.cancel')} testID={TID.cancelAppointment(a.id)} onPress={() => act(`/appointments/${a.id}/cancel`)} />}
            {a.status === 'COMPLETED' && !a.claimId && <Button theme={theme} title={t('appt.submitClaim')} testID={TID.submitClaim(a.id)} onPress={() => act('/claims', { appointmentId: a.id })} />}
          </View>
        </View>
      )}
    />
  );
}

function Book({ theme, t, err, lang, api, onBooked }: DataProps & { onBooked: () => void }) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [doctorId, setDoctorId] = useState<number | null>(null);
  const days = useMemo(() => nextWeekdays(REFERENCE_DAY, 5), []);
  const [day, setDay] = useState(days[0] as string);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotId, setSlotId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ items: Doctor[] }>('/doctors').then((r) => {
      setDoctors(r.items);
      setDoctorId(r.items[0]?.id ?? null);
    }).catch((e) => setError(err(e)));
  }, [api, err]);

  const loadSlots = useCallback(async () => {
    if (!doctorId) return;
    try {
      setSlots((await api<{ items: Slot[] }>(`/slots?doctorId=${doctorId}&date=${day}`)).items);
      setSlotId(null);
    } catch (e) {
      setError(err(e));
    }
  }, [api, err, doctorId, day]);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  const confirm = async () => {
    if (!slotId) return;
    setError(null);
    try {
      await api('/appointments', { json: { slotId } });
      onBooked();
    } catch (e) {
      setError(err(e));
      await loadSlots();
    }
  };

  const chip = (selected: boolean) => [s.chip, { borderColor: selected ? theme.brand : theme.line, backgroundColor: selected ? theme.brand : theme.surface }];
  const chipText = (selected: boolean) => ({ color: selected ? theme.onBrand : theme.text, fontWeight: '700' as const });
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Text style={[s.h1, { color: theme.text }]}>{t('book.title')}</Text>
      <Text style={[s.strong, { color: theme.muted }]}>{t('book.doctor')}</Text>
      {doctors.map((d) => (
        <Pressable key={d.id} testID={TID.doctorOption(d.id)} accessibilityRole="button" accessibilityState={{ selected: doctorId === d.id }} onPress={() => setDoctorId(d.id)} style={[s.card, { backgroundColor: theme.surface, borderColor: doctorId === d.id ? theme.brand : theme.line }]}>
          <Text style={[s.strong, { color: theme.text }]}>{d.name}</Text>
          <Text style={{ color: theme.muted }}>
            {d.specialty} · {money(d.feeCents, lang)}
          </Text>
        </Pressable>
      ))}
      <Text style={[s.strong, { color: theme.muted }]}>{t('book.date')}</Text>
      <View style={s.wrap}>
        {days.map((d) => (
          <Pressable key={d} testID={`day-${d}`} accessibilityRole="button" onPress={() => setDay(d)} style={chip(day === d)}>
            <Text style={chipText(day === d)}>{weekday(d, lang)}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[s.strong, { color: theme.muted }]}>{t('book.slots')}</Text>
      {slots.length === 0 && <Text style={{ color: theme.muted }}>{t('book.noSlots')}</Text>}
      <View style={s.wrap}>
        {slots.map((sl) => (
          <Pressable key={sl.id} testID={TID.slotOption(sl.id)} accessibilityRole="button" accessibilityState={{ selected: slotId === sl.id }} onPress={() => setSlotId(sl.id)} style={chip(slotId === sl.id)}>
            <Text style={chipText(slotId === sl.id)}>{timeOnly(sl.startsAt, lang)}</Text>
          </Pressable>
        ))}
      </View>
      {error && (
        <Text testID={TID.bookError} accessibilityRole="alert" style={[s.msg, { color: theme.bad, backgroundColor: theme.badBg }]}>
          {error}
        </Text>
      )}
      <Button theme={theme} title={t('book.confirm')} testID={TID.bookConfirm} disabled={!slotId} onPress={confirm} />
    </ScrollView>
  );
}

function Claims({ theme, t, err, lang, api }: DataProps) {
  const [items, setItems] = useState<Claim[]>([]);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      setItems((await api<{ items: Claim[] }>('/claims')).items);
    } catch (e) {
      setError(err(e));
    }
  }, [api, err]);
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <FlatList
      testID="claims-list"
      contentContainerStyle={s.page}
      data={items}
      keyExtractor={(c) => String(c.id)}
      onRefresh={load}
      refreshing={false}
      ListHeaderComponent={
        <View style={{ gap: 8 }}>
          <Text style={[s.h1, { color: theme.text }]}>{t('claims.title.mine')}</Text>
          {error && <Text style={[s.msg, { color: theme.bad, backgroundColor: theme.badBg }]}>{error}</Text>}
        </View>
      }
      ListEmptyComponent={<Text style={{ color: theme.muted }}>{t('claims.empty')}</Text>}
      renderItem={({ item: c }) => (
        <View testID={TID.claimRow(c.id)} style={[s.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <Text style={[s.strong, { color: theme.text }]}>
              {t('claims.id')} #{c.id}
            </Text>
            <Badge theme={theme} t={t} status={c.status} testID={TID.claimStatus(c.id)} />
          </View>
          <Text style={{ color: theme.muted }}>
            {c.doctorName} · {dateTime(c.serviceAt, lang)}
          </Text>
          <Text style={{ color: theme.text }}>
            {t('claims.allowed')}: {money(c.allowedCents, lang)}
          </Text>
          <Text testID={TID.claimPatientShare} style={{ color: theme.text }}>
            {t('claims.patientShare')}: {money(c.patientShareCents, lang)}
          </Text>
          <Text testID={TID.claimPayerShare} style={{ color: theme.text }}>
            {t('claims.payerShare')}: {money(c.payerShareCents, lang)}
          </Text>
          {c.denialReason && <Text style={{ color: theme.bad }}>{t(`reason.${c.denialReason}` as MessageKey)}</Text>}
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  page: { padding: 16, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  brand: { flexShrink: 1, fontSize: 20, fontWeight: '800' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  h1: { fontSize: 26, fontWeight: '800' },
  strong: { fontSize: 16, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6, marginBottom: 10 },
  btn: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  msg: { padding: 10, borderRadius: 10, fontWeight: '600' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  chip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  tabs: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 14 },
});
