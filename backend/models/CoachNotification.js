export const COACH_NOTIFICATIONS_COLLECTION = 'coach_notifications';

export function buildCoachNotificationDocument(payload = {}) {
  const now = new Date().toISOString();
  return {
    type: payload.type === 'test' ? 'test' : 'enquiry',
    enquiryId: payload.enquiryId || null,
    studentName: String(payload.studentName || '').trim(),
    phone: String(payload.phone || '').trim(),
    course: String(payload.course || 'General').trim() || 'General',
    areaOrTown: String(payload.areaOrTown || '').trim(),
    preferredLanguage: String(payload.preferredLanguage || 'English').trim(),
    source: String(payload.source || 'Website Form').trim(),
    message: String(payload.message || '').trim(),
    humanHandoffRequested: Boolean(payload.humanHandoffRequested),
    deliveryChannels: Array.isArray(payload.deliveryChannels) ? payload.deliveryChannels : ['admin_portal'],
    read: Boolean(payload.read),
    createdAt: payload.createdAt || now,
    updatedAt: now,
  };
}
