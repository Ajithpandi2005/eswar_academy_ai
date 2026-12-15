import crypto from 'node:crypto';
import { store } from '../config/store.js';
import { createAdminToken, timingSafeMatch, verifyAdminToken } from '../middleware/auth.js';
import {
  checkAdminLoginLockout,
  getClientIp,
  recordAdminLoginFailure,
  resetAdminLoginFailures,
} from '../services/rateLimitService.js';

const FAILED_LOGIN_DELAY_MS = 380;

function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  return derived.length === keyBuf.length && crypto.timingSafeEqual(derived, keyBuf);
}

function cleanAuthEnv(value, fallback = '') {
  if (value === undefined || value === null) return fallback;
  const cleaned = String(value)
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
  return cleaned || fallback;
}

export async function loginAdmin(req, res) {
  const { username = '', password = '' } = req.body || {};
  const trimmedUsername = typeof username === 'string' ? username.trim() : '';
  const rawPassword = typeof password === 'string' ? password : '';
  const expectedUser = cleanAuthEnv(process.env.ADMIN_USERNAME, 'admi@eswar');
  const expectedFallbackPass = cleanAuthEnv(
    process.env.ADMIN_PASSWORD,
    'eswar-admin-change-me'
  );
  const clientIp = getClientIp(req);
  const accountIdentifier = trimmedUsername.toLowerCase() || '__empty__';

  const lockCheck = await checkAdminLoginLockout({
    firestore: store.firestore,
    clientIp,
    accountIdentifier,
  });

  if (!lockCheck.allowed) {
    const retryAfterSeconds = Math.max(1, Number(lockCheck.retryAfterSeconds) || 60);
    res.set('Retry-After', String(retryAfterSeconds));
    console.warn('[AdminAuth] Login blocked by lockout', {
      reason: 'rate_limit',
      exceededKeyTypes: lockCheck.exceededKeyTypes,
      ipHashPrefix: lockCheck.ipHashPrefix,
      acctHashPrefix: lockCheck.acctHashPrefix,
      retryAfterSeconds,
      timestamp: new Date().toISOString(),
    });
    return res.status(429).json({
      code: 'RATE_LIMITED',
      retryAfterSeconds,
      error: 'Too many failed sign-in attempts. Please wait and try again later.',
    });
  }

  const usernameMatched = timingSafeMatch(trimmedUsername, expectedUser);
  const overrideHash = await store.getAdminPasswordOverride();
  const passwordMatched = overrideHash
    ? verifyPasswordHash(rawPassword, overrideHash)
    : timingSafeMatch(rawPassword, expectedFallbackPass);

  if (!usernameMatched || !passwordMatched) {
    await pause(FAILED_LOGIN_DELAY_MS);
    const failureState = await recordAdminLoginFailure({
      firestore: store.firestore,
      clientIp,
      accountIdentifier,
    });
    console.warn('[AdminAuth] Failed login attempt', {
      reason: 'invalid_credentials',
      ipHashPrefix: failureState.ipHashPrefix,
      acctHashPrefix: failureState.acctHashPrefix,
      timestamp: new Date().toISOString(),
    });
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  await resetAdminLoginFailures({
    firestore: store.firestore,
    clientIp,
    accountIdentifier,
  });

  const token = createAdminToken({ username: expectedUser, role: 'admin' });
  return res.json({
    token,
    admin: { username: expectedUser, role: 'admin' },
  });
}

export async function verifySession(req, res) {
  return res.json({ admin: req.admin });
}

export async function checkSessionStatus(req, res) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const decoded = verifyAdminToken(token);
  if (!decoded || decoded.role !== 'admin') {
    return res.json({ authenticated: false, admin: null });
  }
  return res.json({ authenticated: true, admin: decoded });
}

export async function resetAdminPassword(req, res) {
  const { username = '', recoveryKey = '', newPassword = '' } = req.body || {};
  const expectedUser = cleanAuthEnv(process.env.ADMIN_USERNAME, 'admi@eswar');
  const expectedKey = cleanAuthEnv(process.env.ADMIN_RECOVERY_KEY);

  if (!expectedKey) {
    return res.status(400).json({
      error:
        'Password recovery key is not configured on the server. Set ADMIN_RECOVERY_KEY in environment variables.',
    });
  }

  if (
    !timingSafeMatch(username.trim(), expectedUser) ||
    !timingSafeMatch(recoveryKey.trim(), expectedKey)
  ) {
    return res.status(401).json({ error: 'Invalid admin username or recovery key.' });
  }

  const trimmedNew = String(newPassword);
  if (trimmedNew.length < 6 || trimmedNew.length > 100) {
    return res
      .status(400)
      .json({ error: 'New password must be between 6 and 100 characters.' });
  }

  await store.setAdminPasswordOverride(hashPassword(trimmedNew));

  return res.json({
    ok: true,
    message: 'Admin password updated successfully. You can now sign in with the new password.',
  });
}
