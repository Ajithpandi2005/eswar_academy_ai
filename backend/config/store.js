import crypto from 'node:crypto';

import { initFirebaseFirestore } from './firebase.js';

import {
  ENQUIRIES_COLLECTION,
  buildEnquiryDocument,
} from '../models/Enquiry.js';

import {
  DEFAULT_SETTINGS,
  SETTINGS_COLLECTION,
  SETTINGS_DOC_ID,
} from '../models/AcademySettings.js';

import {
  CONVERSATIONS_COLLECTION,
  PROCESSED_MESSAGES_COLLECTION,
  buildConversationDocument,
} from '../models/Conversation.js';

import {
  VIDEOS_COLLECTION,
  VIDEO_CHUNKS_COLLECTION,
  buildVideoDocument,
} from '../models/Video.js';

import {
  ANNOUNCEMENTS_COLLECTION,
  buildAnnouncementDocument,
} from '../models/Announcement.js';

import {
  COACH_NOTIFICATIONS_COLLECTION,
  buildCoachNotificationDocument,
} from '../models/CoachNotification.js';

const ADMIN_AUTH_DOC_ID = 'admin_auth';

export { DEFAULT_SETTINGS };

function toSafeDocId(rawId) {
  return Buffer.from(String(rawId), 'utf8').toString('base64url');
}

const CACHE_TTL_MS = 15_000;
const MAX_STORED_CHAT_MESSAGES = 80;

class DataStore {
  constructor() {
    this.firestore = null;
    this.initPromise = null;
    this._readCache = new Map();
    this._inflight = new Map();

    this.memory = {
      settings: structuredClone(DEFAULT_SETTINGS),
      adminAuth: null,
      enquiries: [],
      conversations: [],
      processedMessageIds: new Set(),
      videos: [],
      videoChunks: new Map(),
      announcements: [],
      coachNotifications: [],
    };
  }

  /**
   * Coalesce concurrent identical reads and serve cached public snapshots briefly
   * so traffic spikes do not exhaust Firestore read quotas or stall users.
   */
  async cachedRead(key, fetcher, ttlMs = CACHE_TTL_MS) {
    const cached = this._readCache.get(key);
    if (cached && Date.now() - cached.ts < ttlMs) {
      return structuredClone(cached.value);
    }

    if (this._inflight.has(key)) {
      const value = await this._inflight.get(key);
      return structuredClone(value);
    }

    const promise = (async () => {
      try {
        const value = await fetcher();
        this._readCache.set(key, { value: structuredClone(value), ts: Date.now() });
        return value;
      } finally {
        this._inflight.delete(key);
      }
    })();

    this._inflight.set(key, promise);
    const value = await promise;
    return structuredClone(value);
  }

  invalidateCache(...keys) {
    for (const key of keys) {
      this._readCache.delete(key);
    }
  }

  // ==========================================
  // INITIALIZE FIREBASE
  // ==========================================

  async init() {
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      try {
        const db = initFirebaseFirestore();

        if (!db) {
          if (process.env.VERCEL) {
            throw new Error(
              'Firebase credentials are missing in Vercel environment variables.'
            );
          }

          console.warn(
            '[DB] Firebase not configured. Using local in-memory storage.'
          );

          return;
        }

        this.firestore = db;

        await this.ensureDefaultSettingsFirestore();

        console.log(
          '[DB] Firebase Firestore connected successfully.'
        );

      } catch (err) {
        console.error(
          '[DB] Firebase initialization failed:',
          err.message
        );

        this.firestore = null;
        this.initPromise = null;

        // Never silently use memory storage in production.
        if (process.env.VERCEL) {
          throw err;
        }
      }
    })();

    return this.initPromise;
  }

  getMode() {
    return this.firestore
      ? 'firebase-firestore'
      : 'in-memory';
  }

  // ==========================================
  // DEFAULT SETTINGS
  // ==========================================

  async ensureDefaultSettingsFirestore() {
    const ref = this.firestore
      .collection(SETTINGS_COLLECTION)
      .doc(SETTINGS_DOC_ID);

    const snap = await ref.get();

    if (!snap.exists) {
      const now = new Date().toISOString();

      await ref.set({
        ...structuredClone(DEFAULT_SETTINGS),
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  // ==========================================
  // SETTINGS
  // ==========================================

  async getSettings() {
    if (this.firestore) {
      return this.cachedRead('settings', async () => {
        const ref = this.firestore
          .collection(SETTINGS_COLLECTION)
          .doc(SETTINGS_DOC_ID);

        const snap = await ref.get();

        if (!snap.exists) {
          await this.ensureDefaultSettingsFirestore();

          return structuredClone(DEFAULT_SETTINGS);
        }

        return {
          ...structuredClone(DEFAULT_SETTINGS),
          ...snap.data(),
        };
      });
    }

    return structuredClone(this.memory.settings);
  }

  async updateSettings(updates) {
    this.invalidateCache('settings');

    if (this.firestore) {
      const ref = this.firestore
        .collection(SETTINGS_COLLECTION)
        .doc(SETTINGS_DOC_ID);

      const snap = await ref.get();
      const current = snap.exists
        ? { ...structuredClone(DEFAULT_SETTINGS), ...snap.data() }
        : structuredClone(DEFAULT_SETTINGS);

      const merged = {
        ...current,
        ...updates,

        courses: {
          ...current.courses,
          ...(updates.courses || {}),
        },

        updatedAt: new Date().toISOString(),
      };

      await ref.set(merged, { merge: true });
      this._readCache.set('settings', { value: structuredClone(merged), ts: Date.now() });

      return merged;
    }

    this.memory.settings = {
      ...this.memory.settings,
      ...updates,

      courses: {
        ...this.memory.settings.courses,
        ...(updates.courses || {}),
      },

      updatedAt: new Date().toISOString(),
    };

    return this.memory.settings;
  }

  // ==========================================
  // ADMIN AUTHENTICATION
  // ==========================================

  async getAdminPasswordOverride() {
    if (this.firestore) {
      const snap = await this.firestore
        .collection(SETTINGS_COLLECTION)
        .doc(ADMIN_AUTH_DOC_ID)
        .get();

      if (!snap.exists) {
        return null;
      }

      return snap.data()?.passwordHash || null;
    }

    return this.memory.adminAuth?.passwordHash || null;
  }

  async setAdminPasswordOverride(passwordHash) {
    const record = {
      passwordHash,
      updatedAt: new Date().toISOString(),
    };

    if (this.firestore) {
      await this.firestore
        .collection(SETTINGS_COLLECTION)
        .doc(ADMIN_AUTH_DOC_ID)
        .set(record, { merge: true });

      return;
    }

    this.memory.adminAuth = record;
  }

  // ==========================================
  // ENQUIRIES
  // ==========================================

  async listEnquiries({
    course,
    status,
    search,
    handoffOnly,
    since,
    limit = 200,
  } = {}) {
    if (process.env.VERCEL && !this.firestore) {
      throw new Error('Firestore connection unavailable in production environment.');
    }

    const safeLimit = Math.min(Math.max(Number(limit) || 200, 1), 500);
    const parsedSince =
      since && !Number.isNaN(Date.parse(String(since)))
        ? new Date(String(since)).toISOString()
        : null;

    let list;

    if (this.firestore) {
      const col = this.firestore.collection(ENQUIRIES_COLLECTION);
      const query = parsedSince
        ? col.where('updatedAt', '>', parsedSince).orderBy('updatedAt', 'desc').limit(safeLimit)
        : col.orderBy('createdAt', 'desc').limit(safeLimit);

      const snap = await query.get();

      list = snap.docs.map((doc) => ({
        _id: doc.id,
        ...doc.data(),
      }));
    } else {
      list = [...this.memory.enquiries];
      if (parsedSince) {
        const sinceMs = Date.parse(parsedSince);
        list = list.filter(
          (item) => Date.parse(item.updatedAt || item.createdAt || '') > sinceMs
        );
      }
      list.sort(
        (a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || '')
      );
      list = list.slice(0, safeLimit);
    }

    if (course && course !== 'All') {
      list = list.filter(
        (item) => item.course === course
      );
    }

    if (status && status !== 'All') {
      list = list.filter(
        (item) => item.status === status
      );
    }

    if (handoffOnly) {
      list = list.filter(
        (item) => Boolean(item.humanHandoffRequested)
      );
    }

    if (search) {
      const q = search.toLowerCase();

      list = list.filter((item) =>
        [
          item.studentName,
          item.phone,
          item.areaOrTown,
          item.message,
          item.notes,
        ]
          .filter(Boolean)
          .some((field) =>
            String(field).toLowerCase().includes(q)
          )
      );
    }

    list.sort(
      (a, b) =>
        new Date(b.createdAt) - new Date(a.createdAt)
    );

    return list;
  }

  async getEnquiryById(id) {
    if (this.firestore) {
      const snap = await this.firestore
        .collection(ENQUIRIES_COLLECTION)
        .doc(id)
        .get();

      if (!snap.exists) {
        return null;
      }

      return {
        _id: snap.id,
        ...snap.data(),
      };
    }

    return (
      this.memory.enquiries.find(
        (e) => e._id === id
      ) || null
    );
  }

  async createEnquiry(payload) {
    if (process.env.VERCEL && !this.firestore) {
      throw new Error('Firestore connection unavailable in production environment.');
    }

    const docData = buildEnquiryDocument(payload);
    const requestId =
      typeof docData.clientRequestId === 'string'
        ? docData.clientRequestId.trim()
        : '';

    if (this.firestore) {
      const col = this.firestore.collection(ENQUIRIES_COLLECTION);
      if (requestId) {
        const ref = col.doc(requestId);
        try {
          await ref.create(docData);
          return {
            _id: ref.id,
            ...docData,
          };
        } catch (err) {
          if (err?.code === 6 || /ALREADY_EXISTS/i.test(err?.message || '')) {
            const existingSnap = await ref.get();
            if (existingSnap.exists) {
              return {
                _id: existingSnap.id,
                ...existingSnap.data(),
                _deduplicated: true,
              };
            }
          }
          throw err;
        }
      }

      const ref = await col.add(docData);

      return {
        _id: ref.id,
        ...docData,
      };
    }

    if (requestId) {
      const existing = this.memory.enquiries.find(
        (item) => item._id === requestId || item.clientRequestId === requestId
      );
      if (existing) {
        return {
          ...existing,
          _deduplicated: true,
        };
      }
    }

    const entry = {
      _id: requestId || crypto.randomUUID(),
      ...docData,
    };

    this.memory.enquiries.unshift(entry);

    return entry;
  }

  async updateEnquiry(id, updates) {
    if (this.firestore) {
      const ref = this.firestore
        .collection(ENQUIRIES_COLLECTION)
        .doc(id);

      const snap = await ref.get();

      if (!snap.exists) {
        return null;
      }

      const merged = {
        ...snap.data(),
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      await ref.set(merged, { merge: true });

      return {
        _id: snap.id,
        ...merged,
      };
    }

    const idx = this.memory.enquiries.findIndex(
      (e) => e._id === id
    );

    if (idx === -1) {
      return null;
    }

    this.memory.enquiries[idx] = {
      ...this.memory.enquiries[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    return this.memory.enquiries[idx];
  }

  async deleteEnquiry(id) {
    if (this.firestore) {
      const ref = this.firestore
        .collection(ENQUIRIES_COLLECTION)
        .doc(id);

      const snap = await ref.get();

      if (!snap.exists) {
        return false;
      }

      await ref.delete();

      return true;
    }

    const before = this.memory.enquiries.length;

    this.memory.enquiries =
      this.memory.enquiries.filter(
        (e) => e._id !== id
      );

    return this.memory.enquiries.length < before;
  }

  // ==========================================
  // CONVERSATIONS
  // ==========================================

  async getConversation(sessionId) {
    if (this.firestore) {
      const snap = await this.firestore
        .collection(CONVERSATIONS_COLLECTION)
        .doc(toSafeDocId(sessionId))
        .get();

      if (!snap.exists) {
        return null;
      }

      return {
        _id: snap.id,
        ...snap.data(),
      };
    }

    return (
      this.memory.conversations.find(
        (c) => c.sessionId === sessionId
      ) || null
    );
  }

  async upsertConversation(sessionId, payload) {
    const safeMessages = Array.isArray(payload.messages)
      ? payload.messages.slice(-MAX_STORED_CHAT_MESSAGES)
      : undefined;
    const boundedPayload = safeMessages
      ? { ...payload, messages: safeMessages }
      : payload;

    if (this.firestore) {
      const ref = this.firestore
        .collection(CONVERSATIONS_COLLECTION)
        .doc(toSafeDocId(sessionId));

      const snap = await ref.get();

      const base = snap.exists
        ? snap.data()
        : buildConversationDocument(sessionId);

      const merged = {
        ...base,
        ...boundedPayload,
        sessionId,
        updatedAt: new Date().toISOString(),
      };

      await ref.set(merged, { merge: true });

      return {
        _id: ref.id,
        ...merged,
      };
    }

    const idx = this.memory.conversations.findIndex(
      (c) => c.sessionId === sessionId
    );

    const now = new Date().toISOString();

    if (idx === -1) {
      const created = {
        _id: crypto.randomUUID(),
        ...buildConversationDocument(sessionId, boundedPayload),
      };

      this.memory.conversations.push(created);
      if (this.memory.conversations.length > 1000) {
        this.memory.conversations.shift();
      }

      return created;
    }

    this.memory.conversations[idx] = {
      ...this.memory.conversations[idx],
      ...boundedPayload,
      updatedAt: now,
    };

    return this.memory.conversations[idx];
  }

  // ==========================================
  // PROCESSED EXTERNAL MESSAGES
  // ==========================================

  async markExternalMessageProcessed(externalId) {
    if (!externalId) {
      return false;
    }

    if (this.firestore) {
      const ref = this.firestore
        .collection(PROCESSED_MESSAGES_COLLECTION)
        .doc(toSafeDocId(externalId));

      const snap = await ref.get();

      if (snap.exists) {
        return true;
      }

      await ref.set({
        externalId,
        processedAt: new Date().toISOString(),
      });

      return false;
    }

    if (
      this.memory.processedMessageIds.has(externalId)
    ) {
      return true;
    }

    this.memory.processedMessageIds.add(externalId);

    return false;
  }

  // ==========================================
  // ACADEMY VIDEOS & CHUNKS
  // ==========================================

  async listVideos({ includePending = false } = {}) {
    let list;

    if (this.firestore) {
      if (!includePending) {
        return this.cachedRead('videos_public', async () => {
          const snap = await this.firestore
            .collection(VIDEOS_COLLECTION)
            .orderBy('createdAt', 'desc')
            .get();

          return snap.docs
            .map((doc) => ({ id: doc.id, ...doc.data() }))
            .filter((item) => item.status === 'ready');
        });
      }

      const snap = await this.firestore
        .collection(VIDEOS_COLLECTION)
        .orderBy('createdAt', 'desc')
        .get();

      list = snap.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
    } else {
      list = [...this.memory.videos].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
    }

    return includePending
      ? list
      : list.filter((item) => item.status === 'ready');
  }

  async getVideoById(id) {
    if (this.firestore) {
      const snap = await this.firestore
        .collection(VIDEOS_COLLECTION)
        .doc(id)
        .get();

      if (!snap.exists) {
        return null;
      }

      return {
        id: snap.id,
        ...snap.data(),
      };
    }

    return this.memory.videos.find((v) => v.id === id) || null;
  }

  async createVideo(payload) {
    this.invalidateCache('videos_public');
    const docData = buildVideoDocument(payload);

    if (this.firestore) {
      const ref = await this.firestore
        .collection(VIDEOS_COLLECTION)
        .add(docData);

      return {
        id: ref.id,
        ...docData,
      };
    }

    const item = {
      id: crypto.randomUUID(),
      ...docData,
    };

    this.memory.videos.unshift(item);

    return item;
  }

  async saveVideoChunk(videoId, index, dataBase64) {
    const chunkId = `${videoId}_${index}`;
    const record = {
      videoId,
      index: Number(index),
      data: dataBase64,
      createdAt: new Date().toISOString(),
    };

    if (this.firestore) {
      await this.firestore
        .collection(VIDEO_CHUNKS_COLLECTION)
        .doc(chunkId)
        .set(record);
      return;
    }

    this.memory.videoChunks.set(chunkId, Buffer.from(dataBase64, 'base64'));
  }

  async getVideoChunkBuffer(videoId, index) {
    const chunkId = `${videoId}_${index}`;

    if (this.firestore) {
      const snap = await this.firestore
        .collection(VIDEO_CHUNKS_COLLECTION)
        .doc(chunkId)
        .get();

      if (!snap.exists) {
        return null;
      }

      const b64 = snap.data()?.data;
      return b64 ? Buffer.from(b64, 'base64') : null;
    }

    return this.memory.videoChunks.get(chunkId) || null;
  }

  async completeVideoUpload(videoId) {
    this.invalidateCache('videos_public');
    const updates = {
      status: 'ready',
      updatedAt: new Date().toISOString(),
    };

    if (this.firestore) {
      const ref = this.firestore
        .collection(VIDEOS_COLLECTION)
        .doc(videoId);
      const snap = await ref.get();
      if (!snap.exists) {
        return null;
      }
      await ref.update(updates);
      return {
        id: snap.id,
        ...snap.data(),
        ...updates,
      };
    }

    const idx = this.memory.videos.findIndex((v) => v.id === videoId);
    if (idx === -1) {
      return null;
    }

    this.memory.videos[idx] = {
      ...this.memory.videos[idx],
      ...updates,
    };

    return this.memory.videos[idx];
  }

  async deleteVideo(videoId) {
    this.invalidateCache('videos_public');
    const existing = await this.getVideoById(videoId);
    if (!existing) {
      return false;
    }

    if (this.firestore) {
      const totalChunks = Number(existing.totalChunks) || 0;
      const batchSize = 400;

      for (let offset = 0; offset < totalChunks; offset += batchSize) {
        const batch = this.firestore.batch();
        const end = Math.min(offset + batchSize, totalChunks);
        for (let i = offset; i < end; i += 1) {
          const chunkRef = this.firestore
            .collection(VIDEO_CHUNKS_COLLECTION)
            .doc(`${videoId}_${i}`);
          batch.delete(chunkRef);
        }
        await batch.commit();
      }

      await this.firestore
        .collection(VIDEOS_COLLECTION)
        .doc(videoId)
        .delete();

      return true;
    }

    const totalChunks = Number(existing.totalChunks) || 0;
    for (let i = 0; i < totalChunks; i += 1) {
      this.memory.videoChunks.delete(`${videoId}_${i}`);
    }
    this.memory.videos = this.memory.videos.filter((v) => v.id !== videoId);
    return true;
  }

  // ==========================================
  // DAILY ANNOUNCEMENTS & DEFENCE VACANCIES
  // ==========================================

  async listAnnouncements({ activeOnly = false, category = '' } = {}) {
    let list;

    if (this.firestore) {
      list = await this.cachedRead('announcements_all', async () => {
        const snap = await this.firestore
          .collection(ANNOUNCEMENTS_COLLECTION)
          .orderBy('createdAt', 'desc')
          .get();

        return snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
      });
    } else {
      list = [...this.memory.announcements].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
    }

    if (activeOnly) {
      list = list.filter((item) => item.isActive !== false);
    }
    if (category) {
      list = list.filter((item) => item.category === category);
    }

    return list.sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }

  async createAnnouncement(payload) {
    this.invalidateCache('announcements_all');
    const docData = buildAnnouncementDocument(payload);

    if (this.firestore) {
      const ref = await this.firestore
        .collection(ANNOUNCEMENTS_COLLECTION)
        .add(docData);

      return {
        id: ref.id,
        ...docData,
      };
    }

    const item = {
      id: crypto.randomUUID(),
      ...docData,
    };

    this.memory.announcements.unshift(item);
    return item;
  }

  async updateAnnouncement(id, updates) {
    this.invalidateCache('announcements_all');
    const now = new Date().toISOString();

    if (this.firestore) {
      const ref = this.firestore
        .collection(ANNOUNCEMENTS_COLLECTION)
        .doc(id);
      const snap = await ref.get();
      if (!snap.exists) {
        return null;
      }

      const nextData = {
        ...updates,
        updatedAt: now,
      };
      await ref.update(nextData);

      return {
        id: snap.id,
        ...snap.data(),
        ...nextData,
      };
    }

    const idx = this.memory.announcements.findIndex((a) => a.id === id);
    if (idx === -1) {
      return null;
    }

    this.memory.announcements[idx] = {
      ...this.memory.announcements[idx],
      ...updates,
      updatedAt: now,
    };

    return this.memory.announcements[idx];
  }

  async deleteAnnouncement(id) {
    this.invalidateCache('announcements_all');
    if (this.firestore) {
      const ref = this.firestore
        .collection(ANNOUNCEMENTS_COLLECTION)
        .doc(id);
      const snap = await ref.get();
      if (!snap.exists) {
        return false;
      }
      await ref.delete();
      return true;
    }

    const before = this.memory.announcements.length;
    this.memory.announcements = this.memory.announcements.filter((a) => a.id !== id);
    return this.memory.announcements.length < before;
  }

  // ==========================================
  // COACH ENQUIRY NOTIFICATIONS
  // ==========================================

  async listCoachNotifications(limit = 60) {
    if (this.firestore) {
      const snap = await this.firestore
        .collection(COACH_NOTIFICATIONS_COLLECTION)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();

      return snap.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
    }

    return [...this.memory.coachNotifications]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);
  }

  async createCoachNotification(payload) {
    const docData = buildCoachNotificationDocument(payload);

    if (this.firestore) {
      const ref = await this.firestore
        .collection(COACH_NOTIFICATIONS_COLLECTION)
        .add(docData);

      return {
        id: ref.id,
        ...docData,
      };
    }

    const item = {
      id: crypto.randomUUID(),
      ...docData,
    };

    this.memory.coachNotifications.unshift(item);
    if (this.memory.coachNotifications.length > 200) {
      this.memory.coachNotifications.length = 200;
    }
    return item;
  }

  async markCoachNotificationRead(id) {
    const updates = {
      read: true,
      updatedAt: new Date().toISOString(),
    };

    if (this.firestore) {
      const ref = this.firestore
        .collection(COACH_NOTIFICATIONS_COLLECTION)
        .doc(id);
      const snap = await ref.get();
      if (!snap.exists) {
        return null;
      }
      await ref.update(updates);
      return {
        id: snap.id,
        ...snap.data(),
        ...updates,
      };
    }

    const idx = this.memory.coachNotifications.findIndex((n) => n.id === id);
    if (idx === -1) {
      return null;
    }
    this.memory.coachNotifications[idx] = {
      ...this.memory.coachNotifications[idx],
      ...updates,
    };
    return this.memory.coachNotifications[idx];
  }

  async markAllCoachNotificationsRead() {
    const now = new Date().toISOString();

    if (this.firestore) {
      const snap = await this.firestore
        .collection(COACH_NOTIFICATIONS_COLLECTION)
        .where('read', '==', false)
        .get();

      if (snap.empty) return;
      const batch = this.firestore.batch();
      for (const doc of snap.docs) {
        batch.update(doc.ref, { read: true, updatedAt: now });
      }
      await batch.commit();
      return;
    }

    this.memory.coachNotifications = this.memory.coachNotifications.map((n) => ({
      ...n,
      read: true,
      updatedAt: now,
    }));
  }
}

export const store = new DataStore();
