import { useEffect, useState, type FormEvent } from 'react';
import {
  restoreSession,
  getCurrentSession,
  sendEmailMagicLink,
  signInWithOAuth,
  signOut,
  type AuthSession,
} from './supabaseClient';

type Language = 'en' | 'fr' | 'ar';

const labels = {
  en: {
    account: 'ACCOUNT',
    getStarted: 'Create your Dodan account',
    intro: 'Enter your email. New users are registered automatically; returning users are signed in.',
    name: 'Display name (new users)',
    email: 'Email address',
    continue: 'Continue with email',
    sending: 'Sending link...',
    checkEmail: 'Check your email',
    sent: 'We sent you a secure sign-in link. Open it on this device to finish signing in.',
    sendAgain: 'Send another link',
    signedIn: 'Signed in',
    signOut: 'Sign out',
    continueGoogle: 'Continue with Google',
    continueApple: 'Continue with Apple',
    or: 'or',
    required: 'Please enter a valid email address.',
    checking: 'Checking for a saved sign-in...',
    linkFailed: 'Could not send the sign-in link. Please try again.',
  },
  fr: {
    account: 'COMPTE',
    getStarted: 'Créer votre compte Dodan',
    intro: 'Saisissez votre e-mail. Les nouveaux utilisateurs sont inscrits automatiquement et les autres sont connectés.',
    name: 'Nom affiché (nouveaux utilisateurs)',
    email: 'Adresse e-mail',
    continue: 'Continuer avec e-mail',
    sending: 'Envoi du lien...',
    checkEmail: 'Consultez votre e-mail',
    sent: 'Nous avons envoyé un lien sécurisé. Ouvrez-le sur cet appareil pour vous connecter.',
    sendAgain: 'Renvoyer un lien',
    signedIn: 'Connecté',
    signOut: 'Se déconnecter',
    continueGoogle: 'Continuer avec Google',
    continueApple: 'Continuer avec Apple',
    or: 'ou',
    required: 'Veuillez saisir une adresse e-mail valide.',
    checking: 'Vérification de la session enregistrée...',
    linkFailed: 'Impossible d’envoyer le lien. Veuillez réessayer.',
  },
  ar: {
    account: 'الحساب',
    getStarted: 'إنشاء حساب دودان',
    intro: 'أدخل بريدك الإلكتروني. سيتم إنشاء حساب جديد تلقائيًا أو تسجيل دخولك إلى حسابك الحالي.',
    name: 'الاسم الظاهر (للمستخدمين الجدد)',
    email: 'البريد الإلكتروني',
    continue: 'المتابعة بالبريد الإلكتروني',
    sending: 'جارٍ إرسال الرابط...',
    checkEmail: 'تحقق من بريدك الإلكتروني',
    sent: 'أرسلنا رابط تسجيل دخول آمنًا. افتحه على هذا الجهاز لإكمال تسجيل الدخول.',
    sendAgain: 'إرسال رابط آخر',
    signedIn: 'تم تسجيل الدخول',
    signOut: 'تسجيل الخروج',
    continueGoogle: 'المتابعة باستخدام Google',
    continueApple: 'المتابعة باستخدام Apple',
    or: 'أو',
    required: 'يرجى إدخال بريد إلكتروني صحيح.',
    checking: 'جارٍ التحقق من تسجيل الدخول المحفوظ...',
    linkFailed: 'تعذر إرسال رابط تسجيل الدخول. حاول مرة أخرى.',
  },
};

export default function AuthPanel({ language }: { language: Language }) {
  const t = labels[language];
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void restoreSession().then((saved) => {
      if (active) {
        setSession(saved);
        setAuthReady(true);
      }
    }).catch((reason) => {
      if (active) {
        setError(reason instanceof Error ? reason.message : 'Sign-in failed.');
        setAuthReady(true);
      }
    });

    // A magic link may open in another tab. When that tab saves the
    // authenticated session, update this original Dodan tab automatically.
    function handleSessionStorage(event: StorageEvent) {
      if (event.key !== 'dodan-supabase-session') return;
      const updatedSession = getCurrentSession();
      setSession(updatedSession);
      setAuthReady(true);
      if (updatedSession) {
        setEmailSent(false);
        setMessage('');
        setError('');
      }
    }

    window.addEventListener('storage', handleSessionStorage);
    return () => {
      active = false;
      window.removeEventListener('storage', handleSessionStorage);
    };
  }, []);

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setError('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t.required);
      return;
    }

    setLoading(true);
    try {
      await sendEmailMagicLink(email.trim(), displayName.trim());
      setEmailSent(true);
      setMessage(t.sent);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t.linkFailed);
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
      setEmailSent(false);
      setMessage('');
      setEmail('');
      setDisplayName('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign out.');
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: 'google' | 'apple') {
    setLoading(true);
    setError('');
    try {
      await signInWithOAuth(provider);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Sign-in failed.');
      setLoading(false);
    }
  }

  const userName = session?.user.user_metadata?.display_name || session?.user.email;

  return (
    <details
      className="auth-panel"
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      open={authReady && !session}
    >
      <summary>{session ? userName : t.account}</summary>
      <div className="auth-popover">
        {!authReady ? (
          <p>{t.checking}</p>
        ) : session ? (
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
            <h3>{emailSent ? t.checkEmail : t.getStarted}</h3>
            {!emailSent && <p className="auth-intro">{t.intro}</p>}
            <div className="auth-social">
              <button type="button" className="auth-social-button" onClick={() => void handleOAuth('google')} disabled={loading}>
                <span className="google-mark" aria-hidden="true">G</span>
                {t.continueGoogle}
              </button>
              <button type="button" className="auth-social-button" onClick={() => void handleOAuth('apple')} disabled={loading}>
                <span className="apple-mark" aria-hidden="true">●</span>
                {t.continueApple}
              </button>
            </div>
            <div className="auth-divider"><span>{t.or}</span></div>
            <form className="auth-form" onSubmit={handleEmailSubmit}>
              {!emailSent && (
                <>
                  <label>
                    {t.name}
                    <input
                      autoComplete="name"
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      maxLength={50}
                    />
                  </label>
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
                </>
              )}
              {emailSent && <p>{email}</p>}
              <button type="submit" disabled={loading}>
                {loading ? t.sending : emailSent ? t.sendAgain : t.continue}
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
