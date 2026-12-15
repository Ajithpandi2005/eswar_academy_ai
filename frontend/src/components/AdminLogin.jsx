import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react';
import { api, setAdminToken } from '../services/api.js';
import { TRANSLATIONS } from '../i18n/translations.js';

function formatRetryWait(seconds, isTamil) {
  if (!seconds || seconds <= 0) return '';
  if (seconds >= 60) {
    const mins = Math.ceil(seconds / 60);
    return isTamil
      ? `சுமார் ${mins} நிமிடம் (${seconds} வினாடிகள்) காத்திருக்கவும்.`
      : `Please retry in ~${mins} min (${seconds}s).`;
  }
  return isTamil
    ? `${seconds} வினாடிகளில் மீண்டும் முயற்சிக்கவும்.`
    : `Please retry in ${seconds}s.`;
}

export default function AdminLogin({ onSuccess, onBackToSite }) {
  const [mode, setMode] = useState('login'); // 'login' | 'forgot'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [recoveryKey, setRecoveryKey] = useState('');
  const [showRecoveryKey, setShowRecoveryKey] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retryWaitSeconds, setRetryWaitSeconds] = useState(0);
  const [successMsg, setSuccessMsg] = useState('');

  const isTamil =
    typeof document !== 'undefined' && document.documentElement?.lang === 'ta';
  const adminLang = isTamil ? TRANSLATIONS.Tamil : TRANSLATIONS.English;

  useEffect(() => {
    if (retryWaitSeconds <= 0) return undefined;
    const timer = window.setInterval(() => {
      setRetryWaitSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryWaitSeconds > 0]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setRetryWaitSeconds(0);
    setSuccessMsg('');
    setLoading(true);
    try {
      const data = await api.loginAdmin({ username: username.trim(), password });
      setAdminToken(data.token);
      onSuccess(data.admin);
    } catch (err) {
      if (err?.status === 429 || err?.code === 'RATE_LIMITED') {
        const waitSec = Number(err.retryAfterSeconds) || 0;
        setRetryWaitSeconds(waitSec);
        setError(adminLang.adminLoginRateLimited || err.message);
      } else {
        setError(err.message || 'Sign-in failed.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResetSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation password do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.resetAdminPassword({
        username: username.trim(),
        recoveryKey: recoveryKey.trim(),
        newPassword,
      });
      setSuccessMsg(res.message);
      setPassword(newPassword);
      setRecoveryKey('');
      setNewPassword('');
      setConfirmPassword('');
      setMode('login');
    } catch (err) {
      setError(err.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-login-page">
      <div className="admin-3d-backdrop" aria-hidden="true">
        <div className="admin-3d-grid-floor" />
        <div className="admin-3d-orb admin-3d-orb-gold" />
        <div className="admin-3d-orb admin-3d-orb-emerald" />
        <div className="admin-3d-ring admin-3d-ring-outer" />
        <div className="admin-3d-ring admin-3d-ring-inner" />
        <img src="/eswar-logo.png" alt="" className="admin-3d-crest" />
      </div>
      <div className="admin-login-shell">
        <div className="admin-login-topbar">
          <button
            type="button"
            className="btn btn-secondary btn-sm admin-back-btn"
            onClick={onBackToSite}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Public Website</span>
          </button>

          <span className="badge-3d badge-3d-navy admin-portal-pill">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Staff Portal</span>
          </span>
        </div>

        <section
          className="admin-login-card"
          aria-labelledby="admin-login-heading"
        >
          <header className="admin-login-banner">
            <img
              src="/eswar-logo.png"
              alt="Eswar Army Academy Logo"
              width="62"
              height="62"
              className="academy-logo admin-login-logo"
            />
            <div className="admin-login-banner-text">
              <div className="admin-login-title-row">
                {mode === 'login' ? (
                  <Lock size={18} color="var(--color-gold)" aria-hidden="true" />
                ) : (
                  <KeyRound size={18} color="var(--color-gold)" aria-hidden="true" />
                )}
                <h1 id="admin-login-heading">
                  {mode === 'login' ? 'Admin Dashboard Login' : 'Reset Admin Password'}
                </h1>
              </div>
              <p>ESWAR ARMY AND POLICE ACADEMY · Since 2016</p>
            </div>
          </header>

          <div className="admin-login-body">
            {successMsg && (
              <div role="status" aria-live="polite" className="alert alert-success">
                {successMsg}
              </div>
            )}

            {error && (
              <div role="alert" className="alert alert-error">
                <span>{error}</span>
                {retryWaitSeconds > 0 && (
                  <span style={{ display: 'block', marginTop: '0.25rem', fontWeight: 600 }}>
                    {formatRetryWait(retryWaitSeconds, isTamil)}
                  </span>
                )}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleSubmit} method="POST" action="/api/auth/login">
                <div className="form-group">
                  <label htmlFor="admin-username" className="form-label">
                    Admin Username
                  </label>
                  <div className="input-with-icon">
                    <span className="input-leading-icon" aria-hidden="true">
                      <User size={17} />
                    </span>
                    <input
                      id="admin-username"
                      name="username"
                      type="text"
                      className="form-control input-has-leading"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="next"
                      placeholder="Username"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="admin-password" className="form-label">
                    Password
                  </label>
                  <div className="password-field-wrap">
                    <span className="input-leading-icon" aria-hidden="true">
                      <Lock size={17} />
                    </span>
                    <input
                      id="admin-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      className="form-control input-has-leading input-has-trailing"
                      autoComplete="current-password"
                      enterKeyHint="done"
                      placeholder="Enter admin password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword ? (
                        <EyeOff size={18} aria-hidden="true" />
                      ) : (
                        <Eye size={18} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="admin-login-meta-row">
                  <span className="admin-login-hint">Authorized academy staff only</span>
                  <button
                    type="button"
                    className="link-action-btn"
                    onClick={() => {
                      setError('');
                      setSuccessMsg('');
                      setMode('forgot');
                    }}
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  className="btn btn-olive admin-submit-btn"
                  disabled={loading}
                >
                  <Lock size={17} aria-hidden="true" />
                  <span>{loading ? 'Signing in...' : 'Sign In to Dashboard'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetSubmit}>
                <div className="alert alert-info" style={{ fontSize: '0.86rem' }}>
                  Enter your admin username and the server <code>ADMIN_RECOVERY_KEY</code> to
                  update your password.
                </div>

                <div className="form-group">
                  <label htmlFor="reset-username" className="form-label">
                    Admin Username
                  </label>
                  <div className="input-with-icon">
                    <span className="input-leading-icon" aria-hidden="true">
                      <User size={17} />
                    </span>
                    <input
                      id="reset-username"
                      name="username"
                      type="text"
                      className="form-control input-has-leading"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="next"
                      required
                      placeholder="Username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reset-key" className="form-label">
                    Recovery Key
                  </label>
                  <div className="password-field-wrap">
                    <span className="input-leading-icon" aria-hidden="true">
                      <KeyRound size={17} />
                    </span>
                    <input
                      id="reset-key"
                      name="recoveryKey"
                      type={showRecoveryKey ? 'text' : 'password'}
                      className="form-control input-has-leading input-has-trailing"
                      autoComplete="off"
                      enterKeyHint="next"
                      required
                      value={recoveryKey}
                      onChange={(e) => setRecoveryKey(e.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      aria-label={showRecoveryKey ? 'Hide recovery key' : 'Show recovery key'}
                      aria-pressed={showRecoveryKey}
                      onClick={() => setShowRecoveryKey((prev) => !prev)}
                    >
                      {showRecoveryKey ? (
                        <EyeOff size={18} aria-hidden="true" />
                      ) : (
                        <Eye size={18} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reset-new-pw" className="form-label">
                    New Password (min 6 characters)
                  </label>
                  <div className="password-field-wrap">
                    <span className="input-leading-icon" aria-hidden="true">
                      <Lock size={17} />
                    </span>
                    <input
                      id="reset-new-pw"
                      name="newPassword"
                      type={showNewPassword ? 'text' : 'password'}
                      className="form-control input-has-leading input-has-trailing"
                      autoComplete="new-password"
                      enterKeyHint="next"
                      minLength={6}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                      aria-pressed={showNewPassword}
                      onClick={() => setShowNewPassword((prev) => !prev)}
                    >
                      {showNewPassword ? (
                        <EyeOff size={18} aria-hidden="true" />
                      ) : (
                        <Eye size={18} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reset-confirm-pw" className="form-label">
                    Confirm New Password
                  </label>
                  <div className="input-with-icon">
                    <span className="input-leading-icon" aria-hidden="true">
                      <Lock size={17} />
                    </span>
                    <input
                      id="reset-confirm-pw"
                      name="confirmPassword"
                      type={showNewPassword ? 'text' : 'password'}
                      className="form-control input-has-leading"
                      autoComplete="new-password"
                      enterKeyHint="done"
                      minLength={6}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                </div>

                <div className="admin-reset-actions">
                  <button
                    type="submit"
                    className="btn btn-crimson"
                    style={{ flex: '1 1 180px' }}
                    disabled={loading}
                  >
                    {loading ? 'Updating...' : 'Reset Password'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      setError('');
                      setMode('login');
                    }}
                  >
                    Back to Sign In
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
