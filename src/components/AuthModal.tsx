import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import {
  AuthUserSummary,
  formatFirebaseAuthError,
  isFirebaseConfigured,
  resetEmailPassword,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
} from '../lib/firebase';
import { normalizeUsername, validateUsername } from '../utils/storage';

interface AuthModalProps {
  currentUser: AuthUserSummary | null;
  lockedUsername: string | null;
  usernamesByUid: Record<string, string>;
  initialMode?: 'signin' | 'signup';
  onLockUsername: (uid: string, username: string) => Promise<void> | void;
  onDemoSignIn: (user: AuthUserSummary) => void;
  onDemoSignOut: () => void;
  onClose: () => void;
}

export function AuthModal({
  currentUser,
  lockedUsername,
  usernamesByUid,
  initialMode = 'signin',
  onLockUsername,
  onDemoSignIn,
  onDemoSignOut,
  onClose,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [usernameInput, setUsernameInput] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const allowDemoFallback = !isFirebaseConfigured && !import.meta.env.PROD;

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyProvider('google');
    try {
      const user = await signInWithGoogle();
      if (usernamesByUid[user.uid]) {
        onClose();
        return;
      }
      if (!usernameInput) {
        const seed = user.displayName || user.email?.split('@')[0] || '';
        setUsernameInput(normalizeUsername(seed));
      }
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setBusyProvider(null);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (mode === 'signup') {
      const usernameError = validateUsername(usernameInput);
      if (usernameError) {
        setErrorMsg(usernameError);
        return;
      }
    }

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setBusyProvider('email');
    try {
      if (mode === 'signup') {
        const cleanUsername = normalizeUsername(usernameInput);
        const user = await signUpWithEmail(name.trim() || cleanUsername, email, password);
        await onLockUsername(user.uid, cleanUsername);
        onClose();
      } else {
        const user = await signInWithEmail(email, password);
        if (usernamesByUid[user.uid]) {
          onClose();
        }
      }
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setBusyProvider(null);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter your Gmail / email address above first to receive a reset link.');
      return;
    }
    setBusyProvider('reset');
    try {
      await resetEmailPassword(email);
      setInfoMsg(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setBusyProvider(null);
    }
  };

  const handleSignOut = async () => {
    setErrorMsg(null);
    if (currentUser?.isDemo) {
      onDemoSignOut();
      onClose();
      return;
    }
    setBusyProvider('signout');
    try {
      await signOutUser();
      onClose();
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setBusyProvider(null);
    }
  };

  const handleDemoLogin = async (providerLabel: AuthUserSummary['providerLabel']) => {
    setErrorMsg(null);
    if (import.meta.env.PROD || isFirebaseConfigured) {
      setErrorMsg('Live Firebase authentication is required in this environment.');
      return;
    }
    if (providerLabel === 'Email' && mode === 'signup') {
      const usernameError = validateUsername(usernameInput);
      if (usernameError) {
        setErrorMsg(usernameError);
        return;
      }
    }

    const cleanEmail = email.trim() || 'reader@gmail.com';
    const uid = `demo-${providerLabel.toLowerCase()}`;
    const demoUser: AuthUserSummary = {
      uid,
      displayName: name.trim() || `${providerLabel} User`,
      email: cleanEmail,
      photoURL: null,
      providerLabel,
      isDemo: true,
    };
    onDemoSignIn(demoUser);

    if (providerLabel === 'Email' && mode === 'signup') {
      await onLockUsername(uid, normalizeUsername(usernameInput));
      onClose();
    } else if (usernamesByUid[uid]) {
      onClose();
    }
  };

  const handleLockStepSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setErrorMsg(null);
    const err = validateUsername(usernameInput);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setBusyProvider('lock');
    try {
      await onLockUsername(currentUser.uid, normalizeUsername(usernameInput));
      onClose();
    } catch (lockErr) {
      setErrorMsg(
        lockErr instanceof Error ? lockErr.message : 'Unable to lock permanent username.'
      );
    } finally {
      setBusyProvider(null);
    }
  };

  const needsUsernameSetup = Boolean(currentUser && !lockedUsername);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel" style={{ maxWidth: 480 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <span className="badge badge-manga">
            <ShieldCheck size={13} />{' '}
            {needsUsernameSetup ? 'CREATE PERMANENT USERNAME' : 'INKLINE ACCOUNT'}
          </span>
          {!needsUsernameSetup && (
            <button type="button" className="btn btn-ghost icon-btn" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          )}
        </div>

        {needsUsernameSetup && currentUser ? (
          <form onSubmit={handleLockStepSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <h2 className="font-display" style={{ margin: '0 0 6px', fontSize: '1.4rem' }}>
                Choose your permanent @username
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                Signed in as <strong>{currentUser.displayName}</strong>. Pick your Inkline
                username now—once created, it is <strong>fixed and cannot be changed</strong>.
              </p>
            </div>

            {errorMsg && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-elevated)',
                  border: '1px solid var(--text)',
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                Permanent Username *
              </label>
              <div style={{ position: 'relative' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                    fontWeight: 700,
                  }}
                >
                  @
                </span>
                <input
                  className="input"
                  style={{ paddingLeft: 28 }}
                  required
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(normalizeUsername(e.target.value))}
                  placeholder="your_username"
                />
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                <Lock size={12} /> 3–20 characters (a-z, 0-9, _). Permanent and cannot be edited later.
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busyProvider !== null}>
              <Lock size={15} /> {busyProvider === 'lock' ? 'Saving...' : 'Confirm & Lock Username'}
            </button>
          </form>
        ) : currentUser ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: 16,
                borderRadius: 'var(--radius-md)',
                background: 'var(--surface-elevated)',
                border: '1px solid var(--border-strong)',
              }}
            >
              {currentUser.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName}
                  style={{ width: 52, height: 52, borderRadius: '999px', objectFit: 'cover' }}
                />
              ) : (
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: '999px',
                    background: 'var(--btn-black)',
                    color: 'var(--btn-black-text)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <User size={22} />
                </div>
              )}

              <div style={{ minWidth: 0 }}>
                <div className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                  {currentUser.displayName}
                </div>
                {lockedUsername && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      marginTop: 2,
                    }}
                  >
                    <Lock size={12} /> @{lockedUsername}
                  </div>
                )}
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  {currentUser.email || 'Signed-in Creator & Reader'}
                </div>
                <span className="badge badge-idea" style={{ marginTop: 6 }}>
                  Signed in via {currentUser.providerLabel}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-elevated)',
                  border: '1px solid var(--border-strong)',
                  fontSize: '0.85rem',
                }}
              >
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary"
              disabled={busyProvider !== null}
              onClick={handleSignOut}
            >
              <LogOut size={16} />
              {busyProvider === 'signout' ? 'Signing Out...' : 'Sign Out'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <h2 className="font-display" style={{ margin: '0 0 6px', fontSize: '1.45rem' }}>
                {mode === 'signup' ? 'Create your Inkline Account' : 'Sign in to Inkline'}
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Connect with Google or Gmail to lock your permanent @username and sync your
                ratings, downloads, and works.
              </p>
            </div>

            {!isFirebaseConfigured && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-elevated)',
                  border: '1px solid var(--border-strong)',
                  fontSize: '0.82rem',
                  lineHeight: 1.5,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
                  <AlertCircle size={15} /> Firebase keys not configured in .env yet
                </div>
                <div style={{ color: 'var(--text-muted)' }}>
                  {allowDemoFallback
                    ? 'Copy .env.example to .env and add your Firebase Web App credentials to enable live Google & Gmail auth. Demo Preview is available in local dev.'
                    : 'Authentication is currently unavailable because Firebase environment credentials are not configured for this build.'}
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-elevated)',
                  border: '1px solid var(--text)',
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-elevated)',
                  border: '1px solid var(--border-strong)',
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{infoMsg}</span>
              </div>
            )}

            {/* Google / Gmail OAuth */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={busyProvider !== null || (!isFirebaseConfigured && !allowDemoFallback)}
                onClick={() =>
                  isFirebaseConfigured ? handleGoogleSignIn() : handleDemoLogin('Google')
                }
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z" />
                </svg>
                {busyProvider === 'google'
                  ? 'Connecting Google...'
                  : isFirebaseConfigured
                  ? 'Continue with Google / Gmail'
                  : allowDemoFallback
                  ? 'Continue with Google / Gmail (Demo)'
                  : 'Google / Gmail Unavailable'}
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                color: 'var(--text-muted)',
                fontSize: '0.78rem',
              }}
            >
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              <span>OR USE GMAIL / EMAIL</span>
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            </div>

            {/* Sign In / Create Account Switcher */}
            <div className="role-switcher" style={{ width: '100%' }}>
              <button
                type="button"
                className={`role-btn ${mode === 'signin' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                }}
              >
                Email Sign In
              </button>
              <button
                type="button"
                className={`role-btn ${mode === 'signup' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => {
                  setMode('signup');
                  setErrorMsg(null);
                }}
              >
                Create Account
              </button>
            </div>

            <form
              onSubmit={
                isFirebaseConfigured
                  ? handleEmailSubmit
                  : (e) => {
                      e.preventDefault();
                      handleDemoLogin('Email');
                    }
              }
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              {mode === 'signup' && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                      Permanent Username *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <span
                        style={{
                          position: 'absolute',
                          left: 12,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--text-muted)',
                          fontWeight: 700,
                        }}
                      >
                        @
                      </span>
                      <input
                        className="input"
                        style={{ paddingLeft: 28 }}
                        required
                        value={usernameInput}
                        onChange={(e) => setUsernameInput(normalizeUsername(e.target.value))}
                        placeholder="choose_once"
                      />
                    </div>
                    <div
                      style={{
                        fontSize: '0.74rem',
                        color: 'var(--text-muted)',
                        marginTop: 4,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <Lock size={11} /> Fixed forever after account creation (cannot be changed).
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                      Display / Writer Name
                    </label>
                    <input
                      className="input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your display name"
                    />
                  </div>
                </>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                  Gmail or Email Address
                </label>
                <input
                  className="input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                  Password
                </label>
                <input
                  className="input"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                />
              </div>

              {mode === 'signin' && isFirebaseConfigured && (
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '2px 6px', fontSize: '0.78rem' }}
                    onClick={handleForgotPassword}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 4 }}
                disabled={busyProvider !== null || (!isFirebaseConfigured && !allowDemoFallback)}
              >
                <Mail size={15} />
                {busyProvider === 'email'
                  ? 'Please wait...'
                  : mode === 'signup'
                  ? 'Create Account with Permanent Username'
                  : 'Sign In with Email'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
