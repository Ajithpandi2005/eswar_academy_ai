import { useCallback, useEffect, useState } from 'react';
import { LayoutDashboard, Megaphone, Users, Settings, Video } from 'lucide-react';
import AdminLogin from '../components/AdminLogin.jsx';
import AdminLayout from '../layouts/AdminLayout.jsx';
import AdminOverview from '../components/AdminOverview.jsx';
import AdminEnquiries from '../components/AdminEnquiries.jsx';
import AdminSettings from '../components/AdminSettings.jsx';
import AdminVideos from '../components/AdminVideos.jsx';
import AdminAnnouncements from '../components/AdminAnnouncements.jsx';
import { api, getAdminToken, setAdminToken } from '../services/api.js';

export default function AdminPage({
  settings,
  onSettingsUpdated,
  onVideosUpdated,
  onAnnouncementsUpdated,
  onBackToSite,
}) {
  const [admin, setAdmin] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [enquiries, setEnquiries] = useState([]);
  const [summary, setSummary] = useState(null);
  const [whatsappStatus, setWhatsappStatus] = useState(null);
  const [videos, setVideos] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [filters, setFilters] = useState({
    course: 'All',
    status: 'All',
    search: '',
    handoff: false,
  });

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    api
      .verifyAdmin()
      .then((res) => {
        if (res?.authenticated && res.admin) {
          setAdmin(res.admin);
        } else {
          setAdminToken('');
        }
      })
      .catch(() => setAdminToken(''))
      .finally(() => setCheckingAuth(false));
  }, []);

  const loadDashboardData = useCallback(async () => {
    if (!admin) return;
    try {
      const [enqData, waData, vidData, annData] = await Promise.all([
        api.getAdminEnquiries(filters),
        api.getWhatsAppStatus(),
        api.getAdminVideos(),
        api.getAdminAnnouncements(),
      ]);
      setEnquiries(enqData.enquiries || []);
      setSummary(enqData.summary || null);
      setWhatsappStatus(waData);
      const nextVideos = vidData?.videos || [];
      setVideos(nextVideos);
      onVideosUpdated?.(nextVideos.filter((v) => v.status === 'ready'));
      const nextAnnouncements = annData?.announcements || [];
      setAnnouncements(nextAnnouncements);
      onAnnouncementsUpdated?.(nextAnnouncements.filter((a) => a.isActive !== false));
    } catch (err) {
      if (err.status === 401) {
        setAdminToken('');
        setAdmin(null);
      }
    }
  }, [admin, filters, onVideosUpdated, onAnnouncementsUpdated]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  async function handleToggleChatbot() {
    if (!settings) return;
    const res = await api.updateSettings({
      ...settings,
      chatbotEnabled: !settings.chatbotEnabled,
    });
    onSettingsUpdated(res.settings);
  }

  function handleLogout() {
    setAdminToken('');
    setAdmin(null);
  }

  if (checkingAuth) {
    return (
      <div style={{ minBlockSize: '100dvh', display: 'grid', placeItems: 'center' }}>
        <p>Checking admin session...</p>
      </div>
    );
  }

  if (!admin) {
    return <AdminLogin onSuccess={setAdmin} onBackToSite={onBackToSite} />;
  }

  return (
    <AdminLayout admin={admin} onLogout={handleLogout} onBackToSite={onBackToSite}>
      <div className="admin-tabs" role="tablist" aria-label="Admin sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          className="tab-btn"
          onClick={() => setActiveTab('overview')}
        >
          <LayoutDashboard size={17} aria-hidden="true" />
          <span>Overview</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'enquiries'}
          className="tab-btn"
          onClick={() => setActiveTab('enquiries')}
        >
          <Users size={17} aria-hidden="true" />
          <span>Enquiries ({summary?.total ?? enquiries.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'settings'}
          className="tab-btn"
          onClick={() => setActiveTab('settings')}
        >
          <Settings size={17} aria-hidden="true" />
          <span>Academy Info &amp; FAQs</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'announcements'}
          className="tab-btn"
          onClick={() => setActiveTab('announcements')}
        >
          <Megaphone size={17} aria-hidden="true" />
          <span>Announcements ({announcements.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'videos'}
          className="tab-btn"
          onClick={() => setActiveTab('videos')}
        >
          <Video size={17} aria-hidden="true" />
          <span>Videos ({videos.filter((v) => v.status === 'ready').length})</span>
        </button>
      </div>

      {activeTab === 'overview' && (
        <AdminOverview
          summary={summary}
          settings={settings}
          whatsappStatus={whatsappStatus}
          onToggleChatbot={handleToggleChatbot}
          onFilterHandoff={() => {
            setFilters((prev) => ({ ...prev, handoff: true }));
            setActiveTab('enquiries');
          }}
        />
      )}

      {activeTab === 'enquiries' && (
        <AdminEnquiries
          enquiries={enquiries}
          filters={filters}
          onChangeFilters={setFilters}
          onRefresh={loadDashboardData}
        />
      )}

      {activeTab === 'settings' && (
        <AdminSettings settings={settings} onSaved={onSettingsUpdated} />
      )}

      {activeTab === 'announcements' && (
        <AdminAnnouncements
          announcements={announcements}
          onRefresh={loadDashboardData}
        />
      )}

      {activeTab === 'videos' && (
        <AdminVideos videos={videos} onRefresh={loadDashboardData} />
      )}
    </AdminLayout>
  );
}
