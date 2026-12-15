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
  const [syncStatus, setSyncStatus] = useState('live');
  const [newEnquiryIds, setNewEnquiryIds] = useState(() => new Set());

  const seenNotificationIdsRef = useRef(new Set());
  const initialNotifySyncDoneRef = useRef(false);
  const knownEnquiryIdsRef = useRef(new Set());
  const initialEnquirySyncDoneRef = useRef(false);
  const alertedEnquiryIdsRef = useRef(new Set());
  const enquiriesCursorRef = useRef(null);
  const filtersRef = useRef(null);
  const consecutivePollFailuresRef = useRef(0);

  const [filters, setFilters] = useState({
    course: 'All',
    status: 'All',
    search: '',
    handoff: false,
  });
  filtersRef.current = filters;

  const triggerEnquiryAlert = useCallback(
    (payload) => {
      const dedupeKey = payload?.enquiryId || payload?._id || payload?.id;
      if (dedupeKey && alertedEnquiryIdsRef.current.has(dedupeKey)) {
        return;
      }
      if (dedupeKey) {
        alertedEnquiryIdsRef.current.add(dedupeKey);
      }
      setLiveToast(payload);
      if (soundEnabled) {
        playCoachChime();
      }
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(
            `New ${payload.course || 'Academy'} Enquiry: ${payload.studentName}`,
            {
              body: `Phone: ${payload.phone} · ${payload.source}`,
              icon: '/eswar-logo.png',
            }
          );
        } catch {
          // Ignore notification creation failure on restricted contexts
        }
      }
    },
    [soundEnabled]
  );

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
        list.forEach((n) => {
          seenNotificationIdsRef.current.add(n.id);
          if (n.enquiryId) alertedEnquiryIdsRef.current.add(n.enquiryId);
        });
        initialNotifySyncDoneRef.current = true;
      } else {
        const newlyArrived = list.find(
          (n) => !n.read && !seenNotificationIdsRef.current.has(n.id)
        );
        list.forEach((n) => seenNotificationIdsRef.current.add(n.id));

        if (newlyArrived) {
          triggerEnquiryAlert(newlyArrived);
        }
      }

      setNotifications(list);
      setUnreadCount(unread);
    } catch (err) {
      if (err?.status === 401) {
        setAdminToken('');
        setAdmin(null);
      } else {
        setSyncStatus('reconnecting');
      }
    }
  }, [admin, triggerEnquiryAlert]);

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
      const loadedEnquiries = enqData.enquiries || [];
      setEnquiries(loadedEnquiries);
      loadedEnquiries.forEach((item) => {
        knownEnquiryIdsRef.current.add(item._id);
        if (!initialEnquirySyncDoneRef.current) {
          alertedEnquiryIdsRef.current.add(item._id);
        }
      });
      initialEnquirySyncDoneRef.current = true;
      enquiriesCursorRef.current = enqData.serverTime || new Date().toISOString();
      consecutivePollFailuresRef.current = 0;
      setSyncStatus(
        typeof document !== 'undefined' && document.visibilityState === 'hidden'
          ? 'paused'
          : 'live'
      );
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
      } else {
        setSyncStatus('reconnecting');
      }
    }
  }, [admin, filters, onVideosUpdated, onAnnouncementsUpdated, syncNotifications]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Incremental live enquiry + notification polling (5s active, pause when hidden, 12-15s backoff on failure)
  useEffect(() => {
    if (!admin) return undefined;
    let cancelled = false;
    let timerId = null;
    let pollInFlight = false;

    const scheduleNext = (delayMs) => {
      if (cancelled) return;
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = window.setTimeout(runPoll, delayMs);
    };

    const runPoll = async () => {
      if (cancelled || pollInFlight) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        setSyncStatus('paused');
        return;
      }

      pollInFlight = true;
      try {
        const cursor = enquiriesCursorRef.current;
        const activeFilters = filtersRef.current || filters;
        const enqData = await api.getAdminEnquiries(
          cursor ? { ...activeFilters, since: cursor } : activeFilters
        );
        if (cancelled) return;

        const updates = enqData?.enquiries || [];
        if (enqData?.summary) {
          setSummary(enqData.summary);
        }
        if (enqData?.serverTime) {
          enquiriesCursorRef.current = enqData.serverTime;
        }

        if (updates.length > 0) {
          const freshIds = [];
          let latestNewEnquiry = null;

          updates.forEach((item) => {
            const wasKnown = knownEnquiryIdsRef.current.has(item._id);
            knownEnquiryIdsRef.current.add(item._id);
            if (!wasKnown) {
              freshIds.push(item._id);
              if (!latestNewEnquiry && item.status === 'New') {
                latestNewEnquiry = item;
              }
            }
          });

          if (freshIds.length > 0) {
            setNewEnquiryIds((prev) => {
              const next = new Set(prev);
              freshIds.forEach((id) => next.add(id));
              return next;
            });
          }

          setEnquiries((prev) => {
            const byId = new Map();
            updates.forEach((item) => byId.set(item._id, item));
            prev.forEach((item) => {
              if (!byId.has(item._id)) byId.set(item._id, item);
            });
            const merged = Array.from(byId.values());
            merged.sort(
              (a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || '')
            );
            return merged;
          });

          if (latestNewEnquiry) {
            triggerEnquiryAlert({
              ...latestNewEnquiry,
              id: latestNewEnquiry._id,
              enquiryId: latestNewEnquiry._id,
            });
          }
        }

        await syncNotifications();
        if (cancelled) return;

        consecutivePollFailuresRef.current = 0;
        setSyncStatus('live');
        scheduleNext(5000);
      } catch (err) {
        if (cancelled) return;
        if (err?.status === 401) {
          setAdminToken('');
          setAdmin(null);
          return;
        }
        consecutivePollFailuresRef.current += 1;
        setSyncStatus('reconnecting');
        const backoffMs = consecutivePollFailuresRef.current >= 2 ? 15000 : 12000;
        scheduleNext(backoffMs);
      } finally {
        pollInFlight = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (timerId !== null) {
          window.clearTimeout(timerId);
          timerId = null;
        }
        setSyncStatus('paused');
      } else {
        if (consecutivePollFailuresRef.current === 0) {
          setSyncStatus('live');
        }
        runPoll();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    scheduleNext(5000);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [admin, filters, syncNotifications, triggerEnquiryAlert]);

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
    initialEnquirySyncDoneRef.current = false;
    seenNotificationIdsRef.current.clear();
    knownEnquiryIdsRef.current.clear();
    alertedEnquiryIdsRef.current.clear();
    enquiriesCursorRef.current = null;
    setNewEnquiryIds(new Set());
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

        <span
          className={`admin-sync-pill is-${syncStatus}`}
          role="status"
          aria-live="polite"
        >
          <span className="admin-sync-dot" aria-hidden="true" />
          <span>
            {syncStatus === 'reconnecting'
              ? 'Reconnecting...'
              : syncStatus === 'paused'
                ? 'Sync Paused'
                : 'Live Updates'}
          </span>
        </span>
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
          newEnquiryIds={newEnquiryIds}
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
