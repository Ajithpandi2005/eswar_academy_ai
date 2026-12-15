import { ArrowLeft, Bell, LogOut, Volume2, VolumeX } from 'lucide-react';

export default function AdminLayout({
  admin,
  unreadCount = 0,
  soundEnabled = true,
  onToggleSound,
  onOpenNotifications,
  onLogout,
  onBackToSite,
  children,
}) {
  return (
    <div className="admin-shell">
      {/* 3D Tactical Command Backdrop for Admin Panel */}
      <div className="admin-3d-backdrop" aria-hidden="true">
        <div className="admin-3d-grid-floor" />
        <div className="admin-3d-orb admin-3d-orb-gold" />
        <div className="admin-3d-orb admin-3d-orb-emerald" />
        <div className="admin-3d-ring admin-3d-ring-outer" />
        <div className="admin-3d-ring admin-3d-ring-inner" />
        <img src="/eswar-logo.png" alt="" className="admin-3d-crest" />
      </div>

      <header className="admin-topbar">
        <div className="container admin-topbar-inner">
          <div className="admin-topbar-brand">
            <img
              src="/eswar-logo.png"
              alt="Eswar Army Academy Logo"
              width="44"
              height="44"
              className="academy-logo academy-logo-admin"
            />
            <div>
              <strong style={{ display: 'block', fontSize: '1rem', fontFamily: 'var(--font-brand)', letterSpacing: '0.03em', color: 'var(--color-gold)' }}>
                ESWAR ACADEMY — Admin Command Panel
              </strong>
              <small style={{ color: 'rgba(248, 250, 252, 0.78)' }}>
                Signed in as {admin?.username || 'admin'}
              </small>
            </div>
          </div>

          <div className="admin-topbar-actions">
            {onOpenNotifications && (
              <button
                type="button"
                className={`btn btn-sm admin-bell-btn ${
                  unreadCount > 0 ? 'has-unread' : 'btn-secondary'
                }`}
                onClick={onOpenNotifications}
                title="View Coach Enquiry Notifications"
              >
                <Bell size={15} aria-hidden="true" />
                <span>Coach Alerts</span>
                {unreadCount > 0 && <span className="admin-bell-badge">{unreadCount}</span>}
              </button>
            )}
            {onToggleSound && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Mute alert sound' : 'Enable alert sound'}
                title={soundEnabled ? 'Alert Sound On' : 'Alert Sound Muted'}
              >
                {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </button>
            )}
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

      <main className="container admin-main-content">{children}</main>
    </div>
  );
}
