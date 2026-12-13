import { store } from '../config/store.js';
import { dispatchCoachNotification } from '../services/notifications/coachNotificationService.js';

export async function getAdminNotifications(_req, res) {
  try {
    const notifications = await store.listCoachNotifications(60);
    const unreadCount = notifications.filter((n) => !n.read).length;
    return res.json({
      notifications,
      unreadCount,
    });
  } catch (err) {
    console.error('[Notifications] List failed:', err);
    return res.status(500).json({ error: 'Unable to load coach notifications.' });
  }
}

export async function markNotificationRead(req, res) {
  try {
    const updated = await store.markCoachNotificationRead(req.params.id);
    if (!updated) {
      return res.status(404).json({ error: 'Notification not found.' });
    }
    return res.json({ notification: updated });
  } catch (err) {
    console.error('[Notifications] Mark read failed:', err);
    return res.status(500).json({ error: 'Failed to update notification.' });
  }
}

export async function markAllNotificationsRead(_req, res) {
  try {
    await store.markAllCoachNotificationsRead();
    return res.json({ ok: true });
  } catch (err) {
    console.error('[Notifications] Mark all read failed:', err);
    return res.status(500).json({ error: 'Failed to mark notifications as read.' });
  }
}

export async function sendTestCoachNotification(_req, res) {
  try {
    const settings = await store.getSettings();
    const result = await dispatchCoachNotification(
      {
        _id: null,
        studentName: 'Test Candidate (Arjun K)',
        phone: '+91 98765 43210',
        course: 'Army',
        areaOrTown: 'Madurai',
        preferredLanguage: 'Tamil',
        source: 'Admin Test Alert',
        humanHandoffRequested: false,
        message: 'Sample test alert to verify instant Coach Eswaran notifications.',
      },
      settings,
      { isTest: true }
    );
    return res.json(result);
  } catch (err) {
    console.error('[Notifications] Test notification failed:', err);
    return res.status(500).json({ error: 'Failed to send test notification.' });
  }
}
