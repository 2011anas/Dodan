import { useEffect, useState, type FormEvent } from 'react';
import {
  restoreSession,
  signIn,
  signInWithOAuth,
  signOut,
  signUp,
  type AuthSession,
} from './supabaseClient';

type Language = 'en' | 'fr' | 'ar';
type Mode = 'signin' | 'signup';

const labels = {
  en: {
    account: 'ACCOUNT',
    signIn: 'Sign in',
    signUp: 'Create account',
    name: 'Display name',
    email: 'Email',
    password: 'Password',
    submitIn: 'Sign in',
    submitUp: 'Create account',
    signingIn: 'Signing in...',
    creating: 'Creating...',
    signedIn: 'Signed in',
    signOut: 'Sign out',
    confirmEmail: 'Account created. Check your email to confirm your address, then sign in.',
    signupSuccess: 'Account created and signed in.',
    required: 'Please complete all fields.',
    passwordHint: 'At least 8 characters',
    continueGoogle: 'Continue with Google',
    continueApple: 'Continue with Apple',
    or: 'or',
  },
  fr: {
    account: 'COMPTE',
    signIn: 'Connexion',
    signUp: 'Créer un compte',
    name: 'Nom affiché',
    email: 'E-mail',
    password: 'Mot de passe',
    submitIn: 'Se connecter',
    submitUp: 'Créer le compte',
    signingIn: 'Connexion...',
    creating: 'Création...',
    signedIn: 'Connecté',
    signOut: 'Se déconnecter',
    confirmEmail: 'Compte créé. Vérifiez votre boîte e-mail pour confirmer votre adresse, puis connectez-vous.',
    signupSuccess: 'Compte créé et connecté.',
    required: 'Veuillez remplir tous les champs.',
    passwordHint: 'Au moins 8 caractères',
    continueGoogle: 'Continuer avec Google',
    continueApple: 'Continuer avec Apple',
    or: 'ou',
  },
  ar: {
    account: 'الحساب',
    signIn: 'تسجيل الدخول',
    signUp: 'إنشاء حساب',
    name: 'الاسم الظاهر',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    submitIn: 'دخول',
    submitUp: 'إنشاء الحساب',
    signingIn: 'جارٍ تسجيل الدخول...',
    creating: 'جارٍ الإنشاء...',
    signedIn: 'تم تسجيل الدخول',
    signOut: 'تسجيل الخروج',
    confirmEmail: 'تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيد العنوان، ثم سجّل الدخول.',
    signupSuccess: 'تم إنشاء الحساب وتسجيل الدخول.',
    required: 'يرجى إكمال جميع الحقول.',
    passwordHint: '8 أحرف على الأقل',
    continueGoogle: 'المتابعة باستخدام Google',
    continueApple: 'المتابعة باستخدام Apple',
    or: 'أو',
  },
};

export default function AuthPanel({ language }: { language: Language }) {
  const t = labels[language];
  const [session, setSession] = useState<AuthSession | null>(null);
  const [mode, setMode] = useState<Mode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void restoreSession().then((saved) => {
      if (active) setSession(saved);
    }).catch((reason) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Sign-in failed.');
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!email.trim() || !password || (mode === 'signup' && !displayName.trim())) {
      setError(t.required);
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const result = await signUp(email.trim(), password, displayName.trim());
        if (result.session) {
          setSession(result.session);
          setMessage(t.signupSuccess);
        } else {
          setMessage(t.confirmEmail);
          setMode('signin');
          setPassword('');
        }
      } else {
        const nextSession = await signIn(email.trim(), password);
        setSession(nextSession);
        setPassword('');
        setMessage('');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    setLoading(true);
    setError('');
    try {
      await signOut(session);
      setSession(null);
      setMessage('');
      setPassword('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign out.');
    } finally {
      setLoading(false);
    }
  }

  const userName = session?.user.user_metadata?.display_name || session?.user.email;

  return (
    <details className="auth-panel" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <summary>{session ? userName : t.account}</summary>
      <div className="auth-popover">
        {session ? (
          <div className="auth-signed-in">
            <span className="auth-status">{t.signedIn}</span>
            <strong>{userName}</strong>
            {session.user.email && <small>{session.user.email}</small>}
            <button type="button" onClick={() => void handleSignOut()} disabled={loading}>
              {loading ? '...' : t.signOut}
            </button>
          </div>
        ) : (
          <>
            <div className="auth-tabs">
              <button
                type="button"
                className={mode === 'signin' ? 'active' : ''}
                onClick={() => { setMode('signin'); setMessage(''); setError(''); }}
              >
                {t.signIn}
              </button>
              <button
                type="button"
                className={mode === 'signup' ? 'active' : ''}
                onClick={() => { setMode('signup'); setMessage(''); setError(''); }}
              >
                {t.signUp}
              </button>
            </div>
            <div className="auth-social">
              <button type="button" className="auth-social-button" onClick={() => signInWithOAuth('google')} disabled={loading}>
                <span className="google-mark" aria-hidden="true">G</span>
                {t.continueGoogle}
              </button>
              <button type="button" className="auth-social-button" onClick={() => signInWithOAuth('apple')} disabled={loading}>
                <span className="apple-mark" aria-hidden="true">●</span>
                {t.continueApple}
              </button>
            </div>
            <div className="auth-divider"><span>{t.or}</span></div>
            <form className="auth-form" onSubmit={handleSubmit}>
              {mode === 'signup' && (
                <label>
                  {t.name}
                  <input
                    autoComplete="name"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    maxLength={50}
                    required
                  />
                </label>
              )}
              <label>
                {t.email}
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              <label>
                {t.password}
                <input
                  type="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  required
                />
                {mode === 'signup' && <small>{t.passwordHint}</small>}
              </label>
              <button type="submit" disabled={loading}>
                {loading
                  ? mode === 'signup' ? t.creating : t.signingIn
                  : mode === 'signup' ? t.submitUp : t.submitIn}
              </button>
            </form>
          </>
        )}
        {message && <p className="auth-message" role="status">{message}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}
      </div>
    </details>
  );
}
