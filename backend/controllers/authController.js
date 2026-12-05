import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAdminToken, timingSafeMatch } from '../middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(__dirname, '../.env');

export async function loginAdmin(req, res) {
  const { username = '', password = '' } = req.body || {};
  const expectedUser = process.env.ADMIN_USERNAME || 'admin';
  const expectedPass = process.env.ADMIN_PASSWORD || 'eswar-admin-change-me';

  if (
    !timingSafeMatch(username.trim(), expectedUser) ||
    !timingSafeMatch(password, expectedPass)
  ) {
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

export async function resetAdminPassword(req, res) {
  const { username = '', recoveryKey = '', newPassword = '' } = req.body || {};
  const expectedUser = process.env.ADMIN_USERNAME || 'admin';
  const expectedKey = process.env.ADMIN_RECOVERY_KEY?.trim();

  if (!expectedKey) {
    return res.status(400).json({
      error:
        'Password recovery key is not configured on the server. Update ADMIN_PASSWORD in backend/.env directly.',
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

  process.env.ADMIN_PASSWORD = trimmedNew;

  try {
    const content = await fs.readFile(ENV_PATH, 'utf8');
    const lines = content.split(/\r?\n/);
    let updated = false;
    const nextLines = lines.map((line) => {
      if (line.startsWith('ADMIN_PASSWORD=')) {
        updated = true;
        return `ADMIN_PASSWORD=${trimmedNew}`;
      }
      return line;
    });
    if (!updated) nextLines.push(`ADMIN_PASSWORD=${trimmedNew}`);
    await fs.writeFile(ENV_PATH, nextLines.join('\n'), 'utf8');
  } catch {
    // Non-fatal if running in read-only/env-injected hosting; process.env is updated.
  }

  return res.json({
    ok: true,
    message: 'Admin password updated successfully. You can now sign in with the new password.',
  });
}
