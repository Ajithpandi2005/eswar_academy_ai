import { cleanString } from '../utils/sanitize.js';

export const ANNOUNCEMENTS_COLLECTION = 'academy_announcements';

export const ANNOUNCEMENT_CATEGORIES = ['discount', 'vacancy', 'notice'];

export function sanitizeHttpUrl(rawUrl = '') {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed.slice(0, 600);
    }
  } catch {
    return '';
  }
  return '';
}

export function buildAnnouncementDocument(data = {}) {
  const now = new Date().toISOString();
  const category = ANNOUNCEMENT_CATEGORIES.includes(data.category)
    ? data.category
    : 'notice';

  return {
    category,
    course: cleanString(data.course || 'All', 40) || 'All',
    title: cleanString(data.title, 180),
    badgeText: cleanString(data.badgeText || '', 80),
    details: cleanString(data.details || '', 1200),
    validUntil: cleanString(data.validUntil || '', 80),
    linkUrl: sanitizeHttpUrl(data.linkUrl),
    isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
    pinned: Boolean(data.pinned),
    createdAt: data.createdAt || now,
    updatedAt: now,
  };
}
