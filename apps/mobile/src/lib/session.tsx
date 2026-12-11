import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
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
}

const Ctx = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const tokens = useRef<Tokens | null>(null);
  const acting = useRef<string | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [actingFor, setActingState] = useState<string | null>(null);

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
      setActingFor(id) {
        acting.current = id;
        setActingState(id);
        void (id ? prefs.set(KEYS.actingFor, id) : prefs.remove(KEYS.actingFor));
        // Everything shown now belongs to someone else: refetch.
        void qc.invalidateQueries();
      },
      async signIn(t) {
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
    [status, actingFor, persist, clear, qc],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession outside SessionProvider');
  return v;
}
