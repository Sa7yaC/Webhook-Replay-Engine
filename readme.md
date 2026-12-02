# HookPal (Webhook Replay Engine)

A full-stack webhook capture, inspection, observability, and safe replay platform — featuring the official [`@hookpal/sdk`](https://www.npmjs.com/package/@hookpal/sdk) Express middleware, an SSRF-protected Node.js/PostgreSQL backend, and a React dashboard with dark/light theme support.

```text
Incoming Webhook ──▶ Your Express App (@hookpal/sdk)
                            │
                            ▼  POST /api/v1/ingest (SHA-256 Project API Key)
                     HookPal Backend + PostgreSQL
                            │
          ┌─────────────────┴─────────────────┐
          ▼                                   ▼
   Inspect Payloads                    Safe Replay Engine
  (Headers, Body, Metrics)        (SSRF-checked + Method-preserving)
```

---

## Key Features

- **`@hookpal/sdk` Express Middleware** ([`sdk/`](./sdk)):
  - Mount once on any Express 4/5 router (`app.use('/webhooks', hookPal(...))`) without modifying your existing webhook handlers or consuming raw request streams.
  - Supports **Non-blocking mode** (default `blocking: false`, dispatches in the background or on `res.on('finish')`) and **Blocking mode** (`blocking: true`).
  - Automatic header sanitization (`Authorization`, `Cookie`, `Set-Cookie`, `Proxy-Authorization` stripped), bounded retries with exponential backoff, and 20 KB payload limit enforcement.
- **Multi-Project Isolation & API Keys**:
  - Each verified user gets a project (`publicId`: `project_...`) and can generate/revoke `hp_live_...` API keys stored as **SHA-256 hashes** in PostgreSQL.
- **Authentication & Email Verification**:
  - Cookie-based sessions, Argon2id password hashing, password reset flow, and **Resend** email verification (`POST /api/v1/auth/verify-email` / `resend-verification`) so accounts require inbox confirmation before signing in.
- **SSRF-Protected Replay Engine**:
  - Replays stored webhooks while preserving the original HTTP method (`POST`, `PUT`, `PATCH`, etc.).
  - Validates destination URLs (`http`/`https` only), resolves DNS safely, blocks loopback and private IP ranges (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.169.254`), disables automatic redirects, and enforces a 10-second timeout.
- **Observability Dashboard & Docs**:
  - React + Vite frontend with interactive Webhook Activity line charts, Event Overview donut breakdown, live payload/headers/response inspector, API Key management, dark/light theme switcher, and `/docs` developer documentation.

---

## Quickstart with `@hookpal/sdk`

```bash
npm install @hookpal/sdk
```

```javascript
import express from 'express';
import { hookPal } from '@hookpal/sdk';

const app = express();
app.use(express.json());

app.use(
  '/webhooks',
  hookPal({
    apiKey: process.env.HOOKPAL_API_KEY,
    projectId: process.env.HOOKPAL_PROJECT_ID,
    endpoint: process.env.HOOKPAL_ENDPOINT || 'http://localhost:3000',
  })
);

app.post('/webhooks/stripe', (req, res) => {
  res.status(200).json({ received: true });
});

app.listen(4000);
```

See [sdk/README.md](./sdk/README.md) for all SDK configuration options and manual `HookPalClient.capture()` usage.

---

## API Overview (`/api/v1`)

### Authentication
- `POST /api/v1/auth/register` — Create an account & send verification email via Resend
- `POST /api/v1/auth/verify-email` — Verify email token and start session
- `POST /api/v1/auth/resend-verification` — Resend verification email
- `POST /api/v1/auth/login` — Sign in (requires verified email)
- `POST /api/v1/auth/logout` — Destroy session cookie
- `GET /api/v1/auth/me` — Get current authenticated user
- `POST /api/v1/auth/forgot-password` / `POST /api/v1/auth/reset-password`

### Projects & API Keys
- `GET /api/v1/projects` — List user projects
- `GET /api/v1/projects/:projectId/keys` — List API keys (prefix + metadata)
- `POST /api/v1/projects/:projectId/keys` — Generate a new `hp_live_...` API key
- `DELETE /api/v1/projects/:projectId/keys/:keyId` — Revoke an API key

### Ingestion, Webhooks & Replays
- `POST /api/v1/ingest` — SDK ingestion endpoint (`Authorization: Bearer hp_live_...` or `x-api-key`)
- `POST /api/v1/webhook/:id` — Direct webhook capture endpoint
- `GET /api/v1/webhook` / `GET /api/v1/webhook/:id` — List and inspect captured webhooks
- `POST /api/v1/webhook/:id/replay` — Replay a stored webhook to a validated `targetUrl`
- `GET /api/v1/webhook/:id/replay` — View replay history
- `GET /api/v1/metrics` — Aggregated dashboard stats and timeline

---

## Running Locally

### 1. Backend + PostgreSQL (Docker Compose)

Configure `backend/.env` using `backend/.env.example`:

```env
PORT=3000
CORS_ORIGIN="http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
DATABASE_URL="postgresql://postgres:postgres@db:5432/webhook_db"
SESSION_COOKIE_NAME=hookpal_session
SESSION_MAX_AGE_DAYS=7
FRONTEND_URL=http://localhost:5173
COOKIE_SAMESITE=lax
LOG_DEV_EMAILS=true
RESEND_API_KEY="re_your_resend_api_key"
RESEND_FROM_EMAIL="HookPal <onboarding@resend.dev>"
```

Start the backend and database:

```bash
docker compose up --build
```

Backend runs at `http://localhost:3000`.

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

---

## Testing

- **SDK tests** (Node built-in test runner):
  ```bash
  cd sdk
  npm test
  ```
- **Backend auth & ingestion tests**:
  ```bash
  cd backend
  npm test
  ```
- **Frontend production build**:
  ```bash
  cd frontend
  npm run build
  ```

---

## Project Structure

```text
Webhook-Replay-Engine/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── controllers/      # auth, ingest, metrics, project, replay, webhook
│   │   ├── middleware/       # apiKey, auth, rateLimit
│   │   ├── routes/           # auth, metrics, project, replay, webhook
│   │   ├── services/         # auth, email (Resend), session
│   │   └── utils/            # apiKey, hashing, jwt, password, prisma, urlSecurity, validation
│   ├── test/
│   ├── app.js
│   └── server.js
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/       # AnalyticsSection, LineChart, DonutChart, SettingsView, Switch, ...
│       ├── context/          # AuthContext
│       ├── pages/            # LandingPage, Docs, Dashboard, Login, Register, VerifyEmail, ...
│       └── services/         # authApi, webhookApi
├── sdk/                      # @hookpal/sdk npm package
│   ├── examples/express-example/
│   ├── src/
│   ├── tests/
│   ├── package.json
│   └── README.md
├── docker-compose.yml
└── readme.md
```

## License

MIT
