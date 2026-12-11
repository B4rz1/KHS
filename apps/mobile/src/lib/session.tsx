import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { AppState, Platform, View } from 'react-native';
import { api, connectSession, type Tokens } from './api';
import { KEYS, prefs, secure } from './storage';

type Status = 'loading' | 'signedOut' | 'patient' | 'clinician';

interface SessionValue {
  status: Status;
  /** Child patient id when a parent manages a child's account. */
  actingFor: string | null;
  setActingFor(id: string | null): void;
  signIn(t: Tokens): Promise<void>;
  signOut(): Promise<void>;
  /** True after staff were signed out for being idle; cleared on the next sign-in. */
  idleSignedOut: boolean;
}

/** Staff are signed out after this long without using the app (national access policy). */
export const STAFF_IDLE_MINUTES = 15;

const Ctx = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const tokens = useRef<Tokens | null>(null);
  const acting = useRef<string | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [actingFor, setActingState] = useState<string | null>(null);
  const [idleSignedOut, setIdleSignedOut] = useState(false);
  const lastActive = useRef(Date.now());
  const bump = useCallback(() => { lastActive.current = Date.now(); }, []);

  const persist = useCallback(async (t: Tokens | null) => {
    tokens.current = t;
    if (t) await secure.set(KEYS.session, JSON.stringify(t));
    else await secure.remove(KEYS.session);
  }, []);

  const clear = useCallback(async () => {
    await persist(null);
    acting.current = null;
    setActingState(null);
    await prefs.remove(KEYS.actingFor);
    qc.clear();
    setStatus('signedOut');
  }, [persist, qc]);

  useEffect(() => {
    connectSession({
      getTokens: () => tokens.current,
      getActingFor: () => acting.current,
      onTokens: (t) => void persist(t),
      onSignedOut: () => void clear(),
    });
    (async () => {
      const raw = await secure.get(KEYS.session);
      const t = raw ? (JSON.parse(raw) as Tokens) : null;
      tokens.current = t;
      acting.current = await prefs.get(KEYS.actingFor);
      setActingState(acting.current);
      setStatus(t ? t.accountType : 'signedOut');
    })();
  }, [persist, clear]);

  const value = useMemo<SessionValue>(
    () => ({
      status,
      actingFor,
      idleSignedOut,
      setActingFor(id) {
        acting.current = id;
        setActingState(id);
        void (id ? prefs.set(KEYS.actingFor, id) : prefs.remove(KEYS.actingFor));
        // Everything shown now belongs to someone else: refetch.
        void qc.invalidateQueries();
      },
      async signIn(t) {
        setIdleSignedOut(false);
        lastActive.current = Date.now();
        qc.clear();
        await persist(t);
        acting.current = null;
        setActingState(null);
        await prefs.remove(KEYS.actingFor);
        setStatus(t.accountType);
      },
      async signOut() {
        const t = tokens.current;
        if (t) await api('/auth/logout', { method: 'POST', body: { refreshToken: t.refreshToken }, auth: false }).catch(() => undefined);
        await clear();
      },
    }),
    [status, actingFor, persist, clear, qc, idleSignedOut],
  );

  // Staff idle sign-out: a shared ward computer must not stay signed in.
  useEffect(() => {
    if (status !== 'clinician') return;
    lastActive.current = Date.now();
    const limit = STAFF_IDLE_MINUTES * 60_000;
    const check = () => {
      if (Date.now() - lastActive.current < limit) return;
      setIdleSignedOut(true);
      void value.signOut().then(() => router.replace('/clinician-sign-in'));
    };
    const timer = setInterval(check, 30_000);
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
    if (Platform.OS === 'web' && typeof window !== 'undefined') events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    return () => {
      clearInterval(timer);
      app.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') events.forEach((e) => window.removeEventListener(e, bump));
    };
  }, [status, value, bump]);

  return (
    <Ctx.Provider value={value}>
      {/* Touches anywhere count as activity on phones and tablets. */}
      <View style={{ flex: 1 }} onTouchStart={Platform.OS === 'web' ? undefined : bump}>{children}</View>
    </Ctx.Provider>
  );
}

export function useSession(): SessionValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession outside SessionProvider');
  return v;
}
