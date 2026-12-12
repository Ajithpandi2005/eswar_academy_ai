import { Component, useEffect, useState } from 'react';
import HomePage from './pages/HomePage.jsx';
import EnquiryPage from './pages/EnquiryPage.jsx';
import AboutCoachPage from './pages/AboutCoachPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import { api } from './services/api.js';
import { TRANSLATIONS } from './i18n/translations.js';

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('[App ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main
          style={{
            minBlockSize: '100dvh',
            display: 'grid',
            placeItems: 'center',
            padding: '1.5rem',
            textAlign: 'center',
            background: '#0f1c2e',
            color: '#f8fafc',
          }}
        >
          <div style={{ maxInlineSize: '420px' }}>
            <img
              src="/eswar-logo.png"
              alt="ESWAR ARMY AND POLICE ACADEMY"
              width="72"
              height="72"
              style={{ marginInline: 'auto', marginBlockEnd: '1rem', borderRadius: '50%' }}
            />
            <h1 style={{ fontSize: '1.35rem', marginBottom: '0.5rem' }}>
              ESWAR ARMY AND POLICE ACADEMY
            </h1>
            <p style={{ color: '#cbd5e1', marginBottom: '1.25rem' }}>
              Something refreshed unexpectedly. Tap below to reload cleanly.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload Page
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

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

function resolveViewFromLocation() {
  const { pathname, hash } = window.location;
  if (pathname.startsWith('/admin') || hash === '#/admin') {
    return 'admin';
  }
  if (pathname.startsWith('/about-coach') || hash === '#/about-coach' || hash === '#about-coach') {
    return 'about-coach';
  }
  if (pathname.startsWith('/enquiry') || hash === '#/enquiry' || hash === '#enquiry') {
    return 'enquiry';
  }
  return 'public';
}

export default function App() {
  const [view, setView] = useState(resolveViewFromLocation);
  const [selectedFormCourse, setSelectedFormCourse] = useState('Police');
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
    const onPopState = () => setView(resolveViewFromLocation());
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  function navigateTo(nextView, options = {}) {
    const { hash = '#top', course } = options;
    if (course) {
      setSelectedFormCourse(course);
    }
    setView(nextView);

    if (nextView === 'admin') {
      window.history.pushState({}, '', '#/admin');
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    if (nextView === 'enquiry') {
      window.history.pushState({}, '', '#/enquiry');
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    if (nextView === 'about-coach') {
      window.history.pushState({}, '', '#/about-coach');
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    window.history.pushState({}, '', hash || '#top');
    requestAnimationFrame(() => {
      if (hash && hash !== '#top') {
        const target = document.querySelector(hash);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  const t = TRANSLATIONS[language] || TRANSLATIONS.English;

  if (view === 'admin') {
    return (
      <AppErrorBoundary>
        <AdminPage
          settings={settings}
          onSettingsUpdated={setSettings}
          onVideosUpdated={setVideos}
          onAnnouncementsUpdated={setAnnouncements}
          onBackToSite={() => navigateTo('public')}
        />
      </AppErrorBoundary>
    );
  }

  if (view === 'about-coach') {
    return (
      <AppErrorBoundary>
        <AboutCoachPage
          settings={settings}
          language={language}
          onToggleLanguage={() =>
            setLanguage((prev) => (prev === 'English' ? 'Tamil' : 'English'))
          }
          t={t}
          onOpenAdmin={() => navigateTo('admin')}
          onBackToSite={() => navigateTo('public', { hash: '#top' })}
          onNavigateSection={(sectionHash) => navigateTo('public', { hash: sectionHash })}
          onOpenEnquiry={(course) => navigateTo('enquiry', { course })}
          onOpenAboutCoach={() => navigateTo('about-coach')}
        />
      </AppErrorBoundary>
    );
  }

  if (view === 'enquiry') {
    return (
      <AppErrorBoundary>
        <EnquiryPage
          settings={settings}
          language={language}
          onToggleLanguage={() =>
            setLanguage((prev) => (prev === 'English' ? 'Tamil' : 'English'))
          }
          t={t}
          selectedFormCourse={selectedFormCourse}
          onOpenAdmin={() => navigateTo('admin')}
          onBackToSite={() => navigateTo('public', { hash: '#top' })}
          onNavigateSection={(sectionHash) => navigateTo('public', { hash: sectionHash })}
          onOpenEnquiry={(course) => navigateTo('enquiry', { course })}
          onOpenAboutCoach={() => navigateTo('about-coach')}
        />
      </AppErrorBoundary>
    );
  }

  return (
    <AppErrorBoundary>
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
        onOpenEnquiry={(course) => navigateTo('enquiry', { course })}
        onOpenAboutCoach={() => navigateTo('about-coach')}
      />
    </AppErrorBoundary>
  );
}
