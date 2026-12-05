# ESWAR ARMY AND POLICE ACADEMY — Website, AI Enquiry Assistant & Admin Dashboard

A full-stack React + Node.js/Express application built from `ESWAR_Academy_AI_WhatsApp_Project_Guide.md`.

## Features

- **Bilingual Public Website (English & Tamil / தமிழ்)**:
  - Academy overview, Police Training, Army Training, and SSC Coaching sections.
  - Configurable academy details (fees, timings, eligibility, address, opening hours) — never displays invented values.
  - Google Maps location link (`https://maps.app.goo.gl/K5pD86WKWCwFrZ2i6`).
  - Consent-first Student Enquiry Form.
- **Interactive AI Enquiry Assistant (WhatsApp Simulator)**:
  - Bilingual English & Tamil conversational flow modeled on the project guide.
  - Answers grounded strictly in admin-confirmed academy settings and FAQs.
  - Guided student enquiry collection with explicit consent and human-support handoff.
  - Uses OpenAI API when `OPENAI_API_KEY` is configured, with a built-in grounded fallback engine for immediate local testing.
- **Password-Protected Admin Dashboard**:
  - Summary metrics (Total, New, Followed-up, Admitted, Human Handoff requests).
  - Searchable, filterable enquiry table (by Police / Army / SSC and status).
  - Detailed enquiry view with conversation transcript, status updates (`New`, `Contacted`, `Follow-up`, `Admitted`, `Closed`), staff notes, and data correction/deletion support.
  - Editable Academy Settings & FAQs plus Chatbot Enable/Disable toggle.
- **Meta WhatsApp Cloud API Ready**:
  - Includes `GET/POST /api/whatsapp/webhook` with verification token check and duplicate message ID deduplication.

## Quick Start

1. **Install dependencies** (from `eswar-academy-ai/`):
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. **Configure environment**:
   Copy `.env.example` to `backend/.env` and set your `ADMIN_PASSWORD` and `JWT_SECRET`.
   - *Database*: Uses **Firebase Admin SDK (Cloud Firestore)** via `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (or `FIREBASE_SERVICE_ACCOUNT_JSON` / `FIREBASE_SERVICE_ACCOUNT_BASE64`) in `backend/.env` or Vercel/Render environment variables. If omitted locally, it uses a read-safe in-memory store (no `db.json` file writes, compatible with read-only serverless environments like Vercel).
3. **Run frontend and backend separately**:
   - **Backend API** (terminal 1, in `backend/`): `npm run dev` -> `http://localhost:5000`
   - **Frontend Web App** (terminal 2, in `frontend/`): `npm run dev` -> `http://localhost:5173` (configured via `VITE_API_URL=http://localhost:5000` in `frontend/.env`)
 