import crypto from 'node:crypto';

export const RATE_LIMITS_COLLECTION = 'rateLimits';

const TEN_MIN_MS = 10 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const defaultMemoryBuckets = new Map();

function getRateLimitSalt() {
  return (
    process.env.RATE_LIMIT_SALT ||
    process.env.JWT_SECRET ||
    'eswar-academy-rate-limit-fallback'
  );
}

export function getClientIp(req) {
  const xff = req?.headers?.['x-forwarded-for'];
  let rawIp = '';

  if (typeof xff === 'string' && xff.trim()) {
    rawIp = xff.split(',')[0].trim();
  } else if (Array.isArray(xff) && xff.length > 0) {
    rawIp = String(xff[0]).split(',')[0].trim();
  }

  if (!rawIp) {
    rawIp = String(req?.ip || req?.socket?.remoteAddress || 'unknown').trim();
  }

  if (rawIp.startsWith('::ffff:')) {
    rawIp = rawIp.slice(7);
  }

  return rawIp || 'unknown';
}

export function hashIdentifier(namespace, value) {
  return crypto
    .createHash('sha256')
    .update(`${getRateLimitSalt()}:${namespace}:${String(value || '')}`)
    .digest('hex');
}

function buildWindowSpecs(ipHash, phoneHash, nowMs) {
  const bucket10m = Math.floor(nowMs / TEN_MIN_MS);
  const bucket24h = Math.floor(nowMs / ONE_DAY_MS);
  const bucket1h = Math.floor(nowMs / ONE_HOUR_MS);

  return [
    {
      id: `ip10m_${ipHash}_${bucket10m}`,
      keyType: 'ip_10m',
      limit: 5,
      windowMs: TEN_MIN_MS,
      bucket: bucket10m,
      expiresAtMs: (bucket10m + 1) * TEN_MIN_MS + 5 * 60 * 1000,
    },
    {
      id: `ip24h_${ipHash}_${bucket24h}`,
      keyType: 'ip_24h',
      limit: 20,
      windowMs: ONE_DAY_MS,
      bucket: bucket24h,
      expiresAtMs: (bucket24h + 1) * ONE_DAY_MS + ONE_HOUR_MS,
    },
    {
      id: `ph1h_${phoneHash}_${bucket1h}`,
      keyType: 'phone_1h',
      limit: 3,
      windowMs: ONE_HOUR_MS,
      bucket: bucket1h,
      expiresAtMs: (bucket1h + 1) * ONE_HOUR_MS + 15 * 60 * 1000,
    },
  ];
}

function applyMemoryRateLimits(specs, nowMs, memoryBuckets) {
  for (const [key, entry] of memoryBuckets.entries()) {
    if (entry.expiresAtMs <= nowMs) {
      memoryBuckets.delete(key);
    }
  }

  const exceeded = [];
  for (const spec of specs) {
    const existing = memoryBuckets.get(spec.id);
    const count = existing ? existing.count : 0;
    if (count >= spec.limit) {
      exceeded.push(spec);
    }
  }

  if (exceeded.length > 0) {
    const retryAfterSeconds = Math.max(
      ...exceeded.map((spec) =>
        Math.max(1, Math.ceil(((spec.bucket + 1) * spec.windowMs - nowMs) / 1000))
      )
    );
    return {
      allowed: false,
      retryAfterSeconds,
      exceededKeyTypes: exceeded.map((spec) => spec.keyType),
    };
  }

  for (const spec of specs) {
    const existing = memoryBuckets.get(spec.id);
    memoryBuckets.set(spec.id, {
      count: (existing ? existing.count : 0) + 1,
      expiresAtMs: spec.expiresAtMs,
    });
  }

  return { allowed: true };
}

export async function checkAndConsumeEnquiryRateLimits({
  firestore,
  clientIp,
  phone,
  nowMs = Date.now(),
  memoryBuckets = defaultMemoryBuckets,
}) {
  const ipHash = hashIdentifier('ip', clientIp);
  const phoneHash = hashIdentifier('phone', phone);
  const specs = buildWindowSpecs(ipHash, phoneHash, nowMs);

  try {
    if (!firestore) {
      const memResult = applyMemoryRateLimits(specs, nowMs, memoryBuckets);
      return {
        ...memResult,
        ipHashPrefix: ipHash.slice(0, 12),
      };
    }

    const col = firestore.collection(RATE_LIMITS_COLLECTION);
    const result = await firestore.runTransaction(async (tx) => {
      const refs = specs.map((spec) => col.doc(spec.id));
      const snaps = await tx.getAll(...refs);

      const exceeded = [];
      const currentCounts = snaps.map((snap, idx) => {
        const count = snap.exists ? Number(snap.data()?.count || 0) : 0;
        if (count >= specs[idx].limit) {
          exceeded.push(specs[idx]);
        }
        return count;
      });

      if (exceeded.length > 0) {
        const retryAfterSeconds = Math.max(
          ...exceeded.map((spec) =>
            Math.max(1, Math.ceil(((spec.bucket + 1) * spec.windowMs - nowMs) / 1000))
          )
        );
        return {
          allowed: false,
          retryAfterSeconds,
          exceededKeyTypes: exceeded.map((spec) => spec.keyType),
        };
      }

      const nowDate = new Date(nowMs);
      specs.forEach((spec, idx) => {
        tx.set(
          refs[idx],
          {
            keyType: spec.keyType,
            bucket: spec.bucket,
            count: currentCounts[idx] + 1,
            updatedAt: nowDate,
            expiresAt: new Date(spec.expiresAtMs),
          },
          { merge: true }
        );
      });

      return { allowed: true };
    });

    return {
      ...result,
      ipHashPrefix: ipHash.slice(0, 12),
    };
  } catch (err) {
    console.error('[RateLimit] Check failed — failing open:', {
      ipHashPrefix: ipHash.slice(0, 12),
      message: err?.message,
      code: err?.code,
      stack: err?.stack,
    });
    return {
      allowed: true,
      failedOpen: true,
      ipHashPrefix: ipHash.slice(0, 12),
    };
  }
}
