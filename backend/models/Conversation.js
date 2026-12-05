export const CONVERSATIONS_COLLECTION = 'conversations';
export const PROCESSED_MESSAGES_COLLECTION = 'processed_messages';

export function buildConversationDocument(sessionId, payload = {}) {
  const now = new Date().toISOString();
  return {
    sessionId,
    channel: payload.channel || 'web',
    language: payload.language || 'English',
    selectedCourse: payload.selectedCourse ?? null,
    humanHandoffRequested: Boolean(payload.humanHandoffRequested),
    enquiryId: payload.enquiryId ?? null,
    draftEnquiry: payload.draftEnquiry || {
      step: 'idle',
      course: '',
      studentName: '',
      phone: '',
      areaOrTown: '',
      age: null,
      message: '',
    },
    messages: Array.isArray(payload.messages) ? payload.messages : [],
    createdAt: payload.createdAt || now,
    updatedAt: payload.updatedAt || now,
  };
}
