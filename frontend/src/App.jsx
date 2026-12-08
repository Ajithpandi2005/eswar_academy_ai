import { useEffect, useState } from 'react';
import HomePage from './pages/HomePage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import { api } from './services/api.js';
import { TRANSLATIONS } from './i18n/translations.js';

const FALLBACK_SETTINGS = {
  academyName: 'ESWAR ARMY AND POLICE ACADEMY',
  googleMapsUrl: 'https://maps.app.goo.gl/K5pD86WKWCwFrZ2i6',
  address: '',
  landmark: '',
  openingHours: '',
  whatsappNumber: '',
  humanSupportContact: '',
  admissionProcess: '',
  chatbotEnabled: true,
  courses: { Police: {}, Army: {}, SSC: {} },
  faqs: [],
};

function isAdminPath() {
  return (
    window.location.pathname.startsWith('/admin') ||
    window.location.hash === '#/admin'
  );
}

export default function App() {
  const [view, setView] = useState(isAdminPath() ? 'admin' : 'public');
  const [language, setLanguage] = useState('English');
  const [settings, setSettings] = useState(FALLBACK_SETTINGS);
  const [videos, setVideos] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    document.documentElement.lang = language === 'Tamil' ? 'ta' : 'en';
  }, [language]);

  useEffect(() => {
    api
      .getSettings()
      .then((res) => {
        if (res?.settings) setSettings(res.settings);
      })
      .catch(() => {});

    api
      .getVideos()
      .then((res) => {
        if (Array.isArray(res?.videos)) setVideos(res.videos);
      })
      .catch(() => {});

    api
      .getAnnouncements()
      .then((res) => {
        if (Array.isArray(res?.announcements)) setAnnouncements(res.announcements);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onPopState = () => setView(isAdminPath() ? 'admin' : 'public');
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  function navigateTo(nextView) {
    setView(nextView);
    const nextUrl = nextView === 'admin' ? '#/admin' : '#top';
    window.history.pushState({}, '', nextUrl);
  }

  const t = TRANSLATIONS[language] || TRANSLATIONS.English;

  if (view === 'admin') {
    return (
      <AdminPage
        settings={settings}
        onSettingsUpdated={setSettings}
        onVideosUpdated={setVideos}
        onAnnouncementsUpdated={setAnnouncements}
        onBackToSite={() => navigateTo('public')}
      />
    );
  }

  return (
    <HomePage
      settings={settings}
      videos={videos}
      announcements={announcements}
      language={language}
      onToggleLanguage={() =>
        setLanguage((prev) => (prev === 'English' ? 'Tamil' : 'English'))
      }
      t={t}
      onOpenAdmin={() => navigateTo('admin')}
    />
  );
}
