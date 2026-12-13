import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, LayoutDashboard, Megaphone, Phone, Users, Settings, Video, X } from 'lucide-react';
import AdminLogin from '../components/AdminLogin.jsx';
import AdminLayout from '../layouts/AdminLayout.jsx';
import AdminOverview from '../components/AdminOverview.jsx';
import AdminEnquiries from '../components/AdminEnquiries.jsx';
import AdminSettings from '../components/AdminSettings.jsx';
import AdminVideos from '../components/AdminVideos.jsx';
import AdminAnnouncements from '../components/AdminAnnouncements.jsx';
import AdminNotifications from '../components/AdminNotifications.jsx';
import { api, getAdminToken, setAdminToken } from '../services/api.js';

function playCoachChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880]; // crisp two-tone chime
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.34);
    });
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

export default function AdminPage({
  settings,
  onSettingsUpdated,
  onVideosUpdated,
  onAnnouncementsUpdated,
  onBackToSite,
}) {
  const [admin, setAdmin] = useState(null);
  const [adminSettings, setAdminSettings] = useState(settings);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [enquiries, setEnquiries] = useState([]);
  const [summary, setSummary] = useState(null);
  const [whatsappStatus, setWhatsappStatus] = useState(null);
  const [videos, setVideos] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [liveToast, setLiveToast] = useState(null);

  const seenNotificationIdsRef = useRef(new Set());
  const initialNotifySyncDoneRef = useRef(false);

  const [filters, setFilters] = useState({
    course: 'All',
    status: 'All',
    search: '',
    handoff: false,
  });

  useEffect(() => {
    setAdminSettings((prev) => prev || settings);
  }, [settings]);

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

  const syncNotifications = useCallback(async () => {
    if (!admin) return;
    try {
      const notifData = await api.getAdminNotifications();
      const list = notifData?.notifications || [];
      const unread = notifData?.unreadCount ?? list.filter((n) => !n.read).length;

      if (!initialNotifySyncDoneRef.current) {
        list.forEach((n) => seenNotificationIdsRef.current.add(n.id));
        initialNotifySyncDoneRef.current = true;
      } else {
        const newlyArrived = list.find(
          (n) => !n.read && !seenNotificationIdsRef.current.has(n.id)
        );
        list.forEach((n) => seenNotificationIdsRef.current.add(n.id));

        if (newlyArrived) {
          setLiveToast(newlyArrived);
          if (soundEnabled) {
            playCoachChime();
          }
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification(
                `New ${newlyArrived.course || 'Academy'} Enquiry: ${newlyArrived.studentName}`,
                {
                  body: `Phone: ${newlyArrived.phone} · ${newlyArrived.source}`,
                  icon: '/eswar-logo.png',
                }
              );
            } catch {
              // Ignore notification creation failure on restricted contexts
            }
          }
        }
      }

      setNotifications(list);
      setUnreadCount(unread);
    } catch {
      // Ignore silent polling errors
    }
  }, [admin, soundEnabled]);

  const loadDashboardData = useCallback(async () => {
    if (!admin) return;
    try {
      const [enqData, waData, vidData, annData, admSetData] = await Promise.all([
        api.getAdminEnquiries(filters),
        api.getWhatsAppStatus(),
        api.getAdminVideos(),
        api.getAdminAnnouncements(),
        api.getAdminSettings().catch(() => null),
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
      if (admSetData?.settings) {
        setAdminSettings(admSetData.settings);
      }
      await syncNotifications();
    } catch (err) {
      if (err.status === 401) {
        setAdminToken('');
        setAdmin(null);
      }
    }
  }, [admin, filters, onVideosUpdated, onAnnouncementsUpdated, syncNotifications]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Poll incoming Coach Enquiry notifications every 15s while Admin Dashboard is open
  useEffect(() => {
    if (!admin) return undefined;
    const timer = window.setInterval(() => {
      syncNotifications();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [admin, syncNotifications]);

  async function handleToggleChatbot() {
    const baseSettings = adminSettings || settings;
    if (!baseSettings) return;
    const res = await api.updateSettings({
      ...baseSettings,
      chatbotEnabled: !baseSettings.chatbotEnabled,
    });
    setAdminSettings(res.settings);
    onSettingsUpdated(res.settings);
  }

  function handleLogout() {
    setAdminToken('');
    setAdmin(null);
    initialNotifySyncDoneRef.current = false;
    seenNotificationIdsRef.current.clear();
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
    <AdminLayout
      admin={admin}
      unreadCount={unreadCount}
      soundEnabled={soundEnabled}
      onToggleSound={() => setSoundEnabled((prev) => !prev)}
      onOpenNotifications={() => setActiveTab('notifications')}
      onLogout={handleLogout}
      onBackToSite={onBackToSite}
    >
      {liveToast && (
        <div className="coach-notify-toast" role="alert">
          <div className="coach-notify-toast-main">
            <Bell size={20} aria-hidden="true" />
            <div>
              <strong>
                New {liveToast.course || 'Student'} Enquiry: {liveToast.studentName}
              </strong>
              <span>
                Phone: {liveToast.phone} · Source: {liveToast.source}
                {liveToast.areaOrTown ? ` · ${liveToast.areaOrTown}` : ''}
              </span>
            </div>
          </div>
          <div className="coach-notify-toast-actions">
            {liveToast.phone && (
              <a href={`tel:${liveToast.phone}`} className="btn btn-primary btn-sm">
                <Phone size={14} aria-hidden="true" />
                <span>Call</span>
              </a>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setLiveToast(null);
                setActiveTab('notifications');
              }}
            >
              View Alerts
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Dismiss alert"
              onClick={() => setLiveToast(null)}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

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
          aria-selected={activeTab === 'notifications'}
          className="tab-btn"
          onClick={() => setActiveTab('notifications')}
        >
          <Bell size={17} aria-hidden="true" />
          <span>Coach Alerts ({unreadCount > 0 ? `${unreadCount} New` : notifications.length})</span>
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
          settings={adminSettings || settings}
          whatsappStatus={whatsappStatus}
          onToggleChatbot={handleToggleChatbot}
          onFilterHandoff={() => {
            setFilters((prev) => ({ ...prev, handoff: true }));
            setActiveTab('enquiries');
          }}
        />
      )}

      {activeTab === 'notifications' && (
        <AdminNotifications
          notifications={notifications}
          unreadCount={unreadCount}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((prev) => !prev)}
          onRefresh={loadDashboardData}
          onOpenEnquiriesTab={() => setActiveTab('enquiries')}
          onOpenSettingsTab={() => setActiveTab('settings')}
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
        <AdminSettings
          settings={adminSettings || settings}
          onSaved={(saved) => {
            setAdminSettings(saved);
            onSettingsUpdated(saved);
          }}
        />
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
