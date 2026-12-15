import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({
  path: path.resolve(__dirname, '.env'),
});

import { store } from './config/store.js';
import { warnIfRateLimitSaltMissing } from './services/rateLimitService.js';
import { warnIfWhatsAppSecretMissing } from './routes/whatsappRoutes.js';

warnIfRateLimitSaltMissing();
warnIfWhatsAppSecretMissing();

import authRoutes from './routes/authRoutes.js';
import enquiryRoutes from './routes/enquiryRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import whatsappRoutes from './routes/whatsappRoutes.js';
import videoRoutes from './routes/videoRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

const app = express();

const PORT = Number(process.env.PORT) || 5000;

app.set('trust proxy', 1);

// ==========================================
// 1. CORS CONFIGURATION
// ==========================================

const defaultOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',

  // Production Frontend
  'https://eswararmypoliceacademysince2016-ivstd9wh9.vercel.app',

  // Other Frontend Deployments
  'https://eswararmypoliceacademysince2016.vercel.app',
  'https://ewar-army-police-academy.vercel.app',
  'https://ewar-army-police-academy.netlify.app',
];

// Environment variable origins
const envOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

// Combine allowed origins
const allowedOrigins = Array.from(
  new Set([
    ...defaultOrigins,
    ...envOrigins,
  ])
);

// Netlify preview URLs
const netlifyPreviewRegex =
  /^https:\/\/[a-z0-9-]+--ewar-army-police-academy\.netlify\.app$/i;

// Vercel preview URLs
const vercelPreviewRegex =
  /^https:\/\/(?:ewar|eswar)[a-z0-9-]*\.vercel\.app$/i;

// CORS Options
const corsOptions = {
  origin(origin, callback) {
    const normalizedOrigin = origin
      ? origin.trim().replace(/\/$/, '')
      : '';

    if (
      !normalizedOrigin ||
      allowedOrigins.includes(normalizedOrigin) ||
      vercelPreviewRegex.test(normalizedOrigin)
    ) {
      return callback(null, true);
    }

    console.error('[CORS] Blocked Origin:', origin);

    // Do not throw from the origin callback. Throwing here causes Express /
    // Vercel to turn the preflight into a generic 500 response without CORS
    // headers, which hides the actual rejection from the browser.
    return callback(null, false);
  },

  methods: [
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'OPTIONS',
  ],

  allowedHeaders: [
    'Content-Type',
    'Authorization',
  ],

  credentials: true,

  optionsSuccessStatus: 204,
};

// Apply CORS middleware (before helmet, store init, and all routes)
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// ==========================================
// 2. SECURITY & BODY PARSER
// ==========================================

app.use(
  helmet({
    crossOriginResourcePolicy: false,
  })
);

const globalJsonParser = express.json({
  limit: '2mb',
});

app.use((req, res, next) => {
  if (
    req.method === 'POST' &&
    (req.path === '/api/enquiries/public' || req.path === '/api/whatsapp/webhook')
  ) {
    return next();
  }
  return globalJsonParser(req, res, next);
});

// ==========================================
// 3. FIREBASE / STORE INITIALIZATION
// ==========================================

// Public Cache-Control headers for burst resilience on CDN/browsers
app.use(['/api/settings', '/api/announcements', '/api/videos'], (req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/admin') && !req.path.endsWith('/stream')) {
    res.set('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
  }
  next();
});

// Ensure Firebase initialization before API requests
app.use(async (_req, res, next) => {
  try {
    await store.init();
    next();
  } catch (err) {
    console.error('[Store Initialization Error]', err);
    res.status(503).json({
      success: false,
      error: 'Service temporarily warming up. Please try again in a moment.',
    });
  }
});

// ==========================================
// 4. FAVICON ROUTES
// ==========================================

app.get(
  ['/favicon.ico', '/favicon.png'],
  (_req, res) => {
    res.status(204).end();
  }
);

// ==========================================
// 5. ROOT API STATUS
// ==========================================

app.get('/', (_req, res) => {
  res.json({
    service: 'eswar-academy-api',
    status: 'running',
    storageMode: store.getMode(),
    health: '/api/health',
  });
});

// ==========================================
// 6. HEALTH CHECK
// ==========================================

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'eswar-academy-api',
    storageMode: store.getMode(),
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// 7. API ROUTES
// ==========================================

// Authentication
app.use('/api/auth', authRoutes);

// Enquiries
app.use('/api/enquiries', enquiryRoutes);

// Academy Settings
app.use('/api/settings', settingsRoutes);

// Chat
app.use('/api/chat', chatRoutes);

// WhatsApp
app.use('/api/whatsapp', whatsappRoutes);

// Academy Videos
app.use('/api/videos', videoRoutes);

// Daily Announcements & Defence Vacancies
app.use('/api/announcements', announcementRoutes);

// Instant Coach Enquiry Notifications
app.use('/api/notifications', notificationRoutes);

// ==========================================
// 8. 404 HANDLER
// ==========================================

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: 'API route not found',
  });
});

// ==========================================
// 9. GLOBAL ERROR HANDLER
// ==========================================

app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);

  const status =
    err.type === 'entity.parse.failed'
      ? 400
      : err.message?.startsWith('CORS blocked:')
        ? 403
        : 500;

  const message =
    err.type === 'entity.parse.failed'
      ? 'Invalid JSON request payload.'
      : status === 500
        ? 'Temporary server error. Please try again shortly.'
        : err.message || 'Request failed';

  res.status(status).json({
    success: false,
    error: message,
  });
});

process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]', err);
});

// ==========================================
// 10. LOCAL SERVER
// ==========================================

if (!process.env.VERCEL) {
  await store.init();

  const server = app.listen(PORT, () => {
    console.log(
      `[Server] ESWAR ARMY AND POLICE ACADEMY API listening on http://localhost:${PORT}`
    );
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[Server] Port ${PORT} is already in use.`
      );

      process.exit(1);
    }

    throw err;
  });
}

// ==========================================
// 11. VERCEL EXPORT
// ==========================================

export default app;
