# @hookpal/sdk

Official Node.js SDK and Express middleware for **HookPal** — capture, inspect, monitor, and replay webhooks directly from your application.

---

## Features

- **Automatic Express Middleware**: Seamlessly intercept and forward incoming webhook requests to HookPal without touching existing controller logic.
- **Non-Destructive Stream Handling**: Compatible with `express.json()`, `express.raw()`, and third-party webhook signature verifiers. Does not consume or corrupt request streams.
- **Asynchronous Non-Blocking Mode**: Captured webhooks are dispatched in the background with zero latency penalty to customer webhook senders.
- **Optional Blocking Mode**: Confirm ingestion receipt before proceeding when strict guarantees are required.
- **Resilient Delivery**: Bounded retries with exponential backoff and jitter for transient network hiccups.
- **Security-First**: Automatic header sanitization (strips `Authorization`, cookies, etc.), client-side payload size enforcement (20 KB limit), and SHA-256 hashed API keys.
- **Zero Heavy Dependencies**: Lightweight, built natively on Node.js standard libraries.

---

## Installation

```bash
npm install @hookpal/sdk
```

*Requires Node.js 18.0.0 or higher.*

---

## Quickstart

### 1. Configure Environment Variables

```env
HOOKPAL_API_KEY=hp_live_your_project_api_key
HOOKPAL_PROJECT_ID=project_your_project_id
HOOKPAL_ENDPOINT=https://api.hookpal.cloud # Or http://localhost:3000 during local dev
```

### 2. Register Middleware in Express

```javascript
import express from 'express';
import { hookPal } from '@hookpal/sdk';

const app = express();

// Standard body parser
app.use(express.json());

// Register HookPal capture middleware on your webhook routes
app.use(
  '/webhooks',
  hookPal({
    apiKey: process.env.HOOKPAL_API_KEY,
    projectId: process.env.HOOKPAL_PROJECT_ID,
  })
);

// Your existing webhook handler - untouched!
app.post('/webhooks/stripe', (req, res) => {
  console.log('Received Stripe event:', req.body);
  res.status(200).json({ received: true });
});

app.listen(3000);
```

---

## Manual Event Capture

If you prefer explicit capture rather than mounting middleware across an entire route prefix:

```javascript
import { HookPalClient } from '@hookpal/sdk';

const client = new HookPalClient({
  apiKey: process.env.HOOKPAL_API_KEY,
  projectId: process.env.HOOKPAL_PROJECT_ID,
});

app.post('/custom-webhook', async (req, res) => {
  // Capture event
  await client.capture({
    request: req,
    event: 'payment.completed', // Optional event label
  });

  res.status(200).json({ ok: true });
});
```

---

## Configuration Options

`HookPalClient` and `hookPal(options)` accept:

| Option | Type | Default | Description |
|---|---|---|---|
| `apiKey` | `string` | `process.env.HOOKPAL_API_KEY` | Project API key (`hp_live_...`) |
| `projectId` | `string` | `process.env.HOOKPAL_PROJECT_ID` | HookPal project identifier |
| `endpoint` | `string` | `http://localhost:3000` | HookPal API base URL |
| `enabled` | `boolean` | `true` | Set `false` to disable capture (e.g., in unit tests) |
| `blocking` | `boolean` | `false` | `false` = asynchronous non-blocking; `true` = wait for HookPal receipt |
| `captureMethods`| `string[]`| `['POST', 'PUT', 'PATCH']` | HTTP methods eligible for capture |
| `maxPayloadSize`| `number` | `20480` (20 KB) | Maximum payload byte size before rejecting |
| `timeout` | `number` | `3000` (ms) | Ingestion request timeout |
| `retries` | `number` | `2` | Number of retry attempts on network error |
| `retryDelay` | `number` | `150` (ms) | Base backoff delay |
| `onError` | `function`| `null` | Error callback `(error) => {}` for capture failures |

---

## Content Types & Raw Signatures

- **JSON (`application/json`)**: Fully supported. Captures the parsed object structure.
- **Raw Webhook Verification (e.g., Stripe, Svix, GitHub)**:
  When using `express.json({ verify: (req, res, buf) => { req.rawBody = buf; } })`, HookPal safely captures `req.rawBody` without altering the buffer.
- **URL Encoded (`application/x-www-form-urlencoded`)**: Supported.
- **Multipart / Binary**: If an unhandled binary payload arrives, HookPal records payload metadata without corrupting incoming streams.

---

## Non-Blocking vs. Blocking Modes

- **Non-blocking (default, recommended)**:
  The SDK captures requests and dispatches them in the background. If HookPal is temporarily unreachable, your application's webhook handler continues executing normally with zero latency impact.
- **Blocking**:
  When `blocking: true` is configured, `capture()` or `hookPal()` awaits acknowledgment from the HookPal ingestion server. If HookPal returns an error, it is surfaced to `onError` or Express `next(err)`.

---

## Security

1. **Credentials**: Never commit `HOOKPAL_API_KEY` to source control. HookPal stores only SHA-256 hashes of API keys on the server.
2. **Sanitization**: Original `Authorization`, `Cookie`, `Set-Cookie`, and proxy headers are stripped before transmitting webhook data to HookPal.
3. **Payload Limits**: Payloads exceeding 20 KB are rejected to prevent memory exhaustion and denial of service.
4. **Data Isolation**: Captured webhooks are scoped strictly to the authenticated project.

---

## License

MIT
