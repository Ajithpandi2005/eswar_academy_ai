import { Award, Flame, MapPin, Phone, User } from 'lucide-react';

export default function Footer({ settings, t, onOpenAdmin, onOpenAboutCoach }) {
  const googleMapsUrl =
    settings?.googleMapsUrl || 'https://maps.app.goo.gl/K5pD86WKWCwFrZ2i6';

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          {/* Motivational Block */}
          <div className="footer-motivation-box reveal-card reveal-left">
            <div className="badge-3d badge-3d-crimson" style={{ marginBlockEnd: '0.8rem' }}>
              <Flame size={14} aria-hidden="true" />
              <span>{t.footerMotivationTitle}</span>
            </div>
            <blockquote className="footer-quote">{t.footerMotivationQuote}</blockquote>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBlockStart: '1rem' }}>
              <img
                src="/eswar-logo.png"
                alt="Eswar Army Academy Logo"
                width="48"
                height="48"
                loading="lazy"
                className="academy-logo academy-logo-footer"
              />
              <div>
                <strong style={{ color: '#fff', display: 'block', fontSize: '1rem' }}>
                  {settings?.academyName || 'ESWAR ARMY AND POLICE ACADEMY'}
                </strong>
                <small style={{ color: '#cbd5e1' }}>{t.footerRights}</small>
              </div>
            </div>
          </div>

          {/* Coach Details Card */}
          <aside className="footer-coach-card reveal-card reveal-right" aria-label={t.footerCoachHeading}>
            <div className="badge-3d badge-3d-gold" style={{ marginBlockEnd: '0.75rem' }}>
              <Award size={14} aria-hidden="true" />
              <span>{t.footerCoachHeading}</span>
            </div>

            <div className="coach-header-row">
              <div className="coach-portrait-3d-wrap">
                <img
                  src="/coach-eswaran.jpg"
                  alt={t.footerCoachName}
                  width="96"
                  height="96"
                  loading="lazy"
                  className="coach-portrait-img"
                />
              </div>
              <div>
                <h3 className="coach-name">{t.footerCoachName}</h3>
                <p className="coach-role">{t.footerCoachRole}</p>
              </div>
            </div>

            <p className="coach-bio">{t.footerCoachBio}</p>

            {settings?.humanSupportContact && (
              <div className="coach-contact-line">
                <Phone size={15} aria-hidden="true" />
                <span>{settings.humanSupportContact}</span>
              </div>
            )}

            <div className="footer-action-row">
              {onOpenAboutCoach && (
                <button
                  type="button"
                  className="btn btn-crimson btn-sm"
                  onClick={onOpenAboutCoach}
                >
                  <User size={15} aria-hidden="true" />
                  <span>{t.footerViewCoach}</span>
                </button>
              )}
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
              >
                <MapPin size={15} aria-hidden="true" />
                <span>Google Maps</span>
              </a>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenAdmin}>
                {t.navAdmin}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </footer>
  );
}
