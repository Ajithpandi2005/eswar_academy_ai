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
    <div>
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
      <main>{children}</main>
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
