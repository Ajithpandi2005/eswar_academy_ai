import { store } from '../config/store.js';
import { cleanString } from '../utils/sanitize.js';
import {
  ANNOUNCEMENT_CATEGORIES,
  sanitizeHttpUrl,
  sanitizeImageUrl,
} from '../models/Announcement.js';

export async function getPublicAnnouncements(req, res) {
  try {
    const category = String(req.query.category || '').trim();
    const announcements = await store.listAnnouncements({
      activeOnly: true,
      category: ANNOUNCEMENT_CATEGORIES.includes(category) ? category : '',
    });
    return res.json({ announcements });
  } catch (err) {
    console.error('[Announcements] Public list failed:', err);
    return res.status(500).json({ error: 'Unable to load announcements.' });
  }
}

export async function getAdminAnnouncements(_req, res) {
  try {
    const announcements = await store.listAnnouncements({ activeOnly: false });
    return res.json({ announcements });
  } catch (err) {
    console.error('[Announcements] Admin list failed:', err);
    return res.status(500).json({ error: 'Unable to load announcements.' });
  }
}

export async function createAdminAnnouncement(req, res) {
  try {
    const body = req.body || {};
    const title = cleanString(body.title, 180);
    if (!title) {
      return res.status(400).json({ error: 'Please enter an announcement headline/title.' });
    }

    const category = ANNOUNCEMENT_CATEGORIES.includes(body.category)
      ? body.category
      : 'notice';

    if (body.linkUrl && String(body.linkUrl).trim() && !sanitizeHttpUrl(body.linkUrl)) {
      return res.status(400).json({ error: 'Please enter a valid http/https notification link.' });
    }

    let safeImageUrl = '';
    if (body.imageUrl && String(body.imageUrl).trim()) {
      const checkedImage = sanitizeImageUrl(body.imageUrl);
      if (checkedImage === null) {
        return res.status(400).json({
          error: 'Invalid or oversized image. Please upload a JPG/PNG/WebP image (or paste an http/https image URL).',
        });
      }
      safeImageUrl = checkedImage;
    }

    const announcement = await store.createAnnouncement({
      category,
      course: body.course,
      title,
      badgeText: body.badgeText,
      details: body.details,
      validUntil: body.validUntil,
      linkUrl: body.linkUrl,
      imageUrl: safeImageUrl,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      pinned: Boolean(body.pinned),
    });

    return res.status(201).json({ announcement });
  } catch (err) {
    console.error('[Announcements] Create failed:', err);
    return res.status(500).json({ error: 'Unable to create announcement.' });
  }
}

export async function updateAdminAnnouncement(req, res) {
  try {
    const { id } = req.params;
    const body = req.body || {};
    const updates = {};

    if (body.category !== undefined) {
      if (!ANNOUNCEMENT_CATEGORIES.includes(body.category)) {
        return res.status(400).json({ error: 'Invalid announcement category.' });
      }
      updates.category = body.category;
    }
    if (body.course !== undefined) updates.course = cleanString(body.course, 40) || 'All';
    if (body.title !== undefined) {
      const cleanTitle = cleanString(body.title, 180);
      if (!cleanTitle) {
        return res.status(400).json({ error: 'Title cannot be empty.' });
      }
      updates.title = cleanTitle;
    }
    if (body.badgeText !== undefined) updates.badgeText = cleanString(body.badgeText, 80);
    if (body.details !== undefined) updates.details = cleanString(body.details, 1200);
    if (body.validUntil !== undefined) updates.validUntil = cleanString(body.validUntil, 80);
    if (body.linkUrl !== undefined) {
      if (String(body.linkUrl).trim() && !sanitizeHttpUrl(body.linkUrl)) {
        return res.status(400).json({ error: 'Please enter a valid http/https notification link.' });
      }
      updates.linkUrl = sanitizeHttpUrl(body.linkUrl);
    }
    if (body.imageUrl !== undefined) {
      if (!String(body.imageUrl).trim()) {
        updates.imageUrl = '';
      } else {
        const checkedImage = sanitizeImageUrl(body.imageUrl);
        if (checkedImage === null) {
          return res.status(400).json({
            error: 'Invalid or oversized image. Please upload a JPG/PNG/WebP image (or paste an http/https image URL).',
          });
        }
        updates.imageUrl = checkedImage;
      }
    }
    if (body.isActive !== undefined) updates.isActive = Boolean(body.isActive);
    if (body.pinned !== undefined) updates.pinned = Boolean(body.pinned);

    const updated = await store.updateAnnouncement(id, updates);
    if (!updated) {
      return res.status(404).json({ error: 'Announcement not found.' });
    }

    return res.json({ announcement: updated });
  } catch (err) {
    console.error('[Announcements] Update failed:', err);
    return res.status(500).json({ error: 'Unable to update announcement.' });
  }
}

export async function deleteAdminAnnouncement(req, res) {
  try {
    const { id } = req.params;
    const deleted = await store.deleteAnnouncement(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Announcement not found.' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('[Announcements] Delete failed:', err);
    return res.status(500).json({ error: 'Unable to delete announcement.' });
  }
}
