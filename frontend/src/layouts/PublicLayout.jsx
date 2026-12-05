import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

export default function PublicLayout({
  settings,
  language,
  onToggleLanguage,
  t,
  onOpenAdmin,
  children,
}) {
  return (
    <div>
      <Navbar
        academyName={settings?.academyName || 'ESWAR ARMY AND POLICE ACADEMY'}
        language={language}
        onToggleLanguage={onToggleLanguage}
        t={t}
        onOpenAdmin={onOpenAdmin}
      />
      <main>{children}</main>
      <Footer settings={settings} t={t} onOpenAdmin={onOpenAdmin} />
    </div>
  );
}
