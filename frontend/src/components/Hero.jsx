import { MessageSquare, MapPin, ClipboardList, Sparkles } from 'lucide-react';

export default function Hero({ settings, t, onOpenChat, onOpenEnquiry }) {
  const googleMapsUrl =
    settings?.googleMapsUrl || 'https://maps.app.goo.gl/K5pD86WKWCwFrZ2i6';

  return (
    <section id="top" className="hero hero-with-banner">
      <div className="container hero-grid">
        <div>
          <div className="hero-emblem-row">
            <img
              src="/eswar-logo.png"
              alt="Eswar Army Academy — Since 2016"
              width="82"
              height="82"
              fetchpriority="high"
              className="academy-logo academy-logo-hero"
            />
            <div className="hero-badge badge-3d badge-3d-crimson" style={{ marginBlockEnd: 0 }}>
              <Sparkles size={15} aria-hidden="true" />
              <span>{t.heroBadge}</span>
            </div>
          </div>

          <h1>{t.heroTitle}</h1>
          <p className="hero-subtitle">{t.heroSubtitle}</p>

          <div className="hero-actions">
            <button type="button" className="btn btn-crimson" onClick={() => onOpenChat()}>
              <MessageSquare size={18} aria-hidden="true" />
              <span>{t.heroPrimaryCta}</span>
            </button>

            <a
              href="#/enquiry"
              className="btn btn-primary"
              onClick={(e) => {
                if (onOpenEnquiry) {
                  e.preventDefault();
                  onOpenEnquiry();
                }
              }}
            >
              <ClipboardList size={18} aria-hidden="true" />
              <span>{t.heroSecondaryCta}</span>
            </a>

            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              <MapPin size={18} aria-hidden="true" />
              <span>{t.heroMapCta}</span>
            </a>
          </div>

          <div className="trust-banner">{t.trustNote}</div>
        </div>

        <aside className="hero-banner-frame" aria-label="Academy Campus & AI Assistant">
          <div className="banner-image-wrap">
            <img
              src="/academy-banner.jpg"
              alt="ESWAR ARMY ACADEMY — Since 2016 Campus & Training Ground"
              width="640"
              height="420"
              fetchpriority="high"
              className="hero-banner-photo"
            />
            <span
              className="status-badge badge-3d banner-status-pill"
              style={{
                background: settings?.chatbotEnabled
                  ? 'linear-gradient(145deg, #22c55e, #15803d)'
                  : 'linear-gradient(145deg, #ef4444, #991b1b)',
                color: '#ffffff',
              }}
            >
              {t.chatbotTitle}: {settings?.chatbotEnabled ? 'Online' : 'Paused'}
            </span>
          </div>

          <div className="banner-caption-bar">
            <strong>{settings?.academyName || 'ESWAR ARMY AND POLICE ACADEMY'}</strong>
            <span>{t.bannerCaption}</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
