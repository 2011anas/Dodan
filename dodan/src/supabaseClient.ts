import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://dnwglysbteltnvrlillx.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_IE6n8MeiNnAeXZAHMFdmpg_ka0_Hyy0';

const SESSION_STORAGE_KEY = 'dodan-supabase-session';
let refreshInFlight: Promise<AuthSession | null> | null = null;

const passkeyClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
    experimental: { passkey: true },
  },
});

export type AuthUser = {
  id: string;
  email?: string;
  user_metadata?: {
    display_name?: string;
  };
};

export type AuthSession = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: AuthUser;
};

type AuthResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  expires_at?: number;
  user?: AuthUser;
  msg?: string;
  message?: string;
  error_description?: string;
  error?: string;
};

async function authRequest(
  path: string,
  body?: Record<string, unknown>,
  accessToken?: string
): Promise<AuthResponse> {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLISHABLE_KEY,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const result = (await response.json().catch(() => ({}))) as AuthResponse;
  if (!response.ok) {
    throw new Error(
      result.msg ||
      result.message ||
      result.error_description ||
      result.error ||
      'Authentication failed. Please try again.'
    );
  }
  return result;
}

function saveSession(session: AuthSession | null) {
  if (session) {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
  window.dispatchEvent(new CustomEvent('dodan-auth-change', { detail: session }));
}

export async function refreshStoredSession(): Promise<AuthSession | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const session = getCurrentSession();
    if (!session?.refresh_token) return null;

    // Another tab may already have rotated the refresh token.
    const latest = getCurrentSession();
    if (!latest) return null;
    if (latest.refresh_token !== session.refresh_token) return latest;
    if (latest.expires_at > Math.floor(Date.now() / 1000) + 300) return latest;

    try {
      const result = await authRequest('token?grant_type=refresh_token', {
        refresh_token: latest.refresh_token,
      });
      const refreshed = toSession(result);
      if (!refreshed) throw new Error('Supabase did not return a refreshed session.');
      saveSession(refreshed);
      return refreshed;
    } catch (error) {
      const current = getCurrentSession();
      if (current && current.refresh_token !== latest.refresh_token) return current;

      // Keep a still-valid session during temporary network failures and retry later.
      if (latest.expires_at <= Math.floor(Date.now() / 1000)) {
        saveSession(null);
        return null;
      }
      console.warn('Dodan could not refresh the session yet:', error);
      return latest;
    }
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export function startSessionAutoRefresh(): () => void {
  const check = () => {
    if (document.visibilityState === 'hidden') return;
    const session = getCurrentSession();
    if (session && session.expires_at <= Math.floor(Date.now() / 1000) + 300) {
      void refreshStoredSession();
    }
  };

  const interval = window.setInterval(check, 30_000);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('online', check);
  check();

  return () => {
    window.clearInterval(interval);
    document.removeEventListener('visibilitychange', check);
    window.removeEventListener('online', check);
  };
}

export function getCurrentSession(): AuthSession | null {
  try {
    const saved = localStorage.getItem(SESSION_STORAGE_KEY);
    return saved ? JSON.parse(saved) as AuthSession : null;
  } catch {
    return null;
  }
}

function toSession(result: AuthResponse): AuthSession | null {
  if (!result.access_token || !result.refresh_token || !result.user) return null;
  return {
    access_token: result.access_token,
    refresh_token: result.refresh_token,
    expires_at:
      result.expires_at ??
      Math.floor(Date.now() / 1000) + (result.expires_in ?? 3600),
    user: result.user,
  };
}


const OAUTH_VERIFIER_KEY = 'dodan-oauth-code-verifier';

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function signInWithOAuth(provider: 'google' | 'apple'): Promise<void> {
  const random = new Uint8Array(32);
  crypto.getRandomValues(random);
  const verifier = base64Url(random);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64Url(new Uint8Array(digest));
  localStorage.setItem(OAUTH_VERIFIER_KEY, verifier);

  const redirectTo = window.location.origin + window.location.pathname;
  const params = new URLSearchParams({
    provider,
    redirect_to: redirectTo,
    code_challenge: challenge,
    code_challenge_method: 's256',
    apikey: SUPABASE_PUBLISHABLE_KEY,
  });
  window.location.assign(`${SUPABASE_URL}/auth/v1/authorize?${params.toString()}`);
}

export async function sendEmailMagicLink(
  email: string,
  displayName: string
): Promise<void> {
  const random = new Uint8Array(32);
  crypto.getRandomValues(random);
  const verifier = base64Url(random);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64Url(new Uint8Array(digest));
  localStorage.setItem(OAUTH_VERIFIER_KEY, verifier);

  const redirectTo = window.location.origin + window.location.pathname;
  const params = new URLSearchParams({
    redirect_to: redirectTo,
    code_challenge: challenge,
    code_challenge_method: 's256',
  });

  try {
    await authRequest(`otp?${params.toString()}`, {
      email,
      create_user: true,
      data: displayName.trim() ? { display_name: displayName.trim() } : {},
    });
  } catch (error) {
    localStorage.removeItem(OAUTH_VERIFIER_KEY);
    throw error;
  }
}

export async function signUp(
  email: string,
  password: string,
  displayName: string
): Promise<{ session: AuthSession | null }> {
  const result = await authRequest('signup', {
    email,
    password,
    data: { display_name: displayName },
  });
  const session = toSession(result);
  if (session) saveSession(session);
  return { session };
}

export async function signIn(
  email: string,
  password: string
): Promise<AuthSession> {
  const result = await authRequest('token?grant_type=password', {
    email,
    password,
  });
  const session = toSession(result);
  if (!session) throw new Error('Supabase did not return a valid session.');
  saveSession(session);
  return session;
}

export async function signOut(session: AuthSession | null): Promise<void> {
  try {
    if (session?.access_token) {
      await authRequest('logout', {}, session.access_token);
    }
  } finally {
    await passkeyClient.auth.signOut({ scope: 'local' }).catch(() => undefined);
    saveSession(null);
  }
}

export async function registerPasskey(session: AuthSession): Promise<void> {
  const { error: sessionError } = await passkeyClient.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  if (sessionError) throw sessionError;

  const { error } = await passkeyClient.auth.registerPasskey();
  if (error) throw error;
}

export async function signInWithPasskey(): Promise<AuthSession> {
  const { data, error } = await passkeyClient.auth.signInWithPasskey();
  if (error) throw error;
  if (!data.session || !data.user) {
    throw new Error('Passkey sign-in did not return a valid session.');
  }

  const session: AuthSession = {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_at: data.session.expires_at ?? Math.floor(Date.now() / 1000) + data.session.expires_in,
    user: data.user as AuthUser,
  };
  saveSession(session);
  return session;
}

export async function restoreSession(): Promise<AuthSession | null> {
  const callbackUrl = new URL(window.location.href);
  const fragment = new URLSearchParams(callbackUrl.hash.replace(/^#/, ''));
  const authCode = callbackUrl.searchParams.get('code');
  const fragmentAccessToken = fragment.get('access_token');
  const fragmentRefreshToken = fragment.get('refresh_token');
  const oauthError =
    callbackUrl.searchParams.get('error_description') ||
    callbackUrl.searchParams.get('error') ||
    fragment.get('error_description') ||
    fragment.get('error');

  // Supabase's implicit-flow magic links return tokens in the URL fragment.
  // The fragment is browser-only, so read it here and remove it from the address bar.
  if (fragmentAccessToken && fragmentRefreshToken) {
    window.history.replaceState({}, document.title, callbackUrl.pathname + callbackUrl.search);
    localStorage.removeItem(OAUTH_VERIFIER_KEY);

    const expiresIn = Number(fragment.get('expires_in') || 3600);
    const expiresAt = Number(fragment.get('expires_at') || 0) ||
      Math.floor(Date.now() / 1000) + expiresIn;

    try {
      const userResult = await authRequest('user', undefined, fragmentAccessToken);
      const user = userResult as unknown as AuthUser;
      if (!user.id) throw new Error('Supabase did not return a valid user.');

      const session: AuthSession = {
        access_token: fragmentAccessToken,
        refresh_token: fragmentRefreshToken,
        expires_at: expiresAt,
        user,
      };
      saveSession(session);
      return session;
    } catch (reason) {
      saveSession(null);
      throw reason;
    }
  }

  if (authCode) {
    const verifier = localStorage.getItem(OAUTH_VERIFIER_KEY);
    callbackUrl.searchParams.delete('code');
    window.history.replaceState({}, document.title, callbackUrl.pathname + callbackUrl.search + callbackUrl.hash);
    if (!verifier) throw new Error('The sign-in session expired. Please try again.');
    try {
      const result = await authRequest('token?grant_type=pkce', {
        auth_code: authCode,
        code_verifier: verifier,
      });
      localStorage.removeItem(OAUTH_VERIFIER_KEY);
      const oauthSession = toSession(result);
      if (!oauthSession) throw new Error('Supabase did not return a valid session.');
      saveSession(oauthSession);
      return oauthSession;
    } catch (reason) {
      localStorage.removeItem(OAUTH_VERIFIER_KEY);
      throw reason;
    }
  }

  if (oauthError) {
    window.history.replaceState({}, document.title, callbackUrl.pathname + callbackUrl.search);
    throw new Error(oauthError);
  }

  const saved = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!saved) return null;

  let session: AuthSession;
  try {
    session = JSON.parse(saved) as AuthSession;
  } catch {
    saveSession(null);
    return null;
  }

  if (
    session.access_token &&
    session.refresh_token &&
    session.expires_at > Math.floor(Date.now() / 1000) + 60
  ) {
    return session;
  }

  if (!session.refresh_token) {
    saveSession(null);
    return null;
  }

  try {
    const result = await authRequest('token?grant_type=refresh_token', {
      refresh_token: session.refresh_token,
    });
    const refreshed = toSession(result);
    saveSession(refreshed);
    return refreshed;
  } catch {
    saveSession(null);
    return null;
  }
}
