import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

function normalizePrivateKey(rawKey = '') {
  return String(rawKey)
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .trim();
}

function resolveCredential() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    const parsed = JSON.parse(rawJson);
    if (parsed.private_key) {
      parsed.private_key = normalizePrivateKey(parsed.private_key);
    }
    return {
      credential: cert(parsed),
      projectId: parsed.projectId || parsed.project_id,
    };
  }

  const base64Json = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64?.trim();
  if (base64Json) {
    const parsed = JSON.parse(Buffer.from(base64Json, 'base64').toString('utf8'));
    if (parsed.private_key) {
      parsed.private_key = normalizePrivateKey(parsed.private_key);
    }
    return {
      credential: cert(parsed),
      projectId: parsed.projectId || parsed.project_id,
    };
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

  if (projectId && clientEmail && privateKey) {
    if (!privateKey.includes('BEGIN PRIVATE KEY')) {
      console.warn(
        '[DB] FIREBASE_PRIVATE_KEY does not look like a PEM private key (generate one in Firebase Console -> Project settings -> Service accounts -> Generate new private key).'
      );
      return null;
    }
    return {
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
    };
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim()) {
    return {
      credential: applicationDefault(),
      projectId: projectId || undefined,
    };
  }

  return null;
}

export function initFirebaseFirestore() {
  const resolved = resolveCredential();
  if (!resolved) {
    return null;
  }

  const app =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          credential: resolved.credential,
          ...(resolved.projectId ? { projectId: resolved.projectId } : {}),
        });

  const databaseId = process.env.FIREBASE_DATABASE_ID?.trim();
  return databaseId ? getFirestore(app, databaseId) : getFirestore(app);
}
