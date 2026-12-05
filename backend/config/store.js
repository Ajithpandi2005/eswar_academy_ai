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

const ADMIN_AUTH_DOC_ID = 'admin_auth';

export { DEFAULT_SETTINGS };

function toSafeDocId(rawId) {
  return Buffer.from(String(rawId), 'utf8').toString('base64url');
}

class DataStore {
  constructor() {
    this.firestore = null;
    this.initPromise = null;

    this.memory = {
      settings: structuredClone(DEFAULT_SETTINGS),
      adminAuth: null,
      enquiries: [],
      conversations: [],
      processedMessageIds: new Set(),
    };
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
    }

    return this.memory.settings;
  }

  async updateSettings(updates) {
    if (this.firestore) {
      const ref = this.firestore
        .collection(SETTINGS_COLLECTION)
        .doc(SETTINGS_DOC_ID);

      const current = await this.getSettings();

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
  } = {}) {
    let list;

    if (this.firestore) {
      const snap = await this.firestore
        .collection(ENQUIRIES_COLLECTION)
        .orderBy('createdAt', 'desc')
        .get();

      list = snap.docs.map((doc) => ({
        _id: doc.id,
        ...doc.data(),
      }));

    } else {
      list = [...this.memory.enquiries];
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
    const docData = buildEnquiryDocument(payload);

    if (this.firestore) {
      const ref = await this.firestore
        .collection(ENQUIRIES_COLLECTION)
        .add(docData);

      return {
        _id: ref.id,
        ...docData,
      };
    }

    const entry = {
      _id: crypto.randomUUID(),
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
        ...payload,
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
        ...buildConversationDocument(sessionId, payload),
      };

      this.memory.conversations.push(created);

      return created;
    }

    this.memory.conversations[idx] = {
      ...this.memory.conversations[idx],
      ...payload,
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
}

export const store = new DataStore();
