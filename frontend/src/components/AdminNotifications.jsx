import { useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  ExternalLink,
  MapPin,
  Phone,
  Send,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { api } from '../services/api.js';

export default function AdminNotifications({
  notifications = [],
  unreadCount = 0,
  soundEnabled,
  onToggleSound,
  onRefresh,
  onOpenEnquiriesTab,
  onOpenSettingsTab,
}) {
  const [testing, setTesting] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [permState, setPermState] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  async function handleEnableBrowserAlerts() {
    if (typeof Notification === 'undefined') {
      setFeedback({ type: 'error', text: 'This browser does not support system push notifications.' });
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setPermState(result);
      if (result === 'granted') {
        setFeedback({
          type: 'success',
          text: 'Browser push alerts enabled! Coach will get instant popups whenever Admin Dashboard is open.',
        });
        new Notification('ESWAR ACADEMY Alerts Active', {
          body: 'You will now receive instant notifications for every new student enquiry.',
          icon: '/eswar-logo.png',
        });
      } else {
        setFeedback({
          type: 'error',
          text: 'Notification permission was blocked. Enable notifications in your browser site settings.',
        });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Could not request notification permission.' });
    }
  }

  async function handleSendTest() {
    setTesting(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.sendTestNotification();
      const channels = (res?.deliveryChannels || ['admin_portal']).join(', ');
      const warn = res?.deliveryErrors?.length ? ` (Notes: ${res.deliveryErrors.join('; ')})` : '';
      setFeedback({
        type: 'success',
        text: `Test notification dispatched via: ${channels}.${warn}`,
      });
      await onRefresh?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to send test notification.' });
    } finally {
      setTesting(false);
    }
  }

  async function handleMarkRead(id) {
    try {
      await api.markNotificationRead(id);
      await onRefresh?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleMarkAllRead() {
    setMarkingAll(true);
    try {
      await api.markAllNotificationsRead();
      await onRefresh?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="admin-overview-stack">
      <div className="panel-card">
        <div className="notify-header-bar">
          <div>
            <h3 style={{ margin: '0 0 0.25rem', color: 'var(--navy)' }}>
              Instant Coach Enquiry Notifications ({unreadCount} Unread)
            </h3>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Automatic real-time alerts every time a student submits the Enquiry Form, finishes an AI Chat enquiry, or sends a WhatsApp enquiry.
            </p>
          </div>

          <div className="notify-toolbar-actions">
            <button
              type="button"
              className={`btn btn-sm ${permState === 'granted' ? 'btn-olive' : 'btn-primary'}`}
              onClick={handleEnableBrowserAlerts}
              disabled={permState === 'unsupported'}
            >
              <BellRing size={15} aria-hidden="true" />
              <span>
                {permState === 'granted'
                  ? 'Browser Alerts Enabled'
                  : permState === 'denied'
                    ? 'Alerts Blocked in Browser'
                    : 'Enable Phone / Desktop Alerts'}
              </span>
            </button>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onToggleSound}
            >
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              <span>{soundEnabled ? 'Sound On' : 'Sound Muted'}</span>
            </button>

            <button
              type="button"
              className="btn btn-crimson btn-sm"
              onClick={handleSendTest}
              disabled={testing}
            >
              <Send size={15} aria-hidden="true" />
              <span>{testing ? 'Sending...' : 'Send Test Alert'}</span>
            </button>

            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleMarkAllRead}
                disabled={markingAll}
              >
                <CheckCheck size={15} aria-hidden="true" />
                <span>{markingAll ? 'Marking...' : 'Mark All Read'}</span>
              </button>
            )}
          </div>
        </div>

        {feedback.text && (
          <div
            role="status"
            className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}
            style={{ marginBlockStart: '1rem', marginBlockEnd: 0 }}
          >
            {feedback.text}
          </div>
        )}

        <div className="notify-setup-tip">
          <Smartphone size={18} aria-hidden="true" />
          <div>
            <strong>Want instant push notifications on Coach&apos;s Phone even when browser is closed?</strong>{' '}
            <span>
              Install the free <b>ntfy</b> app on Android/iPhone, subscribe to your private topic, and save that topic (plus optional WhatsApp or Webhook URL) inside{' '}
              <button type="button" className="link-action-btn" onClick={onOpenSettingsTab}>
                Academy Info &amp; FAQs → Coach Notifications Setup
              </button>
              .
            </span>
          </div>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="panel-card">
          <div className="video-empty-box">
            No enquiry notifications recorded yet. Click &quot;Send Test Alert&quot; above or submit an enquiry to see instant alerts appear here!
          </div>
        </div>
      ) : (
        <div className="notify-list">
          {notifications.map((n) => (
            <article
              key={n.id}
              className={`panel-card notify-card ${!n.read ? 'notify-unread' : ''}`}
            >
              <div className="notify-card-top">
                <div className="notify-card-title-group">
                  {!n.read ? (
                    <span className="status-badge" style={{ background: 'var(--color-gold)', color: 'var(--color-primary-dark)' }}>
                      <Bell size={12} aria-hidden="true" />
                      NEW
                    </span>
                  ) : (
                    <span className="status-badge status-Closed">Read</span>
                  )}
                  <strong style={{ fontSize: '1.06rem', color: 'var(--navy)' }}>
                    {n.studentName || 'Unnamed Student'}
                  </strong>
                  <span className="ann-meta-chip">{n.course || 'General'}</span>
                  <span className="ann-meta-chip">{n.source || 'Website Form'}</span>
                  {n.humanHandoffRequested && (
                    <span className="handoff-badge">Staff Callback Requested</span>
                  )}
                </div>

                <small style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                  {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                </small>
              </div>

              <div className="notify-meta-row">
                {n.phone && (
                  <a href={`tel:${n.phone}`} className="btn btn-primary btn-sm">
                    <Phone size={14} aria-hidden="true" />
                    <span>Call {n.phone}</span>
                  </a>
                )}

                {n.areaOrTown && (
                  <span className="ann-meta-chip">
                    <MapPin size={13} aria-hidden="true" />
                    <span>{n.areaOrTown}</span>
                  </span>
                )}

                <span className="ann-meta-chip">Lang: {n.preferredLanguage || 'English'}</span>
              </div>

              {n.message && (
                <p style={{ margin: '0.2rem 0', fontSize: '0.92rem', color: 'var(--text)' }}>
                  {n.message}
                </p>
              )}

              <div className="notify-card-footer">
                <div className="notify-channels-row">
                  <small style={{ color: 'var(--text-muted)', fontWeight: 700 }}>Sent via:</small>
                  {(n.deliveryChannels || ['admin_portal']).map((ch) => (
                    <span key={ch} className="notify-channel-pill">
                      {ch}
                    </span>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {!n.read && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleMarkRead(n.id)}
                    >
                      <Check size={14} aria-hidden="true" />
                      <span>Mark Read</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      if (!n.read) handleMarkRead(n.id);
                      onOpenEnquiriesTab?.();
                    }}
                  >
                    <ExternalLink size={14} aria-hidden="true" />
                    <span>Open Enquiries CRM</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
