import { cleanString } from '../utils/sanitize.js';

export const ANNOUNCEMENTS_COLLECTION = 'academy_announcements';

export const ANNOUNCEMENT_CATEGORIES = ['discount', 'vacancy', 'notice'];

export const MAX_IMAGE_DATA_LENGTH = 700 * 1024; // ~500 KB compressed raster image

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

export function sanitizeImageUrl(rawImage = '') {
  const trimmed = String(rawImage || '').trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('data:image/')) {
    const match = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
      trimmed
    );
    if (!match || trimmed.length > MAX_IMAGE_DATA_LENGTH) {
      return null;
    }
    return trimmed;
  }

  const httpUrl = sanitizeHttpUrl(trimmed);
  return httpUrl || null;
}

export function buildAnnouncementDocument(data = {}) {
  const now = new Date().toISOString();
  const category = ANNOUNCEMENT_CATEGORIES.includes(data.category)
    ? data.category
    : 'notice';
  const safeImage = sanitizeImageUrl(data.imageUrl);

  return {
    category,
    course: cleanString(data.course || 'All', 40) || 'All',
    title: cleanString(data.title, 180),
    badgeText: cleanString(data.badgeText || '', 80),
    details: cleanString(data.details || '', 1200),
    validUntil: cleanString(data.validUntil || '', 80),
    linkUrl: sanitizeHttpUrl(data.linkUrl),
    imageUrl: typeof safeImage === 'string' ? safeImage : '',
    isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
    pinned: Boolean(data.pinned),
    createdAt: data.createdAt || now,
    updatedAt: now,
  };
}
