import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

export default function PublicLayout({
  settings,
  language,
  onToggleLanguage,
  t,
  currentView = 'public',
  onOpenAdmin,
  onOpenEnquiry,
  onOpenAboutCoach,
  onNavigateSection,
  children,
}) {
  return (
    <div className="public-site-shell">
      <div className="site-bg-fixed" aria-hidden="true">
        <picture className="site-bg-picture">
          <source
            media="(max-width: 767px)"
            srcSet="/assets/bg-site-mobile.webp"
            type="image/webp"
          />
          <source
            media="(max-width: 767px)"
            srcSet="/assets/bg-site-mobile.jpg"
            type="image/jpeg"
          />
          <source srcSet="/assets/bg-site.webp" type="image/webp" />
          <img
            src="/assets/bg-site.jpg"
            alt=""
            width="1920"
            height="1080"
            decoding="async"
            fetchPriority="low"
            className="site-bg-photo"
          />
        </picture>
        <div className="site-bg-overlay" />
      </div>
      <Navbar
        academyName={settings?.academyName || 'ESWAR ARMY AND POLICE ACADEMY'}
        language={language}
        onToggleLanguage={onToggleLanguage}
        t={t}
        currentView={currentView}
        onOpenAdmin={onOpenAdmin}
        onOpenEnquiry={onOpenEnquiry}
        onOpenAboutCoach={onOpenAboutCoach}
        onNavigateSection={onNavigateSection}
      />
      <main className="public-main-stage">{children}</main>
      <Footer
        settings={settings}
        language={language}
        t={t}
        currentView={currentView}
        onOpenAdmin={onOpenAdmin}
        onOpenEnquiry={onOpenEnquiry}
        onOpenAboutCoach={onOpenAboutCoach}
        onNavigateSection={onNavigateSection}
      />
    </div>
  );
}
