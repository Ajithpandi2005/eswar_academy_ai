import { ArrowLeft, LogOut } from 'lucide-react';

export default function AdminLayout({ admin, onLogout, onBackToSite, children }) {
  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div
          className="container"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <img
              src="/eswar-logo.png"
              alt="Eswar Army Academy Logo"
              width="42"
              height="42"
              className="academy-logo academy-logo-admin"
            />
            <div>
              <strong style={{ display: 'block', fontSize: '1.05rem' }}>
                ESWAR ACADEMY — Admin Dashboard
              </strong>
              <small style={{ color: '#cbd5e1' }}>
                Signed in as {admin?.username || 'admin'}
              </small>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onBackToSite}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Public Website</span>
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onLogout}
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container" style={{ paddingBlock: '1.5rem 3rem' }}>
        {children}
      </main>
    </div>
  );
}
