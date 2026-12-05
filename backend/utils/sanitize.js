/**
 * Input sanitization and validation helpers for enquiry and settings payloads.
 */

export function cleanString(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLength);
}

export function cleanPhone(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  // Allow leading + and digits, spaces, hyphens
  const sanitized = trimmed.replace(/[^\d+\-\s()]/g, '').slice(0, 24);
  return sanitized;
}

export function isValidCourse(course) {
  return ['Police', 'Army', 'SSC', 'General'].includes(course);
}

export function isValidStatus(status) {
  return ['New', 'Contacted', 'Follow-up', 'Admitted', 'Closed'].includes(status);
}

export function isValidLanguage(language) {
  return ['English', 'Tamil'].includes(language);
}

export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
