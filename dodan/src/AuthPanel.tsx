import { useEffect, useState, type FormEvent } from 'react';
import {
  restoreSession,
  getCurrentSession,
  startSessionAutoRefresh,
  sendEmailMagicLink,
  signIn,
  signUp,
  signOut,
  registerPasskey,
  signInWithPasskey,
  signInWithOAuth,
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  type AuthSession,
} from './supabaseClient';

type Language = 'en' | 'fr' | 'ar';
type SignInMethod = 'link' | 'password' | 'passkey' | 'google';
type PasswordMode = 'signin' | 'signup';

const labels = {
  en: {
    account: 'ACCOUNT',
    getStarted: 'Welcome to Dodan',
    intro: 'Choose how you want to sign in or create your account.',
    name: 'Display name',
    displayNameSave: 'Save display name',
    displayNamePlaceholder: 'Your display name',
    displayNameSaved: 'Display name updated.',
    faceScanHint: 'Use Face ID or Windows Hello through your passkey when your device supports it.',
    email: 'Email address',
    password: 'Password',
    emailLink: 'Email link',
    passwordMethod: 'Password',
    passkey: 'Passkey',
    google: 'Google',
    googleIntro: 'Use your Google account to sign in without waiting for an email or remembering another password.',
    googleContinue: 'Continue with Google',
    passkeyIntro: 'Use a passkey saved on this device. First time here? Sign in with Email link or Password, then add a passkey from your account.',
    passkeySignIn: 'Continue with a passkey',
    addPasskey: 'Add a passkey',
    passkeyAdded: 'Passkey added. You can now use it to sign in on this device.',
    continue: 'Continue with email',
    sending: 'Sending link...',
    checkEmail: 'Check your email',
    sent: 'We sent you a secure sign-in link. Open the newest email on this device to finish signing in.',
    sendAgain: 'Send another link',
    signIn: 'Sign in',
    createAccount: 'Create account',
    creating: 'Creating account...',
    signingIn: 'Signing in...',
    newAccount: 'New to Dodan?',
    existingAccount: 'Already have an account?',
    switchToSignUp: 'Create an account',
    switchToSignIn: 'Sign in instead',
    signedIn: 'Signed in',
    signOut: 'Sign out',
    required: 'Please enter a valid email address.',
    passwordRequired: 'Please enter your password.',
    checking: 'Checking for a saved sign-in...',
    linkFailed: 'Could not send the sign-in link. Please try again.',
    accountCreated: 'Your account was created. Check your email if confirmation is required.',
  },
  fr: {
    account: 'COMPTE',
    getStarted: 'Bienvenue sur Dodan',
    intro: 'Choisissez comment vous connecter ou créer votre compte.',
    name: 'Nom affiché',
    displayNameSave: 'Enregistrer le nom',
    displayNamePlaceholder: 'Votre nom affiché',
    displayNameSaved: 'Nom affiché mis à jour.',
    faceScanHint: 'Utilisez Face ID ou Windows Hello avec votre clé d’accès si votre appareil le permet.',
    email: 'Adresse e-mail',
    password: 'Mot de passe',
    emailLink: 'Lien par e-mail',
    passwordMethod: 'Mot de passe',
    passkey: 'Clé d’accès',
    google: 'Google',
    googleIntro: 'Utilisez votre compte Google sans attendre un e-mail ni mémoriser un autre mot de passe.',
    googleContinue: 'Continuer avec Google',
    passkeyIntro: 'Utilisez une clé d’accès enregistrée sur cet appareil. Première connexion ? Utilisez le lien e-mail ou le mot de passe, puis ajoutez une clé d’accès dans votre compte.',
    passkeySignIn: 'Continuer avec une clé d’accès',
    addPasskey: 'Ajouter une clé d’accès',
    passkeyAdded: 'Clé d’accès ajoutée. Vous pouvez maintenant l’utiliser sur cet appareil.',
    continue: 'Continuer avec e-mail',
    sending: 'Envoi du lien...',
    checkEmail: 'Consultez votre e-mail',
    sent: 'Nous avons envoyé un lien sécurisé. Ouvrez le dernier e-mail sur cet appareil.',
    sendAgain: 'Renvoyer un lien',
    signIn: 'Se connecter',
    createAccount: 'Créer un compte',
    creating: 'Création du compte...',
    signingIn: 'Connexion...',
    newAccount: 'Nouveau sur Dodan ?',
    existingAccount: 'Vous avez déjà un compte ?',
    switchToSignUp: 'Créer un compte',
    switchToSignIn: 'Se connecter',
    signedIn: 'Connecté',
    signOut: 'Se déconnecter',
    required: 'Veuillez saisir une adresse e-mail valide.',
    passwordRequired: 'Veuillez saisir votre mot de passe.',
    checking: 'Vérification de la session enregistrée...',
    linkFailed: 'Impossible d’envoyer le lien. Veuillez réessayer.',
    accountCreated: 'Votre compte a été créé. Vérifiez votre e-mail si une confirmation est requise.',
  },
  ar: {
    account: 'الحساب',
    getStarted: 'مرحبًا بك في دودان',
    intro: 'اختر طريقة تسجيل الدخول أو إنشاء حسابك.',
    name: 'الاسم الظاهر',
    displayNameSave: 'حفظ الاسم الظاهر',
    displayNamePlaceholder: 'اسمك الظاهر',
    displayNameSaved: 'تم تحديث الاسم الظاهر.',
    faceScanHint: 'استخدم Face ID أو Windows Hello عبر مفتاح المرور إذا كان جهازك يدعم ذلك.',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    emailLink: 'رابط عبر البريد',
    passwordMethod: 'كلمة المرور',
    passkey: 'مفتاح مرور',
    google: 'Google',
    googleIntro: 'استخدم حساب Google دون انتظار رسالة بريد إلكتروني أو تذكّر كلمة مرور أخرى.',
    googleContinue: 'المتابعة باستخدام Google',
    passkeyIntro: 'استخدم مفتاح مرور محفوظًا على هذا الجهاز. أول مرة؟ سجّل الدخول عبر البريد أو كلمة المرور، ثم أضف مفتاح مرور من حسابك.',
    passkeySignIn: 'المتابعة باستخدام مفتاح المرور',
    addPasskey: 'إضافة مفتاح مرور',
    passkeyAdded: 'تمت إضافة مفتاح المرور. يمكنك استخدامه لتسجيل الدخول من هذا الجهاز.',
    continue: 'المتابعة بالبريد الإلكتروني',
    sending: 'جارٍ إرسال الرابط...',
    checkEmail: 'تحقق من بريدك الإلكتروني',
    sent: 'أرسلنا رابطًا آمنًا. افتح أحدث رسالة على هذا الجهاز لإكمال تسجيل الدخول.',
    sendAgain: 'إرسال رابط آخر',
    signIn: 'تسجيل الدخول',
    createAccount: 'إنشاء حساب',
    creating: 'جارٍ إنشاء الحساب...',
    signingIn: 'جارٍ تسجيل الدخول...',
    newAccount: 'جديد في دودان؟',
    existingAccount: 'لديك حساب بالفعل؟',
    switchToSignUp: 'إنشاء حساب',
    switchToSignIn: 'تسجيل الدخول',
    signedIn: 'تم تسجيل الدخول',
    signOut: 'تسجيل الخروج',
    required: 'يرجى إدخال بريد إلكتروني صحيح.',
    passwordRequired: 'يرجى إدخال كلمة المرور.',
    checking: 'جارٍ التحقق من تسجيل الدخول المحفوظ...',
    linkFailed: 'تعذر إرسال رابط تسجيل الدخول. حاول مرة أخرى.',
    accountCreated: 'تم إنشاء حسابك. تحقق من بريدك الإلكتروني إذا كان التأكيد مطلوبًا.',
  },
};

export default function AuthPanel({ language }: { language: Language }) {
  const t = labels[language];
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [method, setMethod] = useState<SignInMethod>('passkey');
  const [passwordMode, setPasswordMode] = useState<PasswordMode>('signin');
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const stopAutoRefresh = startSessionAutoRefresh();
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

    const handleAuthChange = (event: Event) => {
      const updatedSession = (event as CustomEvent<AuthSession | null>).detail;
      setSession(updatedSession);
      setAuthReady(true);
    };

    window.addEventListener('storage', handleSessionStorage);
    window.addEventListener('dodan-auth-change', handleAuthChange);
    return () => {
      active = false;
      stopAutoRefresh();
      window.removeEventListener('storage', handleSessionStorage);
      window.removeEventListener('dodan-auth-change', handleAuthChange);
    };
  }, []);

  function validEmail() {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t.required);
      return false;
    }
    return true;
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setError('');
    if (!validEmail()) return;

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

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setError('');
    if (!validEmail()) return;
    if (!password) {
      setError(t.passwordRequired);
      return;
    }

    setLoading(true);
    try {
      if (passwordMode === 'signup') {
        const result = await signUp(email.trim(), password, displayName.trim());
        if (result.session) {
          setSession(result.session);
        } else {
          setMessage(t.accountCreated);
        }
      } else {
        const signedInSession = await signIn(email.trim(), password);
        setSession(signedInSession);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await signInWithOAuth('google');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Google sign-in failed.');
      setLoading(false);
    }
  }

  async function handlePasskeySignIn() {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const signedInSession = await signInWithPasskey();
      setSession(signedInSession);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Passkey sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterPasskey() {
    if (!session) return;
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await registerPasskey(session);
      setMessage(t.passkeyAdded);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not add a passkey.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveDisplayName() {
    if (!session || !displayName.trim()) return;
    setLoading(true); setError(''); setMessage('');
    try {
      const response = await fetch(SUPABASE_URL + '/auth/v1/user', {
        method: 'PUT',
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: { ...(session.user.user_metadata || {}), display_name: displayName.trim() } }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.msg || result.message || 'Could not update display name.');
      const updatedSession = { ...session, user: { ...session.user, user_metadata: result.user?.user_metadata || { ...(session.user.user_metadata || {}), display_name: displayName.trim() } } };
      setSession(updatedSession);
      localStorage.setItem('dodan-supabase-session', JSON.stringify(updatedSession));
      window.dispatchEvent(new CustomEvent('dodan-auth-change', { detail: updatedSession }));
      setMessage(t.displayNameSaved);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update display name.'); }
    finally { setLoading(false); }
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
      setPassword('');
      setDisplayName('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign out.');
    } finally {
      setLoading(false);
    }
  }

  const userMetadata = session?.user.user_metadata as Record<string, unknown> | undefined;
  const userName = session?.user.user_metadata?.display_name || String(userMetadata?.full_name || userMetadata?.name || session?.user.email || '');
  useEffect(() => { if (session) setDisplayName(String(session.user.user_metadata?.display_name || userMetadata?.full_name || userMetadata?.name || '')); }, [session?.user.id]);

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
            <label className="auth-display-name-label">{t.name}<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={50} placeholder={t.displayNamePlaceholder} /></label>
            <button type="button" onClick={() => void handleSaveDisplayName()} disabled={loading || !displayName.trim()}>{loading ? '...' : t.displayNameSave}</button>
            <button type="button" onClick={() => void handleRegisterPasskey()} disabled={loading}>
              {loading ? '...' : t.addPasskey}
            </button>
            <button type="button" onClick={() => void handleSignOut()} disabled={loading}>
              {loading ? '...' : t.signOut}
            </button>
          </div>
        ) : (
          <>
            <h3>{emailSent ? t.checkEmail : t.getStarted}</h3>
            {!emailSent && <p className="auth-intro">{t.intro}</p>}
            {!emailSent && (
              <div className="auth-methods">
                <button type="button" className={method === 'link' ? 'active' : ''} onClick={() => { setMethod('link'); setError(''); setMessage(''); }}>
                  {t.emailLink}
                </button>
                <button type="button" className={method === 'password' ? 'active' : ''} onClick={() => { setMethod('password'); setError(''); setMessage(''); }}>
                  {t.passwordMethod}
                </button>
                <button type="button" className={method === 'passkey' ? 'active' : ''} onClick={() => { setMethod('passkey'); setError(''); setMessage(''); }}>
                  {t.passkey}
                </button>
                <button type="button" className={method === 'google' ? 'active' : ''} onClick={() => { setMethod('google'); setError(''); setMessage(''); }}>
                  {t.google}
                </button>
              </div>
            )}
            {method === 'link' ? (
              <form className="auth-form" onSubmit={handleEmailSubmit}>
                {!emailSent && (
                  <>
                    <label>
                      {t.name}
                      <input autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={50} />
                    </label>
                    <label>
                      {t.email}
                      <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                    </label>
                  </>
                )}
                {emailSent && <p>{email}</p>}
                <button type="submit" disabled={loading}>
                  {loading ? t.sending : emailSent ? t.sendAgain : t.continue}
                </button>
              </form>
            ) : method === 'password' ? (
              <form className="auth-form" onSubmit={handlePasswordSubmit}>
                {passwordMode === 'signup' && (
                  <label>
                    {t.name}
                    <input autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={50} />
                  </label>
                )}
                <label>
                  {t.email}
                  <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                </label>
                <label>
                  {t.password}
                  <input type="password" autoComplete={passwordMode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} />
                </label>
                <button type="submit" disabled={loading}>
                  {loading ? (passwordMode === 'signup' ? t.creating : t.signingIn) : (passwordMode === 'signup' ? t.createAccount : t.signIn)}
                </button>
                <p className="auth-switch">
                  {passwordMode === 'signup' ? t.existingAccount : t.newAccount}{' '}
                  <button type="button" onClick={() => { setPasswordMode(passwordMode === 'signup' ? 'signin' : 'signup'); setError(''); setMessage(''); }}>
                    {passwordMode === 'signup' ? t.switchToSignIn : t.switchToSignUp}
                  </button>
                </p>
              </form>
            ) : method === 'google' ? (
              <div className="auth-passkey auth-google">
                <p>{t.googleIntro}</p>
                <button type="button" onClick={() => void handleGoogleSignIn()} disabled={loading}>
                  <svg className="google-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
                    <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"/>
                    <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.3A20 20 0 0 0 24 44Z"/>
                    <path fill="#FBBC05" d="M12.8 27.8a12 12 0 0 1 0-7.6v-5.3H5.9a20 20 0 0 0 0 18.2l6.9-5.3Z"/>
                    <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 5.8 29.5 4 24 4A20 20 0 0 0 5.9 14.9l6.9 5.3C14.4 15.5 18.8 12 24 12Z"/>
                  </svg>
                  {loading ? '...' : t.googleContinue}
                </button>
              </div>
            ) : (
              <div className="auth-passkey">
                <p>{t.passkeyIntro}</p>
                <p className="auth-biometric-hint">{t.faceScanHint}</p>
                <button type="button" onClick={() => void handlePasskeySignIn()} disabled={loading}>
                  {loading ? '...' : t.passkeySignIn}
                </button>
              </div>
            )}
          </>
        )}
        {message && <p className="auth-message" role="status">{message}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}
      </div>
    </details>
  );
}
