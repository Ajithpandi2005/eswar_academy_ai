import { Globe, Lock } from 'lucide-react';

export default function Navbar({
  academyName,
  language,
  onToggleLanguage,
  t,
  onOpenAdmin,
}) {
  return (
    <header className="site-header">
      <div className="header-ribbon" aria-hidden="true" />
      <div className="container header-inner">
        <a href="#top" className="brand">
          <img
            src="/eswar-logo.png"
            alt="Eswar Army Academy Logo"
            width="48"
            height="48"
            className="academy-logo academy-logo-nav"
          />
          <span className="brand-text">
            <span className="brand-title">{academyName}</span>
            <span className="brand-subtitle">{t.brandSubtitle}</span>
          </span>
        </a>

        <nav className="nav-menu" aria-label="Main Navigation">
          <a href="#pillars" className="nav-link">
            {t.navPillars}
          </a>
          <a href="#courses" className="nav-link">
            {t.navCourses}
          </a>
          <a href="#location" className="nav-link">
            {t.navLocation}
          </a>
          <a href="#enquiry" className="nav-link">
            {t.navEnquiry}
          </a>
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="btn btn-nav-lang btn-sm"
            onClick={onToggleLanguage}
            aria-label={`Switch language to ${language === 'English' ? 'Tamil' : 'English'}`}
          >
            <Globe size={16} aria-hidden="true" />
            <span>{t.langSwitchLabel}</span>
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOpenAdmin}
          >
            <Lock size={15} aria-hidden="true" />
            <span>{t.navAdmin}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
