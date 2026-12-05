import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { initFirebaseFirestore } from './firebase.js';
import { ENQUIRIES_COLLECTION, buildEnquiryDocument } from '../models/Enquiry.js';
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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

export { DEFAULT_SETTINGS };

function toSafeDocId(rawId) {
  return Buffer.from(String(rawId), 'utf8').toString('base64url');
}

class DataStore {
  constructor() {
    this.firestore = null;
    this.writeQueue = Promise.resolve();
  }

  async init() {
    try {
      const db = initFirebaseFirestore();
      if (db) {
        this.firestore = db;
        await this.ensureDefaultSettingsFirestore();
        console.log('[DB] Connected to Firebase Firestore via firebase-admin');
        return;
      }
    } catch (err) {
      console.warn(
        '[DB] Firebase Admin initialization failed, falling back to local JSON store:',
        err.message
      );
      this.firestore = null;
    }

    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      await fs.access(DB_FILE);
    } catch {
      const initial = {
        settings: structuredClone(DEFAULT_SETTINGS),
        enquiries: [],
        conversations: [],
        processedMessageIds: [],
      };
      await fs.writeFile(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    }
    console.log(`[DB] Using local JSON store at ${DB_FILE} (Firebase credentials not configured)`);
  }

  getMode() {
    return this.firestore ? 'firebase-firestore' : 'json-file';
  }

  async ensureDefaultSettingsFirestore() {
    const ref = this.firestore.collection(SETTINGS_COLLECTION).doc(SETTINGS_DOC_ID);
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

  async readJson() {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed.settings) parsed.settings = structuredClone(DEFAULT_SETTINGS);
    if (!Array.isArray(parsed.enquiries)) parsed.enquiries = [];
    if (!Array.isArray(parsed.conversations)) parsed.conversations = [];
    if (!Array.isArray(parsed.processedMessageIds)) parsed.processedMessageIds = [];
    return parsed;
  }

  async mutateJson(mutator) {
    const task = this.writeQueue.then(async () => {
      const data = await this.readJson();
      const result = await mutator(data);
      const tmp = `${DB_FILE}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
      await fs.rename(tmp, DB_FILE);
      return result;
    });
    this.writeQueue = task.catch(() => {});
    return task;
  }

  // ---------------- SETTINGS ----------------
  async getSettings() {
    if (this.firestore) {
      const ref = this.firestore.collection(SETTINGS_COLLECTION).doc(SETTINGS_DOC_ID);
      const snap = await ref.get();
      if (!snap.exists) {
        await this.ensureDefaultSettingsFirestore();
        return structuredClone(DEFAULT_SETTINGS);
      }
      return { ...structuredClone(DEFAULT_SETTINGS), ...snap.data() };
    }
    const data = await this.readJson();
    return data.settings;
  }

  async updateSettings(updates) {
    if (this.firestore) {
      const ref = this.firestore.collection(SETTINGS_COLLECTION).doc(SETTINGS_DOC_ID);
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

    return this.mutateJson((data) => {
      data.settings = {
        ...data.settings,
        ...updates,
        courses: {
          ...data.settings.courses,
          ...(updates.courses || {}),
        },
        updatedAt: new Date().toISOString(),
      };
      return data.settings;
    });
  }

  // ---------------- ENQUIRIES ----------------
  async listEnquiries({ course, status, search, handoffOnly } = {}) {
    let list;
    if (this.firestore) {
      const snap = await this.firestore
        .collection(ENQUIRIES_COLLECTION)
        .orderBy('createdAt', 'desc')
        .get();
      list = snap.docs.map((doc) => ({ _id: doc.id, ...doc.data() }));
    } else {
      const data = await this.readJson();
      list = [...data.enquiries];
    }

    if (course && course !== 'All') {
      list = list.filter((item) => item.course === course);
    }
    if (status && status !== 'All') {
      list = list.filter((item) => item.status === status);
    }
    if (handoffOnly) {
      list = list.filter((item) => Boolean(item.humanHandoffRequested));
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((item) =>
        [item.studentName, item.phone, item.areaOrTown, item.message, item.notes]
          .filter(Boolean)
          .some((field) => field.toLowerCase().includes(q))
      );
    }
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return list;
  }

  async getEnquiryById(id) {
    if (this.firestore) {
      const snap = await this.firestore.collection(ENQUIRIES_COLLECTION).doc(id).get();
      if (!snap.exists) return null;
      return { _id: snap.id, ...snap.data() };
    }
    const data = await this.readJson();
    return data.enquiries.find((e) => e._id === id) || null;
  }

  async createEnquiry(payload) {
    if (this.firestore) {
      const docData = buildEnquiryDocument(payload);
      const ref = await this.firestore.collection(ENQUIRIES_COLLECTION).add(docData);
      return { _id: ref.id, ...docData };
    }
    return this.mutateJson((data) => {
      const entry = {
        _id: crypto.randomUUID(),
        ...buildEnquiryDocument(payload),
      };
      data.enquiries.unshift(entry);
      return entry;
    });
  }

  async updateEnquiry(id, updates) {
    if (this.firestore) {
      const ref = this.firestore.collection(ENQUIRIES_COLLECTION).doc(id);
      const snap = await ref.get();
      if (!snap.exists) return null;
      const merged = {
        ...snap.data(),
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      await ref.set(merged, { merge: true });
      return { _id: snap.id, ...merged };
    }
    return this.mutateJson((data) => {
      const idx = data.enquiries.findIndex((e) => e._id === id);
      if (idx === -1) return null;
      data.enquiries[idx] = {
        ...data.enquiries[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      return data.enquiries[idx];
    });
  }

  async deleteEnquiry(id) {
    if (this.firestore) {
      const ref = this.firestore.collection(ENQUIRIES_COLLECTION).doc(id);
      const snap = await ref.get();
      if (!snap.exists) return false;
      await ref.delete();
      return true;
    }
    return this.mutateJson((data) => {
      const before = data.enquiries.length;
      data.enquiries = data.enquiries.filter((e) => e._id !== id);
      return data.enquiries.length < before;
    });
  }

  // ---------------- CONVERSATIONS ----------------
  async getConversation(sessionId) {
    if (this.firestore) {
      const snap = await this.firestore
        .collection(CONVERSATIONS_COLLECTION)
        .doc(toSafeDocId(sessionId))
        .get();
      if (!snap.exists) return null;
      return { _id: snap.id, ...snap.data() };
    }
    const data = await this.readJson();
    return data.conversations.find((c) => c.sessionId === sessionId) || null;
  }

  async upsertConversation(sessionId, payload) {
    if (this.firestore) {
      const ref = this.firestore
        .collection(CONVERSATIONS_COLLECTION)
        .doc(toSafeDocId(sessionId));
      const snap = await ref.get();
      const base = snap.exists ? snap.data() : buildConversationDocument(sessionId);
      const merged = {
        ...base,
        ...payload,
        sessionId,
        updatedAt: new Date().toISOString(),
      };
      await ref.set(merged, { merge: true });
      return { _id: ref.id, ...merged };
    }
    return this.mutateJson((data) => {
      const idx = data.conversations.findIndex((c) => c.sessionId === sessionId);
      const now = new Date().toISOString();
      if (idx === -1) {
        const created = {
          _id: crypto.randomUUID(),
          ...buildConversationDocument(sessionId, payload),
        };
        data.conversations.push(created);
        return created;
      }
      data.conversations[idx] = {
        ...data.conversations[idx],
        ...payload,
        updatedAt: now,
      };
      return data.conversations[idx];
    });
  }

  async markExternalMessageProcessed(externalId) {
    if (!externalId) return false;
    if (this.firestore) {
      const ref = this.firestore
        .collection(PROCESSED_MESSAGES_COLLECTION)
        .doc(toSafeDocId(externalId));
      const snap = await ref.get();
      if (snap.exists) return true;
      await ref.set({ externalId, processedAt: new Date().toISOString() });
      return false;
    }
    return this.mutateJson((data) => {
      if (data.processedMessageIds.includes(externalId)) {
        return true;
      }
      data.processedMessageIds.push(externalId);
      if (data.processedMessageIds.length > 5000) {
        data.processedMessageIds = data.processedMessageIds.slice(-2500);
      }
      return false;
    });
  }
}

export const store = new DataStore();
