export const ENQUIRIES_COLLECTION = 'enquiries';

export const ALLOWED_COURSES = ['Police', 'Army', 'SSC', 'General'];
export const ALLOWED_STATUSES = ['New', 'Contacted', 'Follow-up', 'Admitted', 'Closed'];
export const ALLOWED_LANGUAGES = ['English', 'Tamil'];

export function buildEnquiryDocument(payload) {
  const now = new Date().toISOString();
  const doc = {
    studentName: String(payload.studentName || '').trim(),
    phone: String(payload.phone || '').trim(),
    course: ALLOWED_COURSES.includes(payload.course) ? payload.course : 'General',
    age: payload.age ?? null,
    areaOrTown: String(payload.areaOrTown || '').trim(),
    preferredLanguage: ALLOWED_LANGUAGES.includes(payload.preferredLanguage)
      ? payload.preferredLanguage
      : 'English',
    message: String(payload.message || '').trim(),
    consentGiven: Boolean(payload.consentGiven),
    status: ALLOWED_STATUSES.includes(payload.status) ? payload.status : 'New',
    notes: String(payload.notes || '').trim(),
    source: payload.source || 'Website Form',
    humanHandoffRequested: Boolean(payload.humanHandoffRequested),
    conversationId: payload.conversationId || null,
    createdAt: payload.createdAt || now,
    updatedAt: payload.updatedAt || now,
  };
  if (payload.clientRequestId) {
    doc.clientRequestId = String(payload.clientRequestId).trim();
  }
  return doc;
}
