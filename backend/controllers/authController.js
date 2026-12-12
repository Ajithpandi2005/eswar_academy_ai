import crypto from 'node:crypto';
import { store } from '../config/store.js';
import { createAdminToken, timingSafeMatch, verifyAdminToken } from '../middleware/auth.js';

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
  const expectedUser = cleanAuthEnv(process.env.ADMIN_USERNAME, 'admi@eswar');

  if (!timingSafeMatch(username.trim(), expectedUser)) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  const overrideHash = await store.getAdminPasswordOverride();
  const isValid = overrideHash
    ? verifyPasswordHash(password, overrideHash)
    : timingSafeMatch(
        password,
        cleanAuthEnv(process.env.ADMIN_PASSWORD, 'eswar-admin-change-me')
      );

  if (!isValid) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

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
