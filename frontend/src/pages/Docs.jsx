import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import hookpalLogo from '../assets/hookpal-logo.png';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Search01Icon,
  Copy01Icon,
  CheckIcon,
  SourceCodeIcon,
  Activity01Icon,
  Shield01Icon,
  BookOpen01Icon
} from '@hugeicons/core-free-icons';
import './Docs.css';

function CodeBlock({ title, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="docs-code-block">
      <div className="docs-code-header">
        <span>{title}</span>
        <button type="button" onClick={handleCopy} className="docs-copy-btn">
          <HugeiconsIcon icon={copied ? CheckIcon : Copy01Icon} size={12} />
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="docs-code-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const DOC_GROUPS = [
  {
    id: 'getting-started',
    label: 'Getting Started',
    icon: BookOpen01Icon,
    desc: 'Core concepts, request lifecycle, and 2-minute Express setup.',
    items: [
      { id: 'what-is-hookpal', title: 'What is HookPal?' },
      { id: 'how-it-works', title: 'How It Works' },
      { id: 'quick-start', title: 'Quick Start' },
    ],
  },
  {
    id: 'sdk',
    label: '@hookpal/sdk',
    icon: SourceCodeIcon,
    desc: 'Middleware, manual capture, and client configuration options.',
    items: [
      { id: 'installation', title: 'Installation & Env' },
      { id: 'middleware', title: 'Express Middleware' },
      { id: 'manual-capture', title: 'Manual Capture' },
      { id: 'config-options', title: 'Configuration Options' },
    ],
  },
  {
    id: 'backend-security',
    label: 'API & Security',
    icon: Shield01Icon,
    desc: 'Project API keys, ingestion endpoint, and SSRF replay protections.',
    items: [
      { id: 'api-keys', title: 'Project API Keys' },
      { id: 'ingest-api', title: 'Ingestion Endpoint' },
      { id: 'replay-ssrf', title: 'Replay & SSRF Shield' },
    ],
  },
  {
    id: 'guides',
    label: 'Guides',
    icon: Activity01Icon,
    desc: 'Capture modes, payload limits, and troubleshooting tips.',
    items: [
      { id: 'capture-modes', title: 'Non-blocking vs Blocking' },
      { id: 'troubleshooting', title: 'Troubleshooting' },
    ],
  },
];

export default function Docs() {
  const { isAuthenticated } = useAuth();
  const [activeDoc, setActiveDoc] = useState('what-is-hookpal');
  const [searchQuery, setSearchQuery] = useState('');
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('hookpal_docs_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('hookpal_docs_theme', next ? 'dark' : 'light');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return DOC_GROUPS;
    return DOC_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          g.label.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [searchQuery]);

  const renderArticle = () => {
    switch (activeDoc) {
      case 'what-is-hookpal':
        return (
          <>
            <h1 className="docs-article-title">Getting Started with HookPal</h1>
            <p className="docs-article-lead">
              HookPal is a developer-first webhook monitoring, inspection, and safe replay platform. Install the Node.js SDK once to capture incoming webhooks directly from your Express application.
            </p>

            <div className="docs-section">
              <h2 className="docs-h2">Start here</h2>
              <p className="docs-p">
                Instead of pointing third-party providers to a separate proxy URL or reconstructing failed requests manually with <code>curl</code>, HookPal embeds cleanly inside your Express app via <code>@hookpal/sdk</code>.
              </p>
              <p className="docs-p">
                Every eligible request arriving on your webhook routes is automatically normalized, stripped of sensitive credentials, and forwarded to your HookPal project in PostgreSQL—without altering your existing controller response.
              </p>
            </div>

            <div className="docs-quick-links">
              <button type="button" onClick={() => setActiveDoc('how-it-works')} className="docs-quick-row">
                <span>How It Works</span>
                <span>↗</span>
              </button>
              <button type="button" onClick={() => setActiveDoc('quick-start')} className="docs-quick-row">
                <span>Quick Start</span>
                <span>↗</span>
              </button>
              <button type="button" onClick={() => setActiveDoc('middleware')} className="docs-quick-row">
                <span>Express Middleware Integration</span>
                <span>↗</span>
              </button>
            </div>
          </>
        );

      case 'how-it-works':
        return (
          <>
            <h1 className="docs-article-title">How It Works</h1>
            <p className="docs-article-lead">
              HookPal separates lightweight request capture in your application from persistence and SSRF-safe replay in the HookPal backend.
            </p>

            <div className="docs-section">
              <h2 className="docs-h2">Request Lifecycle</h2>
              <ol className="docs-list">
                <li><strong>Incoming Webhook:</strong> Stripe, GitHub, Shopify, or any provider sends an HTTP request to your Express app.</li>
                <li><strong>SDK Capture:</strong> The <code>hookPal()</code> middleware reads the method, route URL, sanitized headers, body, and timestamp without consuming streams needed downstream.</li>
                <li><strong>Secure Ingestion:</strong> The SDK sends the normalized payload to <code>POST /api/v1/ingest</code> authenticated with your <code>hp_live_</code> project API key.</li>
                <li><strong>Storage &amp; Inspection:</strong> HookPal verifies project ownership, stores the event in PostgreSQL, and displays it in your Dashboard.</li>
                <li><strong>Safe Replay:</strong> From the dashboard, replay any stored webhook to a target URL while preserving its original HTTP method and enforcing SSRF checks.</li>
              </ol>
            </div>
          </>
        );

      case 'quick-start':
        return (
          <>
            <h1 className="docs-article-title">Quick Start</h1>
            <p className="docs-article-lead">
              Integrate <code>@hookpal/sdk</code> into your Express application in under two minutes.
            </p>

            <div className="docs-section">
              <h2 className="docs-h2">1. Install the package</h2>
              <CodeBlock title="Terminal" code="npm install @hookpal/sdk" />

              <h2 className="docs-h2">2. Generate a Project API Key</h2>
              <p className="docs-p">
                Sign in to your HookPal Dashboard, open <strong>API Key</strong> in the sidebar, copy your <code>Project ID</code> (e.g. <code>project_xxxx</code>), and click <strong>Generate New API Key</strong>.
              </p>

              <h2 className="docs-h2">3. Configure Environment Variables</h2>
              <CodeBlock
                title=".env"
                code={`HOOKPAL_API_KEY=hp_live_your_project_api_key
HOOKPAL_PROJECT_ID=project_your_project_id
HOOKPAL_ENDPOINT=http://localhost:3000`}
              />

              <h2 className="docs-h2">4. Register the Express Middleware</h2>
              <CodeBlock
                title="server.js"
                code={`import express from "express";
import { hookPal } from "@hookpal/sdk";

const app = express();
app.use(express.json());

app.use(
  "/webhooks",
  hookPal({
    apiKey: process.env.HOOKPAL_API_KEY,
    projectId: process.env.HOOKPAL_PROJECT_ID,
    endpoint: process.env.HOOKPAL_ENDPOINT,
  })
);

app.post("/webhooks/payment", (req, res) => {
  console.log("Payment webhook received:", req.body);
  res.status(200).json({ success: true });
});

app.listen(3000);`}
              />
            </div>
          </>
        );

      case 'installation':
        return (
          <>
            <h1 className="docs-article-title">Installation &amp; Environment</h1>
            <p className="docs-article-lead">
              <code>@hookpal/sdk</code> is an ESM package compatible with Node.js 18.0.0+ and Express 4 / Express 5.
            </p>

            <div className="docs-section">
              <h2 className="docs-h2">Install via npm</h2>
              <CodeBlock title="Terminal" code="npm install @hookpal/sdk" />

              <h2 className="docs-h2">Environment Variables</h2>
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th>Variable</th>
                      <th>Required</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><code>HOOKPAL_API_KEY</code></td>
                      <td>Yes</td>
                      <td>Project API key starting with <code>hp_live_</code>.</td>
                    </tr>
                    <tr>
                      <td><code>HOOKPAL_PROJECT_ID</code></td>
                      <td>Yes</td>
                      <td>Your HookPal project public ID or numeric ID.</td>
                    </tr>
                    <tr>
                      <td><code>HOOKPAL_ENDPOINT</code></td>
                      <td>No</td>
                      <td>Base URL of your HookPal backend (defaults to <code>http://localhost:3000</code>).</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </>
        );

      case 'middleware':
        return (
          <>
            <h1 className="docs-article-title">Express Middleware</h1>
            <p className="docs-article-lead">
              The <code>hookPal(options)</code> middleware is the primary integration method for capturing incoming webhooks automatically.
            </p>

            <div className="docs-section">
              <h2 className="docs-h2">Body Parsing &amp; Raw Signatures</h2>
              <p className="docs-p">
                Mount <code>express.json()</code> before <code>hookPal()</code> for standard JSON webhooks. If you verify provider signatures using raw bytes (e.g. Stripe or GitHub), preserve <code>req.rawBody</code> using the <code>verify</code> hook—HookPal reads it without mutating the buffer.
              </p>
              <CodeBlock
                title="raw-signature.js"
                code={`app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.use(
  "/webhooks",
  hookPal({
    apiKey: process.env.HOOKPAL_API_KEY,
    projectId: process.env.HOOKPAL_PROJECT_ID,
  })
);`}
              />
              <p className="docs-p">
                If <code>hookPal()</code> is mounted before a body parser, it waits for <code>res.on('finish')</code> so downstream parsers consume the request stream normally.
              </p>
            </div>
          </>
        );

      case 'manual-capture':
        return (
          <>
            <h1 className="docs-article-title">Manual Capture</h1>
            <p className="docs-article-lead">
              Use <code>HookPalClient.capture()</code> or the <code>capture()</code> helper when you want to capture specific routes without mounting middleware globally.
            </p>

            <div className="docs-section">
              <CodeBlock
                title="manual-capture.js"
                code={`import { HookPalClient } from "@hookpal/sdk";

const client = new HookPalClient({
  apiKey: process.env.HOOKPAL_API_KEY,
  projectId: process.env.HOOKPAL_PROJECT_ID,
  endpoint: process.env.HOOKPAL_ENDPOINT,
});

app.post("/custom/billing", async (req, res) => {
  await client.capture({
    request: req,
    event: "billing.invoice.paid",
  });

  res.status(200).json({ ok: true });
});`}
              />
            </div>
          </>
        );

      case 'config-options':
        return (
          <>
            <h1 className="docs-article-title">Configuration Options</h1>
            <p className="docs-article-lead">
              All options accepted by <code>new HookPalClient(options)</code> and <code>hookPal(options)</code>.
            </p>

            <div className="docs-table-wrap">
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Option</th>
                    <th>Default</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>apiKey</code></td>
                    <td><code>HOOKPAL_API_KEY</code></td>
                    <td>Project secret key (<code>hp_live_...</code>).</td>
                  </tr>
                  <tr>
                    <td><code>projectId</code></td>
                    <td><code>HOOKPAL_PROJECT_ID</code></td>
                    <td>Target HookPal project identifier.</td>
                  </tr>
                  <tr>
                    <td><code>endpoint</code></td>
                    <td><code>http://localhost:3000</code></td>
                    <td>HookPal backend base URL.</td>
                  </tr>
                  <tr>
                    <td><code>enabled</code></td>
                    <td><code>true</code></td>
                    <td>Set <code>false</code> to disable capture in tests or local dev.</td>
                  </tr>
                  <tr>
                    <td><code>blocking</code></td>
                    <td><code>false</code></td>
                    <td>Wait for HookPal ingestion confirmation before continuing.</td>
                  </tr>
                  <tr>
                    <td><code>captureMethods</code></td>
                    <td><code>['POST', 'PUT', 'PATCH']</code></td>
                    <td>HTTP methods eligible for automatic capture.</td>
                  </tr>
                  <tr>
                    <td><code>maxPayloadSize</code></td>
                    <td><code>20480</code> (20 KB)</td>
                    <td>Maximum payload size in bytes before rejecting.</td>
                  </tr>
                  <tr>
                    <td><code>timeout</code></td>
                    <td><code>3000</code></td>
                    <td>Ingestion HTTP request timeout in milliseconds.</td>
                  </tr>
                  <tr>
                    <td><code>retries</code></td>
                    <td><code>2</code></td>
                    <td>Bounded retry attempts with exponential backoff &amp; jitter.</td>
                  </tr>
                  <tr>
                    <td><code>onError</code></td>
                    <td><code>null</code></td>
                    <td>Callback <code>(err) =&gt; &#123;&#125;</code> invoked on non-blocking failures.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        );

      case 'api-keys':
        return (
          <>
            <h1 className="docs-article-title">Project API Keys</h1>
            <p className="docs-article-lead">
              SDK requests authenticate using project-scoped API keys, kept separate from browser session cookies.
            </p>

            <div className="docs-section">
              <h2 className="docs-h2">Key Security Model</h2>
              <ul className="docs-list">
                <li>Keys use the recognizable <code>hp_live_</code> prefix and 24 bytes of cryptographic randomness.</li>
                <li>Only a <strong>SHA-256 hash</strong> and short prefix (e.g. <code>hp_live_3b586eaa...</code>) are stored in PostgreSQL.</li>
                <li>The raw key is displayed once upon creation in <strong>Dashboard → Settings</strong>.</li>
                <li>Keys can be revoked immediately, returning <code>401 Unauthorized</code> on any subsequent ingestion call.</li>
              </ul>
            </div>
          </>
        );

      case 'ingest-api':
        return (
          <>
            <h1 className="docs-article-title">Ingestion Endpoint</h1>
            <p className="docs-article-lead">
              The SDK forwards captured events to <code>POST /api/v1/ingest</code>. Legacy <code>POST /api/v1/webhook/:id</code> remains supported for backward compatibility.
            </p>

            <div className="docs-section">
              <h2 className="docs-h2">Request Contract</h2>
              <CodeBlock
                title="POST /api/v1/ingest"
                code={`Authorization: Bearer hp_live_xxxxxxxxx
Content-Type: application/json

{
  "projectId": "project_27abd6a57dab72ef",
  "eventId": "evt_d4d7643c028d7d6de02c3e19",
  "method": "POST",
  "url": "/webhooks/payment",
  "headers": {
    "content-type": "application/json"
  },
  "body": {
    "event": "payment.succeeded",
    "amount": 2500
  },
  "receivedAt": "2026-12-01T14:00:00.000Z"
}`}
              />
              <p className="docs-p">
                Returns <code>201 Created</code> on success, <code>401</code> for missing/invalid/revoked keys, <code>403</code> if <code>projectId</code> does not match the key, and <code>413</code> if payload exceeds 20 KB.
              </p>
            </div>
          </>
        );

      case 'replay-ssrf':
        return (
          <>
            <h1 className="docs-article-title">Replay &amp; SSRF Shield</h1>
            <p className="docs-article-lead">
              Replays execute from the HookPal backend, preserving the original HTTP method while enforcing strict egress security.
            </p>

            <div className="docs-section">
              <ul className="docs-list">
                <li><strong>Method Preservation:</strong> Replays dispatch using the captured HTTP method (<code>POST</code>, <code>PUT</code>, <code>PATCH</code>, etc.).</li>
                <li><strong>SSRF Validation:</strong> Blocks loopback (<code>127.0.0.1</code>, <code>localhost</code>), RFC 1918 private subnets, and cloud metadata IPs (<code>169.254.169.254</code>).</li>
                <li><strong>Header Sanitization:</strong> Forwards only safe headers (<code>content-type</code>, <code>accept</code>, <code>user-agent</code>).</li>
                <li><strong>Redirect &amp; Timeout Limits:</strong> Disables redirects (<code>maxRedirects: 0</code>) and enforces a 10-second timeout.</li>
              </ul>
            </div>
          </>
        );

      case 'capture-modes':
        return (
          <>
            <h1 className="docs-article-title">Non-blocking vs Blocking Mode</h1>
            <p className="docs-article-lead">
              Choose between zero-latency background capture or strict synchronous confirmation.
            </p>

            <div className="docs-section">
              <h2 className="docs-h2">Non-blocking Mode (Default)</h2>
              <p className="docs-p">
                Forwards captured events asynchronously. If HookPal is temporarily unreachable, your Express route completes normally without impacting the webhook sender. Note that in-memory retries are not durable across process restarts.
              </p>

              <h2 className="docs-h2">Blocking Mode</h2>
              <p className="docs-p">
                Set <code>blocking: true</code> to await confirmation from HookPal before proceeding. If HookPal rejects or times out, an <code>IngestionError</code> is thrown (or passed to <code>next(err)</code> in middleware).
              </p>
            </div>
          </>
        );

      case 'troubleshooting':
        return (
          <>
            <h1 className="docs-article-title">Troubleshooting</h1>
            <p className="docs-article-lead">
              Common configuration and runtime issues when integrating <code>@hookpal/sdk</code>.
            </p>

            <div className="docs-section">
              <ul className="docs-list">
                <li><strong>401 Unauthorized:</strong> Verify <code>HOOKPAL_API_KEY</code> starts with <code>hp_live_</code> and has not been revoked in Dashboard → API Key.</li>
                <li><strong>403 Forbidden:</strong> Ensure <code>HOOKPAL_PROJECT_ID</code> matches the project that owns the API key.</li>
                <li><strong>413 Payload Too Large:</strong> HookPal enforces a 20 KB body limit by default.</li>
                <li><strong>Empty Body Captured:</strong> Make sure <code>express.json()</code> is registered or <code>req.rawBody</code> is populated.</li>
              </ul>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div className={`docs-page ${darkMode ? 'dark' : ''}`}>
      {/* Clean Top Bar */}
      <header className="docs-topbar">
        <div className="docs-topbar-inner">
          <Link to="/" className="docs-brand">
            <img src={hookpalLogo} alt="" className="docs-logo-icon" />
            <span className="docs-logo-text">HookPal</span>
            <span className="docs-brand-badge">Docs</span>
          </Link>

          <div className="docs-nav-right">
            <nav className="docs-nav-links">
              <Link to="/" className="docs-nav-link">Home</Link>
              <button type="button" onClick={() => setActiveDoc('quick-start')} className="docs-nav-link">Quickstart</button>
              <button type="button" onClick={() => setActiveDoc('middleware')} className="docs-nav-link">SDK</button>
              <button type="button" onClick={() => setActiveDoc('ingest-api')} className="docs-nav-link">API</button>
            </nav>

            <div className="docs-search-wrap">
              <HugeiconsIcon icon={Search01Icon} size={14} className="docs-search-icon" />
              <input
                type="text"
                className="docs-search-input"
                placeholder="Search docs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="docs-theme-toggle"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            <Link to={isAuthenticated ? '/dashboard' : '/login'} className="docs-cta-btn">
              {isAuthenticated ? 'Dashboard' : 'Sign In'}
            </Link>
          </div>
        </div>
      </header>

      {/* Top Announcement Bar */}
      <div className="docs-announcement">
        Install the official Node.js SDK: <code>npm install @hookpal/sdk</code>
      </div>

      {/* Main Two-Column Documentation Layout */}
      <div className="docs-layout">
        <aside className="docs-sidebar">
          {filteredGroups.map((group) => (
            <div key={group.id}>
              <div className="docs-sidebar-group-title">
                <HugeiconsIcon icon={group.icon} size={15} color={darkMode ? '#D8B4FE' : '#4B0082'} />
                <span>{group.label}</span>
              </div>
              <ul className="docs-sidebar-list">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDoc(item.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`docs-sidebar-item ${activeDoc === item.id ? 'active' : ''}`}
                    >
                      {item.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </aside>

        <main className="docs-main">
          {renderArticle()}

          {/* Categories 2x2 Grid (Dyno style) */}
          <h3 className="docs-categories-title">Categories</h3>
          <div className="docs-categories-grid">
            {DOC_GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => {
                  setActiveDoc(group.items[0].id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="docs-category-card"
              >
                <div className="docs-category-icon">
                  <HugeiconsIcon icon={group.icon} size={17} />
                </div>
                <div className="docs-category-name">{group.label}</div>
                <div className="docs-category-desc">{group.desc}</div>
              </button>
            ))}
          </div>
        </main>
      </div>

      {/* Minimal Docs Footer */}
      <footer className="docs-footer">
        <div>&copy; {new Date().getFullYear()} HookPal Engine. All rights reserved.</div>
        <div className="docs-footer-links">
          <Link to="/">Home</Link>
          <Link to="/dashboard">Dashboard</Link>
          <a
            href="https://github.com/Sa7yaC/Webhook-Replay-Engine"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
