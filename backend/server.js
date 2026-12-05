import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '.env') });

import { store } from './config/store.js';
import authRoutes from './routes/authRoutes.js';
import enquiryRoutes from './routes/enquiryRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import whatsappRoutes from './routes/whatsappRoutes.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.set('trust proxy', 1);

const defaultOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://eswararmypoliceacademysince2016.vercel.app',
  'https://ewar-army-police-academy.vercel.app',
  'https://ewar-army-police-academy.netlify.app',
];

const envOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));
const netlifyPreviewRegex = /^https:\/\/[a-z0-9-]+--ewar-army-police-academy\.netlify\.app$/i;
const vercelPreviewRegex = /^https:\/\/(?:ewar|eswar)[a-z0-9-]*\.vercel\.app$/i;

const corsOptions = {
  origin(origin, callback) {
    const normalizedOrigin = origin
      ? origin.trim().replace(/\/$/, '')
      : '';
    if (
      !normalizedOrigin ||
      allowedOrigins.includes(normalizedOrigin) ||
      netlifyPreviewRegex.test(normalizedOrigin) ||
      vercelPreviewRegex.test(normalizedOrigin)
    ) {
      return callback(null, true);
    }
    // Return a normal CORS rejection instead of throwing. Throwing here can
    // make Vercel return a generic 500 response without CORS headers.
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(express.json({ limit: '1mb' }));

// Ensure Firebase/store initialization completes before handling requests (serverless-safe)
app.use(async (_req, _res, next) => {
  try {
    await store.init();
    next();
  } catch (err) {
    next(err);
  }
});

// Prevent browser favicon requests on API root from returning 404 errors
app.get(['/favicon.ico', '/favicon.png'], (_req, res) => {
  res.status(204).end();
});

// Root API status
app.get('/', (_req, res) => {
  res.json({
    service: 'eswar-academy-api',
    status: 'running',
    storageMode: store.getMode(),
    health: '/api/health',
  });
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'eswar-academy-api',
    storageMode: store.getMode(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/whatsapp', whatsappRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

app.use((err, _req, res, _next) => {
  const status = err.message?.startsWith('CORS blocked:') ? 403 : 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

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
        `[Server] Port ${PORT} is already in use. Stop the existing server or set a different PORT in backend/.env.`
      );
      process.exit(1);
    }
    throw err;
  });
}

export default app;
