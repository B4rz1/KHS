import { Platform } from 'react-native';

/** The website is served by the API, so it calls its own origin. Phones need EXPO_PUBLIC_API_URL. */
const BASE = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '') || (Platform.OS === 'web' ? '' : 'http://localhost:3000');

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  accountType: 'patient' | 'clinician';
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown,
  ) {
    super(message);
  }
}

interface SessionHooks {
  getTokens(): Tokens | null;
  getActingFor(): string | null;
  onTokens(t: Tokens): void;
  onSignedOut(): void;
}

let hooks: SessionHooks | null = null;
export function connectSession(h: SessionHooks) {
  hooks = h;
}

let refreshing: Promise<boolean> | null = null;

async function refresh(): Promise<boolean> {
  const t = hooks?.getTokens();
  if (!t) return false;
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${BASE}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ refreshToken: t.refreshToken }),
      });
      if (!res.ok) return false;
      hooks?.onTokens((await res.json()) as Tokens);
      return true;
    } catch {
      return false;
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();
  return refreshing;
}

export async function api<T>(path: string, init: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const doFetch = () => {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (init.body !== undefined) headers['content-type'] = 'application/json';
    const t = hooks?.getTokens();
    if (init.auth !== false && t) headers.authorization = `Bearer ${t.accessToken}`;
    const acting = hooks?.getActingFor();
    if (acting && t?.accountType === 'patient') headers['x-khs-acting-for'] = acting;
    return fetch(`${BASE}/api${path}`, { method: init.method ?? 'GET', headers, body: init.body !== undefined ? JSON.stringify(init.body) : undefined });
  };
  let res = await doFetch();
  if (res.status === 401 && init.auth !== false) {
    if (await refresh()) res = await doFetch();
    else {
      hooks?.onSignedOut();
    }
  }
  const text = await res.text();
  const body = text ? safeJson(text) : undefined;
  if (!res.ok) {
    const msg = (body as { message?: string | string[] } | undefined)?.message;
    throw new ApiError(res.status, Array.isArray(msg) ? msg.join(' ') : msg ?? res.statusText, body);
  }
  return body as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
