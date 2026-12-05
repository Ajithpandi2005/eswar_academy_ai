import { useState } from 'react';
import { Eye, EyeOff, Lock, ArrowLeft, KeyRound } from 'lucide-react';
import { api, setAdminToken } from '../services/api.js';

export default function AdminLogin({ onSuccess, onBackToSite }) {
  const [mode, setMode] = useState('login'); // 'login' | 'forgot'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [recoveryKey, setRecoveryKey] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const data = await api.loginAdmin({ username, password });
      setAdminToken(data.token);
      onSuccess(data.admin);
    } catch (err) {
      setError(err.message || 'Sign-in failed.');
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
        username: username || 'admin',
        recoveryKey,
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
    <div
      style={{
        minBlockSize: '100dvh',
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem',
        background: 'linear-gradient(135deg, #0b1628 0%, #162a45 55%, #1d3629 100%)',
      }}
    >
      <div className="form-card" style={{ inlineSize: 'min(460px, 100%)', padding: '1.75rem' }}>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onBackToSite}
          style={{ marginBlockEnd: '1rem' }}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Public Website</span>
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            marginBlockEnd: '0.9rem',
          }}
        >
          <img
            src="/eswar-logo.png"
            alt="Eswar Army Academy Logo"
            width="58"
            height="58"
            className="academy-logo"
            style={{ inlineSize: '58px', blockSize: '58px' }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              {mode === 'login' ? (
                <Lock size={18} color="var(--navy)" aria-hidden="true" />
              ) : (
                <KeyRound size={18} color="var(--crimson)" aria-hidden="true" />
              )}
              <h1 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--navy)' }}>
                {mode === 'login' ? 'Admin Dashboard Login' : 'Reset Admin Password'}
              </h1>
            </div>
            <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              ESWAR ARMY AND POLICE ACADEMY · Since 2016
            </p>
          </div>
        </div>

        {successMsg && (
          <div role="status" aria-live="polite" className="alert alert-success">
            {successMsg}
          </div>
        )}

        {error && (
          <div role="alert" className="alert alert-error">
            {error}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleSubmit} method="POST" action="/api/auth/login">
            <div className="form-group">
              <label htmlFor="admin-username" className="form-label">
                Admin Username
              </label>
              <input
                id="admin-username"
                name="username"
                type="text"
                className="form-control"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="form-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <label htmlFor="admin-password" className="form-label">
                  Password
                </label>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ minBlockSize: '34px', padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
              <input
                id="admin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginBlockStart: '-0.6rem',
                marginBlockEnd: '1rem',
              }}
            >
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
              className="btn btn-olive"
              style={{ inlineSize: '100%' }}
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In to Dashboard'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetSubmit}>
            <div className="alert alert-info" style={{ fontSize: '0.85rem' }}>
              Enter your admin username and the server <code>ADMIN_RECOVERY_KEY</code> from{' '}
              <code>backend/.env</code> to set a new password immediately.
            </div>

            <div className="form-group">
              <label htmlFor="reset-username" className="form-label">
                Admin Username
              </label>
              <input
                id="reset-username"
                type="text"
                className="form-control"
                autoComplete="username"
                required
                placeholder="admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="reset-key" className="form-label">
                Recovery Key
              </label>
              <input
                id="reset-key"
                type="password"
                className="form-control"
                required
                value={recoveryKey}
                onChange={(e) => setRecoveryKey(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="reset-new-pw" className="form-label">
                New Password (min 6 characters)
              </label>
              <input
                id="reset-new-pw"
                type="password"
                className="form-control"
                autoComplete="new-password"
                minLength={6}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="reset-confirm-pw" className="form-label">
                Confirm New Password
              </label>
              <input
                id="reset-confirm-pw"
                type="password"
                className="form-control"
                autoComplete="new-password"
                minLength={6}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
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
    </div>
  );
}
