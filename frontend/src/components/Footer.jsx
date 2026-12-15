import { Award, Clock, Lock, MapPin, MessageCircle, Phone, ShieldCheck, User } from 'lucide-react';

export default function Footer({
  settings,
  language = 'English',
  t,
  currentView = 'public',
  onOpenAdmin,
  onOpenEnquiry,
  onOpenAboutCoach,
  onNavigateSection,
}) {
  const isTamil = language === 'Tamil';
  const academyName = settings?.academyName || 'ESWAR ARMY AND POLICE ACADEMY';
  const googleMapsUrl =
    settings?.googleMapsUrl || 'https://maps.app.goo.gl/K5pD86WKWCwFrZ2i6';
  const whatsappNumber = (settings?.whatsappNumber || '9940719961').replace(/\D/g, '');
  const phoneNumber = settings?.humanSupportContact || '8754881981';

  function handleSectionLink(e, href) {
    if (href === '#/enquiry') {
      e.preventDefault();
      onOpenEnquiry?.();
      return;
    }
    if (href === '#/about-coach') {
      e.preventDefault();
      onOpenAboutCoach?.();
      return;
    }
    if (currentView !== 'public' && onNavigateSection) {
      e.preventDefault();
      onNavigateSection(href);
    }
  }

  return (
    <footer className="site-footer">
      <div className="tricolour-hairline" aria-hidden="true" />
      <div className="container">
        <div className="footer-columns">
          {/* Column 1: Brand & Mission */}
          <div className="footer-col footer-col-brand">
            <div className="footer-brand-lockup">
              <img
                src="/eswar-logo.png"
                alt="Eswar Army Academy Logo"
                width="52"
                height="52"
                loading="lazy"
                className="academy-logo academy-logo-footer"
              />
              <div>
                <p className="footer-brand-title">{academyName}</p>
                <p className="footer-brand-subtitle">{t.brandSubtitle}</p>
              </div>
            </div>

            <blockquote className="footer-quote">{t.footerMotivationQuote}</blockquote>

            <div className="footer-social-row" aria-label={isTamil ? 'தொடர்பு இணைப்புகள்' : 'Academy Links'}>
              <a
                href={`https://wa.me/91${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-icon-link"
                aria-label="WhatsApp"
                title={`WhatsApp: ${whatsappNumber}`}
              >
                <MessageCircle size={17} aria-hidden="true" />
              </a>
              <a
                href={`tel:${phoneNumber}`}
                className="footer-icon-link"
                aria-label={isTamil ? 'தொலைபேசி' : 'Call Academy'}
                title={phoneNumber}
              >
                <Phone size={17} aria-hidden="true" />
              </a>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-icon-link"
                aria-label="Google Maps"
                title={isTamil ? 'வரைபடத்தில் பார்க்க' : 'View on Google Maps'}
              >
                <MapPin size={17} aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <nav className="footer-col" aria-label={isTamil ? 'விரைவு இணைப்புகள்' : 'Quick Links'}>
            <h3 className="footer-col-heading">{isTamil ? 'விரைவு இணைப்புகள்' : 'Quick Links'}</h3>
            <ul className="footer-link-list">
              <li>
                <a href="#courses" onClick={(e) => handleSectionLink(e, '#courses')}>
                  {t.navCourses}
                </a>
              </li>
              <li>
                <a href="#pillars" onClick={(e) => handleSectionLink(e, '#pillars')}>
                  {isTamil ? 'சிறப்பம்சங்கள்' : 'Why Choose Us'}
                </a>
              </li>
              <li>
                <a href="#facilities" onClick={(e) => handleSectionLink(e, '#facilities')}>
                  {isTamil ? 'பயிற்சி வசதிகள்' : 'Facilities & Gallery'}
                </a>
              </li>
              <li>
                <a href="#announcements" onClick={(e) => handleSectionLink(e, '#announcements')}>
                  {t.navAnnouncements}
                </a>
              </li>
              <li>
                <a href="#/about-coach" onClick={(e) => handleSectionLink(e, '#/about-coach')}>
                  {t.navAboutCoach}
                </a>
              </li>
              <li>
                <a href="#/enquiry" onClick={(e) => handleSectionLink(e, '#/enquiry')}>
                  {t.navEnquiry}
                </a>
              </li>
            </ul>
          </nav>

          {/* Column 3: Training Programmes & Timings */}
          <div className="footer-col">
            <h3 className="footer-col-heading">{t.coursesHeading}</h3>
            <ul className="footer-link-list">
              <li>
                <a href="#courses" onClick={(e) => handleSectionLink(e, '#courses')}>
                  {t.courseLabels?.Police || 'Police Training'}
                </a>
              </li>
              <li>
                <a href="#courses" onClick={(e) => handleSectionLink(e, '#courses')}>
                  {t.courseLabels?.Army || 'Army Training'}
                </a>
              </li>
              <li>
                <a href="#courses" onClick={(e) => handleSectionLink(e, '#courses')}>
                  {t.courseLabels?.SSC || 'SSC Coaching'}
                </a>
              </li>
            </ul>

            {settings?.openingHours && (
              <div className="footer-meta-item">
                <Clock size={15} aria-hidden="true" />
                <span>{settings.openingHours}</span>
              </div>
            )}

            <div className="footer-meta-item">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>{t.footerMotivationTitle}</span>
            </div>
          </div>

          {/* Column 4: Leadership & Contact */}
          <aside className="footer-col footer-coach-card" aria-label={t.footerCoachHeading}>
            <span className="section-eyebrow section-eyebrow-light">
              <Award size={13} aria-hidden="true" />
              <span>{t.footerCoachHeading}</span>
            </span>

            <div className="coach-header-row">
              <div className="coach-portrait-frame">
                <img
                  src="/coach-eswaran.jpg"
                  alt={t.footerCoachName}
                  width="76"
                  height="76"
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
                <Phone size={14} aria-hidden="true" />
                <span>{settings.humanSupportContact}</span>
              </div>
            )}

            <div className="footer-action-row">
              {onOpenAboutCoach && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={onOpenAboutCoach}
                >
                  <User size={14} aria-hidden="true" />
                  <span>{t.footerViewCoach}</span>
                </button>
              )}
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <MapPin size={14} aria-hidden="true" />
                <span>Google Maps</span>
              </a>
            </div>
          </aside>
        </div>

        <div className="footer-bottom-bar">
          <small className="footer-copyright">{t.footerRights}</small>
          <button
            type="button"
            className="footer-admin-link"
            onClick={onOpenAdmin}
          >
            <Lock size={13} aria-hidden="true" />
            <span>{t.navAdmin}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
