import { Bot, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function AdminOverview({
  summary,
  settings,
  whatsappStatus,
  onToggleChatbot,
  onFilterHandoff,
}) {
  const s = summary || {
    total: 0,
    newCount: 0,
    followedUpCount: 0,
    admittedCount: 0,
    handoffCount: 0,
    byCourse: { Police: 0, Army: 0, SSC: 0, General: 0 },
  };

  return (
    <div className="admin-overview-stack">
      <div className="stats-grid">
        <div className="stat-card stat-accent-navy">
          <div className="stat-label">Total Enquiries</div>
          <div className="stat-value">{s.total}</div>
        </div>
        <div className="stat-card stat-accent-blue">
          <div className="stat-label">New Enquiries</div>
          <div className="stat-value" style={{ color: 'var(--color-primary)' }}>
            {s.newCount}
          </div>
        </div>
        <div className="stat-card stat-accent-purple">
          <div className="stat-label">Followed-Up</div>
          <div className="stat-value" style={{ color: 'var(--color-gold-dark)' }}>
            {s.followedUpCount}
          </div>
        </div>
        <div className="stat-card stat-accent-green">
          <div className="stat-label">Admitted</div>
          <div className="stat-value" style={{ color: 'var(--color-olive)' }}>
            {s.admittedCount}
          </div>
        </div>
        <div className="stat-card stat-accent-crimson">
          <div className="stat-label">Human Handoff Alerts</div>
          <div
            className="stat-value"
            style={{ color: s.handoffCount > 0 ? '#b91c1c' : 'var(--navy)' }}
          >
            {s.handoffCount}
          </div>
          {s.handoffCount > 0 && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              style={{ marginBlockStart: '0.5rem' }}
              onClick={onFilterHandoff}
            >
              View Handoff Requests
            </button>
          )}
        </div>
      </div>

      <div className="admin-detail-grid">
        <div className="panel-card">
          <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Course-Wise Enquiries</h3>
          <div className="info-list" style={{ marginBottom: 0 }}>
            {['Police', 'Army', 'SSC', 'General'].map((course) => {
              const count = s.byCourse?.[course] ?? 0;
              const pct = s.total > 0 ? Math.round((count / s.total) * 100) : 0;
              return (
                <div key={course} className="admin-course-bar-item">
                  <div className="admin-course-bar-head">
                    <strong>{course}</strong>
                    <span>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="admin-course-bar-track" aria-hidden="true">
                    <div
                      className="admin-course-bar-fill"
                      style={{ inlineSize: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel-card">
          <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>
            Chatbot &amp; WhatsApp Cloud API Status
          </h3>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
              padding: '0.85rem',
              background: 'var(--bg)',
              borderRadius: 'var(--radius-sm)',
              marginBlockEnd: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Bot size={20} color="var(--olive)" aria-hidden="true" />
              <div>
                <strong style={{ display: 'block' }}>AI Enquiry Chatbot</strong>
                <small style={{ color: 'var(--text-muted)' }}>
                  {settings?.chatbotEnabled
                    ? 'Active for web & webhook enquiries'
                    : 'Paused — visitors directed to enquiry form'}
                </small>
              </div>
            </div>

            <button
              type="button"
              className={`btn btn-sm ${
                settings?.chatbotEnabled ? 'btn-primary' : 'btn-outline'
              }`}
              aria-pressed={Boolean(settings?.chatbotEnabled)}
              onClick={onToggleChatbot}
            >
              {settings?.chatbotEnabled ? 'Enabled (Pause)' : 'Disabled (Enable)'}
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.6rem',
              padding: '0.85rem',
              background: whatsappStatus?.configured ? 'var(--color-olive-tint)' : 'var(--color-gold-soft)',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            {whatsappStatus?.configured ? (
              <CheckCircle2 size={20} color="var(--color-olive)" aria-hidden="true" />
            ) : (
              <AlertTriangle size={20} color="var(--color-primary)" aria-hidden="true" />
            )}
            <div>
              <strong style={{ display: 'block' }}>
                {whatsappStatus?.configured
                  ? 'Meta WhatsApp Cloud API Connected'
                  : 'WhatsApp Cloud API Pending Dedicated Number'}
              </strong>
              <small>
                {whatsappStatus?.configured
                  ? 'Webhook and outgoing token configured in backend environment.'
                  : 'Simulated web AI assistant is active. Add Meta credentials & dedicated academy number in backend .env when ready.'}
              </small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
