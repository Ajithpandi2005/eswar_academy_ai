import crypto from 'node:crypto';

export const RATE_LIMITS_COLLECTION = 'rateLimits';

const TEN_MIN_MS = 10 * 60 * 1000;
const FIFTEEN_MIN_MS = 15 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_IP_10M_LIMIT = 10;
export const DEFAULT_IP_24H_LIMIT = 50;
export const DEFAULT_PHONE_1H_LIMIT = 3;

export const DEFAULT_ADMIN_IP_15M_LIMIT = 5;
export const DEFAULT_ADMIN_ACCT_15M_LIMIT = 5;

export const DEFAULT_CHAT_IP_10M_LIMIT = 20;
export const DEFAULT_CHAT_IP_24H_LIMIT = 200;
export const DEFAULT_CHAT_SESSION_1H_LIMIT = 30;

export const DEFAULT_WA_SENDER_1H_LIMIT = 30;
export const DEFAULT_CHAT_DAILY_GLOBAL_CAP = 2000;

const defaultMemoryBuckets = new Map();
let warnedMissingProdSalt = false;

function parsePositiveIntEnv(name, fallback) {
  const parsed = Number(process.env[name]);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function getRateLimitThresholds() {
  return {
    ip10m: parsePositiveIntEnv('RATE_LIMIT_IP_10M', DEFAULT_IP_10M_LIMIT),
    ip24h: parsePositiveIntEnv('RATE_LIMIT_IP_24H', DEFAULT_IP_24H_LIMIT),
    phone1h: parsePositiveIntEnv('RATE_LIMIT_PHONE_1H', DEFAULT_PHONE_1H_LIMIT),
    adminIp15m: parsePositiveIntEnv('RATE_LIMIT_ADMIN_IP_15M', DEFAULT_ADMIN_IP_15M_LIMIT),
    adminAcct15m: parsePositiveIntEnv('RATE_LIMIT_ADMIN_ACCT_15M', DEFAULT_ADMIN_ACCT_15M_LIMIT),
    chatIp10m: parsePositiveIntEnv('RATE_LIMIT_CHAT_IP_10M', DEFAULT_CHAT_IP_10M_LIMIT),
    chatIp24h: parsePositiveIntEnv('RATE_LIMIT_CHAT_IP_24H', DEFAULT_CHAT_IP_24H_LIMIT),
    chatSession1h: parsePositiveIntEnv('RATE_LIMIT_CHAT_SESSION_1H', DEFAULT_CHAT_SESSION_1H_LIMIT),
    waSender1h: parsePositiveIntEnv('RATE_LIMIT_WA_SENDER_1H', DEFAULT_WA_SENDER_1H_LIMIT),
    chatDailyGlobalCap: parsePositiveIntEnv(
      'CHAT_DAILY_GLOBAL_CAP',
      DEFAULT_CHAT_DAILY_GLOBAL_CAP
    ),
  };
}

export function warnIfRateLimitSaltMissing({ reset = false } = {}) {
  if (reset) warnedMissingProdSalt = false;
  if (
    process.env.VERCEL &&
    !String(process.env.RATE_LIMIT_SALT || '').trim() &&
    !warnedMissingProdSalt
  ) {
    warnedMissingProdSalt = true;
    console.warn(
      '[RateLimit] WARNING: RATE_LIMIT_SALT is not set in production (VERCEL). Set a dedicated RATE_LIMIT_SALT environment variable rather than relying on fallback hashing.'
    );
  }
}

function getRateLimitSalt() {
  const explicitSalt = String(process.env.RATE_LIMIT_SALT || '').trim();
  if (explicitSalt) return explicitSalt;
  warnIfRateLimitSaltMissing();
  return process.env.JWT_SECRET || 'eswar-academy-rate-limit-fallback';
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

function makeFixedWindowSpec({ prefix, hash, keyType, limit, windowMs, nowMs, ttlMarginMs }) {
  const bucket = Math.floor(nowMs / windowMs);
  return {
    id: `${prefix}_${hash}_${bucket}`,
    keyType,
    limit,
    windowMs,
    bucket,
    expiresAtMs: (bucket + 1) * windowMs + ttlMarginMs,
  };
}

function buildEnquiryWindowSpecs(clientIp, phone, nowMs) {
  const limits = getRateLimitThresholds();
  const ipHash = hashIdentifier('ip', clientIp);
  const phoneHash = hashIdentifier('phone', phone);

  return {
    ipHashPrefix: ipHash.slice(0, 12),
    specs: [
      makeFixedWindowSpec({
        prefix: 'ip10m',
        hash: ipHash,
        keyType: 'ip_10m',
        limit: limits.ip10m,
        windowMs: TEN_MIN_MS,
        nowMs,
        ttlMarginMs: 5 * 60 * 1000,
      }),
      makeFixedWindowSpec({
        prefix: 'ip24h',
        hash: ipHash,
        keyType: 'ip_24h',
        limit: limits.ip24h,
        windowMs: ONE_DAY_MS,
        nowMs,
        ttlMarginMs: ONE_HOUR_MS,
      }),
      makeFixedWindowSpec({
        prefix: 'ph1h',
        hash: phoneHash,
        keyType: 'phone_1h',
        limit: limits.phone1h,
        windowMs: ONE_HOUR_MS,
        nowMs,
        ttlMarginMs: 15 * 60 * 1000,
      }),
    ],
  };
}

function buildChatWindowSpecs(clientIp, sessionId, nowMs) {
  const limits = getRateLimitThresholds();
  const ipHash = hashIdentifier('chat_ip', clientIp);
  const sessHash = hashIdentifier('chat_session', sessionId);

  return {
    ipHashPrefix: ipHash.slice(0, 12),
    specs: [
      makeFixedWindowSpec({
        prefix: 'chatip10m',
        hash: ipHash,
        keyType: 'chat_ip_10m',
        limit: limits.chatIp10m,
        windowMs: TEN_MIN_MS,
        nowMs,
        ttlMarginMs: 5 * 60 * 1000,
      }),
      makeFixedWindowSpec({
        prefix: 'chatip24h',
        hash: ipHash,
        keyType: 'chat_ip_24h',
        limit: limits.chatIp24h,
        windowMs: ONE_DAY_MS,
        nowMs,
        ttlMarginMs: ONE_HOUR_MS,
      }),
      makeFixedWindowSpec({
        prefix: 'chatsess1h',
        hash: sessHash,
        keyType: 'chat_session_1h',
        limit: limits.chatSession1h,
        windowMs: ONE_HOUR_MS,
        nowMs,
        ttlMarginMs: 15 * 60 * 1000,
      }),
    ],
  };
}

function buildAdminLoginSpecs(clientIp, accountIdentifier, nowMs) {
  const limits = getRateLimitThresholds();
  const ipHash = hashIdentifier('admin_ip', clientIp);
  const normalizedAcct = String(accountIdentifier || '').trim().toLowerCase() || '__empty__';
  const acctHash = hashIdentifier('admin_acct', normalizedAcct);

  return {
    ipHashPrefix: ipHash.slice(0, 12),
    acctHashPrefix: acctHash.slice(0, 12),
    specs: [
      makeFixedWindowSpec({
        prefix: 'admip15m',
        hash: ipHash,
        keyType: 'admin_ip_15m',
        limit: limits.adminIp15m,
        windowMs: FIFTEEN_MIN_MS,
        nowMs,
        ttlMarginMs: 5 * 60 * 1000,
      }),
      makeFixedWindowSpec({
        prefix: 'admacct15m',
        hash: acctHash,
        keyType: 'admin_acct_15m',
        limit: limits.adminAcct15m,
        windowMs: FIFTEEN_MIN_MS,
        nowMs,
        ttlMarginMs: 5 * 60 * 1000,
      }),
    ],
  };
}

function applyMemoryWindowOps(specs, { incrementOnAllow, forceIncrement }, nowMs, memoryBuckets) {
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

  if (exceeded.length > 0 && !forceIncrement) {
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

  if (incrementOnAllow || forceIncrement) {
    for (const spec of specs) {
      const existing = memoryBuckets.get(spec.id);
      memoryBuckets.set(spec.id, {
        count: (existing ? existing.count : 0) + 1,
        expiresAtMs: spec.expiresAtMs,
      });
    }
  }

  return { allowed: true };
}

async function runWindowedRateLimit({
  firestore,
  specs,
  ipHashPrefix,
  nowMs,
  incrementOnAllow = true,
  forceIncrement = false,
  memoryBuckets = defaultMemoryBuckets,
  contextTag = 'RateLimit',
}) {
  try {
    if (!firestore) {
      const memResult = applyMemoryWindowOps(
        specs,
        { incrementOnAllow, forceIncrement },
        nowMs,
        memoryBuckets
      );
      return { ...memResult, ipHashPrefix };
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

      if (exceeded.length > 0 && !forceIncrement) {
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

      if (incrementOnAllow || forceIncrement) {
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
      }

      return { allowed: true, counts: currentCounts.map((c) => (incrementOnAllow || forceIncrement ? c + 1 : c)) };
    });

    return { ...result, ipHashPrefix };
  } catch (err) {
    console.error(`[${contextTag}] Check failed — failing open:`, {
      ipHashPrefix,
      message: err?.message,
      code: err?.code,
      stack: err?.stack,
    });
    return {
      allowed: true,
      failedOpen: true,
      ipHashPrefix,
    };
  }
}

export async function checkAndConsumeEnquiryRateLimits({
  firestore,
  clientIp,
  phone,
  nowMs = Date.now(),
  memoryBuckets = defaultMemoryBuckets,
}) {
  const { specs, ipHashPrefix } = buildEnquiryWindowSpecs(clientIp, phone, nowMs);
  return runWindowedRateLimit({
    firestore,
    specs,
    ipHashPrefix,
    nowMs,
    incrementOnAllow: true,
    memoryBuckets,
    contextTag: 'RateLimit:Enquiry',
  });
}

export async function checkAndConsumeChatRateLimits({
  firestore,
  clientIp,
  sessionId,
  nowMs = Date.now(),
  memoryBuckets = defaultMemoryBuckets,
}) {
  const { specs, ipHashPrefix } = buildChatWindowSpecs(clientIp, sessionId, nowMs);
  return runWindowedRateLimit({
    firestore,
    specs,
    ipHashPrefix,
    nowMs,
    incrementOnAllow: true,
    memoryBuckets,
    contextTag: 'RateLimit:Chat',
  });
}

export async function checkAdminLoginLockout({
  firestore,
  clientIp,
  accountIdentifier,
  nowMs = Date.now(),
  memoryBuckets = defaultMemoryBuckets,
}) {
  const { specs, ipHashPrefix, acctHashPrefix } = buildAdminLoginSpecs(
    clientIp,
    accountIdentifier,
    nowMs
  );
  const res = await runWindowedRateLimit({
    firestore,
    specs,
    ipHashPrefix,
    nowMs,
    incrementOnAllow: false,
    memoryBuckets,
    contextTag: 'RateLimit:AdminAuth',
  });
  return { ...res, acctHashPrefix };
}

export async function recordAdminLoginFailure({
  firestore,
  clientIp,
  accountIdentifier,
  nowMs = Date.now(),
  memoryBuckets = defaultMemoryBuckets,
}) {
  const { specs, ipHashPrefix, acctHashPrefix } = buildAdminLoginSpecs(
    clientIp,
    accountIdentifier,
    nowMs
  );
  const res = await runWindowedRateLimit({
    firestore,
    specs,
    ipHashPrefix,
    nowMs,
    incrementOnAllow: true,
    forceIncrement: true,
    memoryBuckets,
    contextTag: 'RateLimit:AdminAuth',
  });
  return { ...res, acctHashPrefix };
}

export async function resetAdminLoginFailures({
  firestore,
  clientIp,
  accountIdentifier,
  nowMs = Date.now(),
  memoryBuckets = defaultMemoryBuckets,
}) {
  const { specs, ipHashPrefix, acctHashPrefix } = buildAdminLoginSpecs(
    clientIp,
    accountIdentifier,
    nowMs
  );
  try {
    if (!firestore) {
      specs.forEach((spec) => memoryBuckets.delete(spec.id));
      return { reset: true, ipHashPrefix, acctHashPrefix };
    }
    const col = firestore.collection(RATE_LIMITS_COLLECTION);
    await Promise.all(specs.map((spec) => col.doc(spec.id).delete().catch(() => {})));
    return { reset: true, ipHashPrefix, acctHashPrefix };
  } catch (err) {
    console.error('[RateLimit:AdminAuth] Reset failed:', {
      ipHashPrefix,
      acctHashPrefix,
      message: err?.message,
    });
    return { reset: false, ipHashPrefix, acctHashPrefix };
  }
}

export async function checkAndConsumeWhatsAppSenderAiQuota({
  firestore,
  senderId,
  nowMs = Date.now(),
  memoryBuckets = defaultMemoryBuckets,
}) {
  const limit = getRateLimitThresholds().waSender1h;
  const senderHash = hashIdentifier('wa_sender', senderId);
  const bucket = Math.floor(nowMs / ONE_HOUR_MS);
  const docId = `wasnd1h_${senderHash}_${bucket}`;
  const expiresAtMs = (bucket + 1) * ONE_HOUR_MS + 15 * 60 * 1000;

  try {
    if (!firestore) {
      const existing = memoryBuckets.get(docId);
      const count = existing && existing.expiresAtMs > nowMs ? existing.count : 0;
      const noticeSent = Boolean(existing && existing.expiresAtMs > nowMs && existing.noticeSent);
      if (count >= limit) {
        if (!noticeSent) {
          memoryBuckets.set(docId, { count, noticeSent: true, expiresAtMs });
          return { allowed: false, shouldNotify: true, count, limit };
        }
        return { allowed: false, shouldNotify: false, count, limit };
      }
      memoryBuckets.set(docId, { count: count + 1, noticeSent, expiresAtMs });
      return { allowed: true, count: count + 1, limit };
    }

    const ref = firestore.collection(RATE_LIMITS_COLLECTION).doc(docId);
    const txRes = await firestore.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.exists ? snap.data() || {} : {};
      const count = Number(data.count || 0);
      const noticeSent = Boolean(data.noticeSent);
      const nowDate = new Date(nowMs);

      if (count >= limit) {
        if (!noticeSent) {
          tx.set(
            ref,
            {
              keyType: 'wa_sender_1h',
              bucket,
              count,
              noticeSent: true,
              updatedAt: nowDate,
              expiresAt: new Date(expiresAtMs),
            },
            { merge: true }
          );
          return { allowed: false, shouldNotify: true, count, limit };
        }
        return { allowed: false, shouldNotify: false, count, limit };
      }

      tx.set(
        ref,
        {
          keyType: 'wa_sender_1h',
          bucket,
          count: count + 1,
          noticeSent,
          updatedAt: nowDate,
          expiresAt: new Date(expiresAtMs),
        },
        { merge: true }
      );
      return { allowed: true, count: count + 1, limit };
    });

    return txRes;
  } catch (err) {
    console.error('[RateLimit:WhatsAppSender] Check failed — failing open:', {
      senderHashPrefix: senderHash.slice(0, 12),
      message: err?.message,
      code: err?.code,
    });
    return { allowed: true, failedOpen: true, limit };
  }
}

export async function checkAndConsumeGlobalOpenAiCap({
  firestore,
  nowMs = Date.now(),
  memoryBuckets = defaultMemoryBuckets,
}) {
  const cap = getRateLimitThresholds().chatDailyGlobalCap;
  const utcDay = new Date(nowMs).toISOString().slice(0, 10);
  const docId = `openai_global_${utcDay}`;
  const dayStartMs = Date.UTC(
    new Date(nowMs).getUTCFullYear(),
    new Date(nowMs).getUTCMonth(),
    new Date(nowMs).getUTCDate()
  );
  const expiresAtMs = dayStartMs + 2 * ONE_DAY_MS;
  const threshold80 = Math.ceil(cap * 0.8);

  try {
    let outcome;

    if (!firestore) {
      const existing = memoryBuckets.get(docId);
      const data = existing && existing.expiresAtMs > nowMs ? existing : { count: 0, warned80: false, warned100: false };
      if (data.count >= cap) {
        const triggerWarn100 = !data.warned100;
        if (triggerWarn100) {
          memoryBuckets.set(docId, { ...data, warned100: true, expiresAtMs });
        }
        outcome = { allowed: false, capReached: true, count: data.count, cap, utcDay, triggerWarn100 };
      } else {
        const nextCount = data.count + 1;
        const triggerWarn80 = nextCount >= threshold80 && !data.warned80;
        memoryBuckets.set(docId, {
          count: nextCount,
          warned80: data.warned80 || triggerWarn80,
          warned100: Boolean(data.warned100),
          expiresAtMs,
        });
        outcome = { allowed: true, count: nextCount, cap, utcDay, triggerWarn80 };
      }
    } else {
      const ref = firestore.collection(RATE_LIMITS_COLLECTION).doc(docId);
      outcome = await firestore.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.exists ? snap.data() || {} : {};
        const count = Number(data.count || 0);
        const warned80 = Boolean(data.warned80);
        const warned100 = Boolean(data.warned100);
        const nowDate = new Date(nowMs);

        if (count >= cap) {
          const triggerWarn100 = !warned100;
          if (triggerWarn100) {
            tx.set(
              ref,
              {
                keyType: 'openai_global_daily',
                day: utcDay,
                count,
                warned80,
                warned100: true,
                updatedAt: nowDate,
                expiresAt: new Date(expiresAtMs),
              },
              { merge: true }
            );
          }
          return { allowed: false, capReached: true, count, cap, utcDay, triggerWarn100 };
        }

        const nextCount = count + 1;
        const triggerWarn80 = nextCount >= threshold80 && !warned80;
        tx.set(
          ref,
          {
            keyType: 'openai_global_daily',
            day: utcDay,
            count: nextCount,
            warned80: warned80 || triggerWarn80,
            warned100,
            updatedAt: nowDate,
            expiresAt: new Date(expiresAtMs),
          },
          { merge: true }
        );
        return { allowed: true, count: nextCount, cap, utcDay, triggerWarn80 };
      });
    }

    if (outcome.triggerWarn80) {
      console.warn('[OpenAICap] WARNING: Daily global OpenAI usage reached 80% threshold', {
        utcDay,
        count: outcome.count,
        cap,
      });
    }
    if (outcome.triggerWarn100) {
      console.error('[OpenAICap] CRITICAL: Daily global OpenAI cap (100%) reached', {
        utcDay,
        count: outcome.count,
        cap,
      });
    }

    return outcome;
  } catch (err) {
    console.error('[OpenAICap] Global cap check failed — failing open:', {
      utcDay,
      message: err?.message,
      code: err?.code,
    });
    return { allowed: true, failedOpen: true, cap, utcDay };
  }
}
