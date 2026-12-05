import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} from 'firebase-admin/app';

import { getFirestore } from 'firebase-admin/firestore';

function cleanEnvValue(rawValue = '') {
  return String(rawValue)
    .trim()
    .replace(/,+$/, '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
}

function normalizePrivateKey(rawKey = '') {
  let cleaned = cleanEnvValue(rawKey)
    .replace(/^FIREBASE_PRIVATE_KEY=/i, '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .replace(/\\+r?\\+n/g, '\n')
    .replace(/\r\n/g, '\n')
    .trim();

  // If spaces replaced PEM line breaks inside the header/body/footer, restore line breaks
  if (
    cleaned.includes('BEGIN PRIVATE KEY') &&
    !cleaned.includes('\n')
  ) {
    cleaned = cleaned
      .replace('-----BEGIN PRIVATE KEY-----', '-----BEGIN PRIVATE KEY-----\n')
      .replace('-----END PRIVATE KEY-----', '\n-----END PRIVATE KEY-----')
      .replace(/\s+(?=[A-Za-z0-9+/=]{10,})/g, '\n')
      .trim();
  }

  return cleaned;
}

function resolveCredential() {
  // Option 1: Service Account JSON
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();

  if (rawJson) {
    const parsed = JSON.parse(rawJson);

    if (parsed.private_key) {
      parsed.private_key = normalizePrivateKey(parsed.private_key);
    }
    if (parsed.client_email) {
      parsed.client_email = cleanEnvValue(parsed.client_email);
    }
    const projectId = cleanEnvValue(parsed.projectId || parsed.project_id || '');
    if (projectId) {
      parsed.project_id = projectId;
    }

    return {
      credential: cert(parsed),
      projectId,
    };
  }

  // Option 2: Base64 Service Account JSON
  const base64Json = cleanEnvValue(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || '');

  if (base64Json) {
    const parsed = JSON.parse(
      Buffer.from(base64Json, 'base64').toString('utf8')
    );

    if (parsed.private_key) {
      parsed.private_key = normalizePrivateKey(parsed.private_key);
    }
    if (parsed.client_email) {
      parsed.client_email = cleanEnvValue(parsed.client_email);
    }
    const projectId = cleanEnvValue(parsed.projectId || parsed.project_id || '');
    if (projectId) {
      parsed.project_id = projectId;
    }

    return {
      credential: cert(parsed),
      projectId,
    };
  }

  // Option 3: Individual Environment Variables
  const projectId = cleanEnvValue(process.env.FIREBASE_PROJECT_ID || '');
  const clientEmail = cleanEnvValue(process.env.FIREBASE_CLIENT_EMAIL || '');
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY || '');

  if (projectId && clientEmail && privateKey) {
    if (!clientEmail.includes('@')) {
      throw new Error('Invalid FIREBASE_CLIENT_EMAIL format.');
    }
    if (!privateKey.includes('BEGIN PRIVATE KEY')) {
      throw new Error('Invalid FIREBASE_PRIVATE_KEY format.');
    }

    return {
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      projectId,
    };
  }

  // Option 4: Google Application Default Credentials
  const adcPath = cleanEnvValue(process.env.GOOGLE_APPLICATION_CREDENTIALS || '');
  if (adcPath) {
    return {
      credential: applicationDefault(),
      projectId: projectId || undefined,
    };
  }

  // Firebase credentials missing
  if (process.env.VERCEL) {
    throw new Error(
      'Firebase credentials are missing. Configure Firebase environment variables in Vercel.'
    );
  }

  return null;
}

export function initFirebaseFirestore() {
  const resolved = resolveCredential();

  if (!resolved) {
    return null;
  }

  const existingApps = getApps();

  const firebaseApp =
    existingApps.length > 0
      ? existingApps[0]
      : initializeApp({
        credential: resolved.credential,
        ...(resolved.projectId
          ? { projectId: resolved.projectId }
          : {}),
      });

  const databaseId = cleanEnvValue(process.env.FIREBASE_DATABASE_ID || '');

  const db = databaseId
    ? getFirestore(firebaseApp, databaseId)
    : getFirestore(firebaseApp);

  return db;
}
