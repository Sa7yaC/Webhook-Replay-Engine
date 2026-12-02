import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import hookpalLogo from '../assets/hookpal-logo.png';
import LandingAnalyticsShowcase from '../components/LandingAnalyticsShowcase';
import LandingSandboxMockup from '../components/LandingSandboxMockup';
import Switch from '../components/Switch';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  SourceCodeIcon,
  ReloadIcon,
  Activity01Icon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  ChevronDownIcon,
  GithubIcon,
  Copy01Icon,
  CheckIcon
} from '@hugeicons/core-free-icons';
import './LandingPage.css';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [heroMode, setHeroMode] = useState('sdk'); // 'sdk' | 'sandbox'
  const [copiedInstall, setCopiedInstall] = useState(false);
  const [nonBlockingEnabled, setNonBlockingEnabled] = useState(true);

  // Navigation handlers
  const handleGetStarted = (e) => {
    if (e) e.preventDefault();
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/register');
    }
  };

  const handleDashboardClick = (e) => {
    if (e) e.preventDefault();
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  const handleCopyInstall = () => {
    navigator.clipboard.writeText('npm install @hookpal/sdk');
    setCopiedInstall(true);
    setTimeout(() => setCopiedInstall(false), 1800);
  };

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState(0);

  const faqs = [
    {
      q: 'What is HookPal and how does the @hookpal/sdk work?',
      a: 'HookPal is a webhook monitoring, inspection, and replay platform. By installing @hookpal/sdk and adding our Express middleware to your webhook routes, every incoming request is automatically captured and forwarded asynchronously to your HookPal project—with zero disruption to your existing controller logic.'
    },
    {
      q: 'How does HookPal prevent SSRF (Server-Side Request Forgery) attacks?',
      a: 'HookPal enforces strict egress sandboxing before executing any replay request. It resolves hostnames using safe DNS resolvers and immediately blocks requests targeting loopback addresses (127.0.0.1, localhost), private subnets (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16), link-local ranges (169.254.169.254 cloud metadata), and reserved IPv6 ranges.'
    },
    {
      q: 'Does the SDK slow down or block my webhook endpoints?',
      a: 'No. By default, @hookpal/sdk runs in non-blocking mode—it dispatches captured payloads asynchronously in the background after your Express middleware runs, adding zero response latency to incoming webhook providers.'
    },
    {
      q: 'Can I modify headers and payloads before replaying?',
      a: 'Yes. HookPal lets you inspect captured payloads and headers, customize target URLs, and replay stored events while faithfully preserving HTTP methods and safe headers.'
    },
    {
      q: 'Which webhook providers are supported out of the box?',
      a: 'HookPal is provider-agnostic and works with any HTTP POST, PUT, or PATCH webhook—including Stripe, GitHub, Shopify, Slack, Twilio, Paddle, PayPal, and internal microservices.'
    },
    {
      q: 'How are project API keys secured?',
      a: 'Project API keys (prefixed with hp_live_) are cryptographically random and stored solely as SHA-256 hashes in PostgreSQL. Sensitive headers like Authorization and cookies are automatically stripped before ingestion.'
    }
  ];

  return (
    <div className="landing-container">
      {/* Ambient Radial Glow (Black -> #4B0082 Horizon) */}
      <div className="hero-glow" />
      <div className="hero-glow-secondary" />

      {/* Floating Navigation Header */}
      <div className="landing-header-container">
        <header className="landing-header-pill">
          <Link to="/" className="landing-nav-logo">
            <img src={hookpalLogo} alt="HookPal" />
          </Link>

          <nav className="landing-nav-links">
            <a href="#playground" className="landing-nav-link active">SDK</a>
            <a href="#bento" className="landing-nav-link">Platform</a>
            <a href="#inspection" className="landing-nav-link">Inspection</a>
            <a href="#analytics" className="landing-nav-link">Performance</a>
            <Link to="/docs" className="landing-nav-link">Docs</Link>
            <a href="#faq" className="landing-nav-link">FAQ</a>
          </nav>

          <div className="landing-nav-actions">
            <a
              href="https://github.com/Sa7yaC/Webhook-Replay-Engine"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-nav-github"
            >
              <HugeiconsIcon icon={GithubIcon} size={15} />
              <span>GitHub</span>
            </a>

            <button
              onClick={handleGetStarted}
              className="btn-nav-getstarted"
            >
              <span>{isAuthenticated ? 'Dashboard' : 'Get Started'}</span>
            </button>
          </div>
        </header>
      </div>

      {/* Hero Section (Pin 1 - MagUSD inspired atmospheric black + #4B0082 aura + terminal showcase) */}
      <section className="hero-section">
        <h1 className="hero-title">
          Debug every webhook.<br />
          <span className="hero-title-highlight">Safely replay in seconds.</span>
        </h1>

        <p className="hero-subtitle">
          Drop in the HookPal Express middleware, capture every incoming payload automatically, and safely replay failed events without manual curl scripts.
        </p>

        <div className="hero-actions">
          <button
            onClick={handleGetStarted}
            className="btn-hero-primary"
          >
            <span>Get Started Free</span>
            <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
          </button>

          <button
            onClick={handleDashboardClick}
            className="btn-hero-secondary"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M9 17v-4" />
              <path d="M12 17v-8" />
              <path d="M15 17v-6" />
            </svg>
            <span>View Dashboard</span>
          </button>
        </div>

        {/* Hero Centerpiece Window: Toggle between Pin 1 SDK Code Terminal & Interactive Replay Sandbox */}
        <div className="hero-mockup-wrapper" id="playground">
          <div className="hero-mockup-card">
            <div className="mockup-topbar">
              <div className="mockup-traffic-lights">
                <span className="traffic-light light-red" />
                <span className="traffic-light light-yellow" />
                <span className="traffic-light light-green" />
              </div>

              <div className="mockup-mode-switch">
                <button
                  type="button"
                  onClick={() => setHeroMode('sdk')}
                  className={`mockup-mode-btn ${heroMode === 'sdk' ? 'active' : ''}`}
                >
                  @hookpal/sdk
                </button>
                <button
                  type="button"
                  onClick={() => setHeroMode('sandbox')}
                  className={`mockup-mode-btn ${heroMode === 'sandbox' ? 'active' : ''}`}
                >
                  Live Replay Sandbox
                </button>
              </div>

              <div className="mockup-status-badge">
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4ae54a' }} />
                <span>CONNECTED</span>
              </div>
            </div>

            {heroMode === 'sdk' ? (
              <div className="sdk-terminal-body">
                <div className="sdk-terminal-header-row">
                  <div className="sdk-install-pill">
                    <span style={{ color: '#c084fc' }}>$</span>
                    <code>npm install @hookpal/sdk</code>
                    <button
                      type="button"
                      onClick={handleCopyInstall}
                      className="btn-copy-pill"
                    >
                      {copiedInstall ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <span style={{ fontSize: '12px', color: '#71717a' }}>
                    server.js • Express 5 • Non-blocking capture
                  </span>
                </div>

                <div>
                  <div className="code-line"><span className="code-ln">1</span><span><span className="tok-kw">import</span> express <span className="tok-kw">from</span> <span className="tok-str">"express"</span>;</span></div>
                  <div className="code-line"><span className="code-ln">2</span><span><span className="tok-kw">import</span> &#123; <span className="tok-fn">hookPal</span> &#125; <span className="tok-kw">from</span> <span className="tok-str">"@hookpal/sdk"</span>;</span></div>
                  <div className="code-line"><span className="code-ln">3</span><span></span></div>
                  <div className="code-line"><span className="code-ln">4</span><span><span className="tok-kw">const</span> app = <span className="tok-fn">express</span>();</span></div>
                  <div className="code-line"><span className="code-ln">5</span><span>app.<span className="tok-fn">use</span>(express.<span className="tok-fn">json</span>());</span></div>
                  <div className="code-line"><span className="code-ln">6</span><span></span></div>
                  <div className="code-line"><span className="code-ln">7</span><span><span className="tok-comment">// Automatically capture &amp; forward webhooks to HookPal</span></span></div>
                  <div className="code-line"><span className="code-ln">8</span><span>app.<span className="tok-fn">use</span>(<span className="tok-str">"/webhooks"</span>, <span className="tok-fn">hookPal</span>(&#123;</span></div>
                  <div className="code-line"><span className="code-ln">9</span><span>  <span className="tok-prop">apiKey</span>: process.env.<span className="tok-str">HOOKPAL_API_KEY</span>,</span></div>
                  <div className="code-line"><span className="code-ln">10</span><span>  <span className="tok-prop">projectId</span>: process.env.<span className="tok-str">HOOKPAL_PROJECT_ID</span>,</span></div>
                  <div className="code-line"><span className="code-ln">11</span><span>&#125;));</span></div>
                  <div className="code-line"><span className="code-ln">12</span><span></span></div>
                  <div className="code-line"><span className="code-ln">13</span><span>app.<span className="tok-fn">post</span>(<span className="tok-str">"/webhooks/payment"</span>, (req, res) =&gt; &#123;</span></div>
                  <div className="code-line"><span className="code-ln">14</span><span>  res.<span className="tok-fn">status</span>(200).<span className="tok-fn">json</span>(&#123; <span className="tok-prop">success</span>: <span className="tok-kw">true</span> &#125;);</span></div>
                  <div className="code-line"><span className="code-ln">15</span><span>&#125;);</span></div>
                </div>
              </div>
            ) : (
              <LandingSandboxMockup />
            )}
          </div>
        </div>

        {/* Monochrome Ecosystem Strip (Pin 1 bottom anchor) */}
        <div className="ecosystem-strip">
          <span className="ecosystem-item">Express.js 5</span>
          <span className="ecosystem-item">Node.js LTS</span>
          <span className="ecosystem-item">PostgreSQL</span>
          <span className="ecosystem-item">Prisma ORM</span>
          <span className="ecosystem-item">Stripe Webhooks</span>
          <span className="ecosystem-item">GitHub Events</span>
          <span className="ecosystem-item">Shopify</span>
          <span className="ecosystem-item">npm @hookpal/sdk</span>
        </div>
      </section>

      {/* Bento Grid Showcase (Pin 2 - Realine Frosted Glass Bento Grid) */}
      <section className="bento-showcase-wrapper" id="bento">
        <div className="section-header-center">
          <div className="section-badge">THE HOOKPAL PLATFORM</div>
          <h2 className="section-title">Zero-friction integration, guaranteed at every step.</h2>
          <p className="section-desc">
            A frosted-glass operational core built for SDK capture, strict credential isolation, and instant replay.
          </p>
        </div>

        <div className="bento-ambient-backdrop">
          <div className="bento-grid-realine">
            {/* Left Tall Card: Express SDK Integration */}
            <div className="bento-glass-card bento-card-tall-left">
              <div>
                <div className="bento-icon-pill">
                  <HugeiconsIcon icon={SourceCodeIcon} size={22} />
                </div>
                <h3 className="bento-card-title">@hookpal/sdk Middleware</h3>
                <p className="bento-card-desc">
                  Mount once on any Express router. Captures HTTP method, headers, URL, and body automatically without touching your existing webhook controller or destroying raw streams.
                </p>
              </div>

              <div className="bento-toggle-row">
                <button
                  type="button"
                  onClick={() => setHeroMode('sdk')}
                  className="bento-pill-btn"
                >
                  <span>{nonBlockingEnabled ? 'Non-blocking Mode' : 'Blocking Mode'}</span>
                </button>
                <Switch
                  checked={nonBlockingEnabled}
                  onCheckedChange={setNonBlockingEnabled}
                  aria-label="Toggle capture mode"
                  title={nonBlockingEnabled ? 'Non-blocking Mode' : 'Blocking Mode'}
                />
              </div>
            </div>

            {/* Top Center Card: Connected Webhook Sources */}
            <div className="bento-glass-card bento-card-top-mid">
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>Sources Connected</div>
                <div style={{ fontSize: '12px', color: '#d4d4d8' }}>04 Active Providers</div>
              </div>
              <div className="bento-provider-dots">
                <span className="bento-provider-dot" title="Stripe" aria-label="Stripe">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect width="24" height="24" rx="5" fill="#635BFF" />
                    <path
                      d="M11.6 9.3c0-.66.55-.92 1.45-.92 1.3 0 2.94.4 4.24 1.1V5.63A11.3 11.3 0 0 0 13.05 5C9.5 5 7.12 6.86 7.12 9.95c0 4.82 6.64 4.05 6.64 6.13 0 .78-.68 1.04-1.63 1.04-1.41 0-3.22-.58-4.65-1.37v3.9A11.8 11.8 0 0 0 12.13 21c3.64 0 6.15-1.8 6.15-4.93-.02-5.2-6.68-4.27-6.68-6.77Z"
                      fill="#FFFFFF"
                    />
                  </svg>
                </span>
                <span className="bento-provider-dot" title="GitHub" aria-label="GitHub">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
                    />
                  </svg>
                </span>
                <span className="bento-provider-dot" title="Shopify" aria-label="Shopify">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M17.6 6.2c-.03-.2-.2-.33-.39-.34-.19-.02-1.46-.1-1.46-.1s-.97-.95-1.08-1.05c-.1-.11-.31-.08-.39-.05-.02 0-.22.07-.57.18-.34-.98-.94-1.88-2-1.88h-.09c-.3-.39-.67-.56-.99-.56-2.46 0-3.63 3.07-4 4.63-.95.29-1.62.5-1.7.53-.53.17-.55.19-.62.69C4.21 8.66 2.9 18.8 2.9 18.8L14.5 21l6.1-1.32S17.63 6.4 17.6 6.2ZM12.82 4.72c-.34.1-.72.22-1.13.35.24-.9.68-1.5 1.24-1.72.14.37.16.86-.11 1.37Zm-1.95-1.53c.13 0 .25.04.37.13-.58.27-1.2.96-1.46 2.34-.38.12-.75.23-1.09.34.33-1.12 1.07-2.81 2.18-2.81Zm-.45 9.48c.08 1.28 2.96 1.56 3.12 4.13.13 2.04-1.08 3.43-2.82 3.54-2.09.13-3.24-1.1-3.24-1.1l.44-1.89s1.15.87 2.08.81c.6-.04.82-.53.8-.87-.09-1.43-2.43-1.34-2.58-3.69-.13-2 .1-3.95 3.13-4.14.9-.06 1.36.17 1.36.17l-.53 2.01s-.59-.27-1.29-.22c-.99.06-1.51.72-1.47 1.25Z"
                      fill="#95BF47"
                    />
                    <path
                      d="M14.5 21 20.6 19.68s-2.97-13.28-3-13.48c-.03-.2-.2-.33-.39-.34-.19-.02-1.46-.1-1.46-.1s-.97-.95-1.08-1.05l-.17 16.29Z"
                      fill="#5E8E3E"
                    />
                  </svg>
                </span>
                <span className="bento-provider-dot" title="Slack" aria-label="Slack">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M6.2 14.8a2.1 2.1 0 1 1-2.1-2.1h2.1v2.1Zm1.05 0a2.1 2.1 0 0 1 4.2 0v5.25a2.1 2.1 0 1 1-4.2 0V14.8Z" fill="#E01E5A" />
                    <path d="M9.35 6.2a2.1 2.1 0 1 1 2.1-2.1v2.1h-2.1Zm0 1.05a2.1 2.1 0 0 1 0 4.2H4.1a2.1 2.1 0 1 1 0-4.2h5.25Z" fill="#36C5F0" />
                    <path d="M17.8 9.35a2.1 2.1 0 1 1 2.1 2.1h-2.1v-2.1Zm-1.05 0a2.1 2.1 0 0 1-4.2 0V4.1a2.1 2.1 0 1 1 4.2 0v5.25Z" fill="#2EB67D" />
                    <path d="M14.65 17.8a2.1 2.1 0 1 1-2.1 2.1v-2.1h2.1Zm0-1.05a2.1 2.1 0 0 1 0-4.2h5.25a2.1 2.1 0 1 1 0 4.2h-5.25Z" fill="#ECB22E" />
                  </svg>
                </span>
              </div>
            </div>

            {/* Middle Center Card: Replay Reliability Metric */}
            <div className="bento-glass-card bento-card-center-metric">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>Ingestion Fidelity</div>
                  <div style={{ fontSize: '11.5px', color: '#d4d4d8' }}>Header &amp; Body Capture</div>
                </div>
                <span style={{ fontSize: '11px', color: '#d8b4fe', fontWeight: 600 }}>SHA-256 Auth</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '18px' }}>
                <div className="bento-big-stat">99.8%</div>
                <span className="bento-pill-btn" style={{ cursor: 'default' }}>Zero Data Loss</span>
              </div>
            </div>

            {/* Right Tall Card: 10X Speed & Dot Matrix */}
            <div className="bento-glass-card bento-card-tall-right">
              <div>
                <div className="bento-big-stat">10X</div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: '#ffffff', marginTop: '14px' }}>
                  Faster Webhook Debugging
                </div>
              </div>
              <p className="bento-card-desc" style={{ marginTop: '18px' }}>
                Eliminate manual curl reconstruction. Inspect payloads and replay directly to staging or production endpoints in milliseconds.
              </p>
            </div>

            {/* Bottom Wide Card: Quick Install Command */}
            <div className="bento-glass-card bento-card-bottom-wide">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: '#4B0082',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff'
                }}>
                  <HugeiconsIcon icon={Activity01Icon} size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>Quick SDK Install</div>
                  <div style={{ fontSize: '12px', color: '#d4d4d8' }}>Ready for Node.js 18+ and Express 4/5</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="bento-kbd">npm install @hookpal/sdk</span>
                <button type="button" onClick={handleCopyInstall} className="btn-copy-pill">
                  {copiedInstall ? <HugeiconsIcon icon={CheckIcon} size={14} /> : <HugeiconsIcon icon={Copy01Icon} size={14} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Deep Dive 1: Inspect & Debug Every Header */}
      <section className="section-wrapper" id="inspection">
        <div className="deep-dive-grid">
          <div className="deep-dive-left">
            <div className="section-badge">DEEP INSPECTION</div>
            <h2 className="section-title">Inspect every header, path, and payload in detail.</h2>
            <p className="section-desc" style={{ margin: '0 0 24px', textAlign: 'left' }}>
              Never wonder what a third-party service sent again. HookPal logs full HTTP request context including signatures, user agents, route paths, and timestamps.
            </p>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#d4d4d8', fontSize: '14.5px' }}>
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} color="#4ae54a" />
                <span>Verified webhook headers (Stripe, GitHub, Shopify)</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#d4d4d8', fontSize: '14.5px' }}>
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} color="#4ae54a" />
                <span>Automatic sensitive credential &amp; cookie stripping</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#d4d4d8', fontSize: '14.5px' }}>
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} color="#4ae54a" />
                <span>Full replay latency and status code history</span>
              </li>
            </ul>
          </div>

          <div className="deep-dive-right">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#d8b4fe' }}>POST /webhooks/stripe/v1</span>
              <span className="status-badge-sm status-200">200 OK • 18ms</span>
            </div>
            <div style={{ background: 'rgba(0, 0, 0, 0.45)', borderRadius: '12px', padding: '14px', marginBottom: '12px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)' }}>
              <div style={{ fontSize: '11px', color: '#71717a', fontWeight: 'bold', marginBottom: '6px' }}>CAPTURED HEADERS</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#d8b4fe', lineHeight: '1.6' }}>
                <div>Stripe-Signature: t=1696800000,v1=9e81b6...</div>
                <div>Content-Type: application/json</div>
                <div>User-Agent: Stripe/1.0 (+https://stripe.com)</div>
              </div>
            </div>
            <div style={{ background: 'rgba(0, 0, 0, 0.45)', borderRadius: '12px', padding: '14px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)' }}>
              <div style={{ fontSize: '11px', color: '#71717a', fontWeight: 'bold', marginBottom: '6px' }}>RAW BODY PAYLOAD</div>
              <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#4ade80', margin: 0, overflowX: 'auto' }}>
{`{
  "id": "evt_1NxYZ22eZvKYlo2C",
  "object": "event",
  "type": "charge.failed",
  "data": {
    "amount": 2500,
    "failure_message": "Card declined"
  }
}`}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Deep Dive 2 & 3: Code Editor & One-Click Replay */}
      <section className="section-wrapper">
        <div className="section-header-center">
          <div className="section-badge">REPLAY &amp; VERIFICATION</div>
          <h2 className="section-title">Inspect captured payloads and replay to any staging endpoint.</h2>
          <p className="section-desc">
            Specify custom destination URLs, preserve HTTP methods, and dispatch replayed events safely.
          </p>
        </div>

        <div className="code-preview-card" style={{ maxWidth: '960px', margin: '0 auto' }}>
          <div className="code-preview-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="traffic-light light-red" />
              <span className="traffic-light light-yellow" />
              <span className="traffic-light light-green" />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#71717a', marginLeft: '8px' }}>
                captured-webhook.json
              </span>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <span style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '6px', background: '#4B0082', color: '#ffffff', fontWeight: 600 }}>
                JSON VALID
              </span>
              <span style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '6px', background: 'rgba(74, 229, 74, 0.16)', color: '#4ae54a', fontWeight: 600 }}>
                SSRF SAFE
              </span>
            </div>
          </div>

          <div className="code-preview-content">
            <pre style={{ margin: 0 }}>
              <span className="code-key">"id"</span>: <span className="code-str">"evt_3Mvw92LkdIwHu7ix0"</span>,<br />
              <span className="code-key">"event"</span>: <span className="code-str">"customer.subscription.updated"</span>,<br />
              <span className="code-key">"customer"</span>: <span className="code-str">"cus_O4hK09vLs"</span>,<br />
              <span className="code-key">"status"</span>: <span className="code-str">"active"</span>,<br />
              <span className="code-key">"cancel_at_period_end"</span>: <span className="code-bool">false</span>,<br />
              <span className="code-key">"plan"</span>: &#123;<br />
              &nbsp;&nbsp;<span className="code-key">"amount"</span>: <span className="code-num">4900</span>,<br />
              &nbsp;&nbsp;<span className="code-key">"currency"</span>: <span className="code-str">"usd"</span>,<br />
              &nbsp;&nbsp;<span className="code-key">"interval"</span>: <span className="code-str">"month"</span><br />
              &#125;
            </pre>
          </div>

          <div style={{ padding: '16px 20px', background: '#0d0d11', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '260px' }}>
              <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#ffffff', background: '#4B0082', padding: '5px 10px', borderRadius: '6px' }}>
                POST
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#a1a1aa' }}>
                https://api.staging-app.example.com/webhook/retry
              </span>
            </div>
            <button
              onClick={handleGetStarted}
              className="btn-mockup-replay"
              style={{ cursor: 'pointer' }}
            >
              <span>Open Replay Dashboard</span>
              <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* Analytics & Throughput Metrics Section */}
      <section className="section-wrapper" id="analytics">
        <div className="section-header-center">
          <div className="section-badge">OBSERVABILITY &amp; METRICS</div>
          <h2 className="section-title">Real-time analytics for your webhook infrastructure.</h2>
          <p className="section-desc">
            Monitor delivery rates, failure distributions, and response latency histograms at scale.
          </p>
        </div>

        <LandingAnalyticsShowcase />
      </section>

      {/* FAQ Accordion Section */}
      <section className="section-wrapper" id="faq">
        <div className="section-header-center">
          <div className="section-badge">FREQUENTLY ASKED QUESTIONS</div>
          <h2 className="section-title">Everything you need to know about HookPal.</h2>
          <p className="section-desc">
            Common questions about the SDK, webhook capture, security guarantees, and deployment.
          </p>
        </div>

        <div className="faq-list">
          {faqs.map((faq, index) => {
            const isOpen = openFaq === index;
            return (
              <div key={index} className={`faq-item ${isOpen ? 'open' : ''}`}>
                <button
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  className="faq-question-btn"
                >
                  <span>{faq.q}</span>
                  <HugeiconsIcon
                    icon={ChevronDownIcon}
                    size={18}
                    style={{
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease',
                      color: isOpen ? '#d8b4fe' : '#a1a1aa'
                    }}
                  />
                </button>
                {isOpen && (
                  <div className="faq-answer">
                    <p>{faq.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer — Exact Structure Preserved, Color Changed to #4B0082 + Black + White */}
      <footer className="landing-footer">
        <div className="footer-glass">
          <div className="footer-aurora" aria-hidden="true">
            <span className="aurora-blob aurora-blue" />
            <span className="aurora-blob aurora-blue-deep" />
          </div>
          <div className="footer-veil" aria-hidden="true" />

          <div className="footer-glass-inner">
            <div className="footer-top">
              {/* Brand Column */}
              <div className="footer-brand">
                <Link to="/" className="footer-logo-link">
                  <img src={hookpalLogo} alt="HookPal" className="footer-logo-img" />
                </Link>
                <p className="footer-brand-desc">
                  The developer-first webhook ingestion, debugging, and safe replay platform.
                </p>

                {/* Copyright Card */}
                <div className="footer-legal-card">
                  &copy; {new Date().getFullYear()} HookPal Engine.<br />All rights reserved.
                </div>
              </div>

              {/* Link Columns */}
              <div className="footer-links-grid">
                <div className="footer-col">
                  <div className="footer-col-title">Product</div>
                  <div className="footer-col-links">
                    <a href="#playground">Product</a>
                    <a href="#bento">Platform</a>
                    <a href="#inspection">Inspection</a>
                    <a href="#analytics">Performance</a>
                    <a href="#faq">FAQ</a>
                  </div>
                </div>

                <div className="footer-col">
                  <div className="footer-col-title">Resources</div>
                  <div className="footer-col-links">
                    <Link to="/docs">Documentation</Link>
                    <a
                      href="https://github.com/Sa7yaC/Webhook-Replay-Engine"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub Repository
                    </a>
                    <a
                      href="https://github.com/Sa7yaC/Webhook-Replay-Engine/issues"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Report an Issue
                    </a>
                  </div>
                </div>

                <div className="footer-col">
                  <div className="footer-col-title">Account</div>
                  <div className="footer-col-links">
                    <button onClick={handleDashboardClick} className="footer-link-btn">
                      Dashboard
                    </button>
                    <button onClick={handleGetStarted} className="footer-link-btn">
                      Create Free Account
                    </button>
                    <Link to="/login" className="footer-link-btn">
                      Sign In
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Giant Glass Wordmark */}
            <div className="footer-wordmark" aria-hidden="true">
              <span className="footer-wordmark-base">HookPal</span>
              <span className="footer-wordmark-face">HookPal</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
