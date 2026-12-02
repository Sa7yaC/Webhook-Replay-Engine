import React, { useMemo, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ReloadIcon,
  Copy01Icon,
  CheckIcon,
  Search01Icon,
  MoreVerticalIcon,
  Cancel01Icon,
} from '@hugeicons/core-free-icons';

const INITIAL_WEBHOOKS = [
  {
    id: 'wh_stripe_992a',
    status: 'Completed',
    httpStatus: 200,
    method: 'POST',
    receivedAt: 'Dec 02, 2026 13:06:35',
    size: '1.2 KB',
    headersSize: '412 B',
    bodySize: '788 B',
    targetUrl: 'https://api.example.com/webhooks/stripe',
    headers: {
      host: 'ingest.hookpal.cloud',
      'content-type': 'application/json; charset=utf-8',
      'user-agent': 'Stripe/1.0 (+https://stripe.com/docs/webhooks)',
      'stripe-signature': 't=1796197595,v1=5257a869e058b94c71d291a8',
      'x-request-id': 'req_98f2a41c0d',
      'x-forwarded-proto': 'https',
      'x-hookpal-project': 'project_8e72cb2823f0ebd',
      'x-hookpal-verified': 'true',
      accept: 'application/json',
    },
    body: {
      id: 'evt_3Mvw92LkdIwHu7ix',
      event: 'payment_intent.succeeded',
      api_version: '2025-11-15',
      data: {
        object: 'payment_intent',
        amount: 8900,
        currency: 'usd',
        customer: 'cus_N83a7KdE19',
        order_id: 'ord_918204',
        captured: true,
      },
    },
    response: {
      status: 200,
      latencyMs: 18,
      ok: true,
      ssrfCheck: 'PASSED (Public IPv4 verified)',
      body: { received: true, processedAt: '2026-12-02T13:06:35.142Z' },
    },
    replays: [
      { id: 'rep_4081', status: 'Completed', code: 200, duration: '18ms', at: '2m ago' },
    ],
  },
  {
    id: 'wh_github_402b',
    status: 'Failed',
    httpStatus: 500,
    method: 'POST',
    receivedAt: 'Dec 02, 2026 13:05:51',
    size: '842 B',
    headersSize: '364 B',
    bodySize: '478 B',
    targetUrl: 'https://staging.example.com/hooks/github',
    headers: {
      host: 'ingest.hookpal.cloud',
      'content-type': 'application/json',
      'user-agent': 'GitHub-Hookshot/a94e2c',
      'x-github-event': 'push',
      'x-github-delivery': '72d3162e-cc78-11ef-9a21',
      'x-hub-signature-256': 'sha256=d6829a8f27ce4019a812',
      'x-hookpal-project': 'project_8e72cb2823f0ebd',
      accept: '*/*',
    },
    body: {
      event: 'push',
      ref: 'refs/heads/main',
      repository: { name: 'webhook-replay-engine', owner: 'Sa7yaC', private: false },
      pusher: { name: 'satya', email: 'dev@hookpal.cloud' },
      commits: [{ id: 'a4b2c1d', message: 'feat: preserve PUT/PATCH replay method' }],
    },
    response: {
      status: 500,
      latencyMs: 42,
      ok: false,
      ssrfCheck: 'PASSED (Public IPv4 verified)',
      body: { error: 'DOWNSTREAM_TIMEOUT', retryRecommended: true },
    },
    replays: [],
  },
  {
    id: 'wh_shopify_118c',
    status: 'Completed',
    httpStatus: 200,
    method: 'PUT',
    receivedAt: 'Dec 02, 2026 12:58:14',
    size: '614 B',
    headersSize: '298 B',
    bodySize: '316 B',
    targetUrl: 'https://orders.example.com/webhooks/shopify',
    headers: {
      host: 'ingest.hookpal.cloud',
      'content-type': 'application/json',
      'x-shopify-topic': 'orders/updated',
      'x-shopify-shop-domain': 'hookpal-merch.myshopify.com',
      'x-shopify-hmac-sha256': '9zV8N1qA5k7pLm04xQ==',
      'x-shopify-api-version': '2026-01',
      'x-hookpal-verified': 'true',
    },
    body: {
      event: 'orders/updated',
      order_id: 593820194,
      financial_status: 'paid',
      fulfillment_status: 'fulfilled',
      total_price: '149.50',
      currency: 'USD',
    },
    response: {
      status: 200,
      latencyMs: 24,
      ok: true,
      ssrfCheck: 'PASSED (Public IPv4 verified)',
      body: { synced: true, methodPreserved: 'PUT' },
    },
    replays: [
      { id: 'rep_4076', status: 'Completed', code: 200, duration: '24ms', at: '8m ago' },
    ],
  },
  {
    id: 'wh_twilio_774d',
    status: 'Completed',
    httpStatus: 200,
    method: 'POST',
    receivedAt: 'Dec 02, 2026 12:41:09',
    size: '418 B',
    headersSize: '240 B',
    bodySize: '178 B',
    targetUrl: 'https://notify.example.com/twilio/status',
    headers: {
      host: 'ingest.hookpal.cloud',
      'content-type': 'application/json',
      'user-agent': 'TwilioProxy/1.1',
      'x-twilio-signature': 'R2V3f90bK2mN8xQp12L=',
      'x-home-region': 'us1',
      'x-hookpal-verified': 'true',
    },
    body: {
      event: 'message.delivered',
      MessageSid: 'SM81f49a01c3b2900a',
      MessageStatus: 'delivered',
      To: '+15550194821',
      ErrorCode: null,
    },
    response: {
      status: 200,
      latencyMs: 16,
      ok: true,
      ssrfCheck: 'PASSED (Public IPv4 verified)',
      body: { acknowledged: true },
    },
    replays: [],
  },
  {
    id: 'wh_paddle_529e',
    status: 'Completed',
    httpStatus: 200,
    method: 'PATCH',
    receivedAt: 'Dec 02, 2026 12:19:23',
    size: '926 B',
    headersSize: '332 B',
    bodySize: '594 B',
    targetUrl: 'https://billing.example.com/paddle/events',
    headers: {
      host: 'ingest.hookpal.cloud',
      'content-type': 'application/json',
      'paddle-signature': 'ts=1796194763;h1=a941d0f28b7c4e',
      'user-agent': 'PaddleBilling/2.0',
      'x-request-id': 'pad_71c209f8',
      'x-hookpal-verified': 'true',
    },
    body: {
      event: 'subscription.updated',
      subscription_id: 'sub_01j8k29a',
      plan: 'pro_annual',
      status: 'active',
      seats: 12,
      next_billed_at: '2027-12-02T00:00:00Z',
    },
    response: {
      status: 200,
      latencyMs: 29,
      ok: true,
      ssrfCheck: 'PASSED (Public IPv4 verified)',
      body: { subscriptionSynced: true, methodPreserved: 'PATCH' },
    },
    replays: [
      { id: 'rep_4062', status: 'Completed', code: 200, duration: '29ms', at: '24m ago' },
    ],
  },
];

function formatHighlightedJson(obj, rawMode) {
  const text = JSON.stringify(obj, null, rawMode ? 0 : 2);
  const lines = text.split('\n');

  return lines.map((line, i) => {
    const tokens = [];
    const regex = /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(line.slice(lastIndex, match.index));
      }
      const val = match[0];
      let cls = 'json-number';
      if (val.startsWith('"')) {
        cls = val.endsWith(':') ? 'json-key' : 'json-string';
      } else if (val === 'true' || val === 'false') {
        cls = 'json-boolean';
      } else if (val === 'null') {
        cls = 'json-null';
      }
      tokens.push(
        <span key={`${i}-${match.index}`} className={cls}>
          {val}
        </span>
      );
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < line.length) {
      tokens.push(line.slice(lastIndex));
    }

    return (
      <div key={i} className="sandbox-json-line">
        <span className="sandbox-json-ln">{i + 1}</span>
        <span>{tokens.length ? tokens : ' '}</span>
      </div>
    );
  });
}

export default function LandingSandboxMockup() {
  const [events, setEvents] = useState(INITIAL_WEBHOOKS);
  const [selectedId, setSelectedId] = useState(INITIAL_WEBHOOKS[0].id);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [detailTab, setDetailTab] = useState('body'); // 'headers' | 'body' | 'response'
  const [rawFormat, setRawFormat] = useState('Pretty');
  const [copiedId, setCopiedId] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  const [replayNotice, setReplayNotice] = useState(null);
  const [metrics, setMetrics] = useState({
    totalReplays: 89410,
    successful: 89286,
    failed: 124,
    avgLatency: 26.6,
  });

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const matchesStatus = statusFilter === 'All Status' || ev.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        ev.id.toLowerCase().includes(q) ||
        ev.body?.event?.toLowerCase().includes(q) ||
        ev.method.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [events, searchQuery, statusFilter]);

  const selectedEvent =
    events.find((ev) => ev.id === selectedId) || filteredEvents[0] || events[0];

  const [targetUrl, setTargetUrl] = useState(selectedEvent.targetUrl);

  const handleSelectRow = (ev) => {
    setSelectedId(ev.id);
    setTargetUrl(ev.targetUrl);
    setReplayNotice(null);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const activeJsonPayload =
    detailTab === 'headers'
      ? selectedEvent.headers
      : detailTab === 'response'
        ? selectedEvent.response
        : selectedEvent.body;

  const handleCopyId = () => {
    navigator.clipboard.writeText(selectedEvent.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(JSON.stringify(activeJsonPayload, null, 2));
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1500);
  };

  const handleReplay = () => {
    if (isReplaying) return;
    setIsReplaying(true);
    setReplayNotice(null);

    setTimeout(() => {
      const simulatedLatency = Math.floor(14 + Math.random() * 16);
      const newReplay = {
        id: `rep_${Math.floor(4100 + Math.random() * 800)}`,
        status: 'Completed',
        code: 200,
        duration: `${simulatedLatency}ms`,
        at: 'Just now',
      };

      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === selectedEvent.id
            ? {
                ...ev,
                status: 'Completed',
                httpStatus: 200,
                response: {
                  status: 200,
                  latencyMs: simulatedLatency,
                  ok: true,
                  ssrfCheck: 'PASSED (Public IPv4 verified)',
                  targetUrl,
                  body: { replayed: true, eventId: ev.id, methodPreserved: ev.method },
                },
                replays: [newReplay, ...ev.replays].slice(0, 3),
              }
            : ev
        )
      );

      setMetrics((prev) => ({
        totalReplays: prev.totalReplays + 1,
        successful: prev.successful + 1,
        failed: prev.failed,
        avgLatency: Number(((prev.avgLatency * 9 + simulatedLatency) / 10).toFixed(1)),
      }));

      setIsReplaying(false);
      setReplayNotice(`Replayed ${selectedEvent.method} to ${targetUrl} in ${simulatedLatency}ms (200 OK)`);
    }, 550);
  };

  const topMetrics = [
    { label: 'Total Replays', value: metrics.totalReplays.toLocaleString('en-US'), sub: '7 Days' },
    { label: 'Successful', value: metrics.successful.toLocaleString('en-US'), sub: 'Successful replays' },
    { label: 'Failed', value: metrics.failed.toLocaleString('en-US'), sub: 'Failed replays' },
    { label: 'Avg Delivery Latency', value: `${metrics.avgLatency}ms`, sub: 'Across all replays' },
  ];

  return (
    <div className="sandbox-glass-body">
      {/* Top Row: 4 Dashboard Summary Metric Cards */}
      <div className="sandbox-metrics-grid">
        {topMetrics.map((m) => (
          <div key={m.label} className="sandbox-metric-card">
            <div className="sandbox-metric-label">{m.label}</div>
            <div className="sandbox-metric-value">{m.value}</div>
            <div className="sandbox-metric-sub">{m.sub}</div>
          </div>
        ))}
      </div>

      {/* Bottom Split: All Captured Webhooks Table (Left) + Webhook Details Inspector (Right) */}
      <div className="sandbox-main-split">
        {/* Left: All Captured Webhooks Card */}
        <div className="sandbox-panel-card sandbox-table-panel">
          <div className="sandbox-panel-top">
            <h3 className="sandbox-panel-title">All Captured Webhooks</h3>
          </div>

          <div className="sandbox-toolbar">
            <div className="sandbox-search-wrap">
              <HugeiconsIcon icon={Search01Icon} size={14} className="sandbox-search-icon" />
              <input
                type="text"
                className="sandbox-search-input"
                placeholder="Search by webhook ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="sandbox-toolbar-right">
              <select
                className="sandbox-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter status"
              >
                <option value="All Status">All Status</option>
                <option value="Completed">Completed</option>
                <option value="Failed">Failed</option>
              </select>

              <button type="button" className="sandbox-refresh-btn" onClick={handleRefresh}>
                <HugeiconsIcon icon={ReloadIcon} size={13} className={isRefreshing ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="sandbox-table-scroll">
            <table className="sandbox-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Status</th>
                  <th>HTTP Status</th>
                  <th>Method</th>
                  <th>Received At</th>
                  <th>Size</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '24px 12px', color: '#71717a' }}>
                      No webhooks match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((ev) => {
                    const isActive = ev.id === selectedEvent.id;
                    const isOk = ev.status === 'Completed';
                    return (
                      <tr
                        key={ev.id}
                        onClick={() => handleSelectRow(ev)}
                        className={`sandbox-table-row ${isActive ? 'selected' : ''}`}
                      >
                        <td>
                          <span className="sandbox-id-link">{ev.id}</span>
                        </td>
                        <td>
                          <span className={`sandbox-status-pill ${isOk ? 'ok' : 'fail'}`}>
                            <span className="sandbox-status-dot" />
                            {ev.status}
                          </span>
                        </td>
                        <td className="sandbox-cell-strong">{ev.httpStatus}</td>
                        <td className="sandbox-cell-method">{ev.method}</td>
                        <td className="sandbox-cell-muted">{ev.receivedAt}</td>
                        <td className="sandbox-cell-muted">{ev.size}</td>
                        <td className="sandbox-cell-action">
                          <HugeiconsIcon icon={MoreVerticalIcon} size={14} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="sandbox-pagination-row">
            <div className="sandbox-page-btns">
              <button type="button" className="sandbox-page-btn" disabled>&lt;</button>
              <button type="button" className="sandbox-page-btn active">1</button>
              <button type="button" className="sandbox-page-btn" disabled>&gt;</button>
            </div>
            <div className="sandbox-page-size">10 / page</div>
          </div>
        </div>

        {/* Right: Webhook Details Card */}
        <div className="sandbox-panel-card sandbox-details-panel">
          <div className="sandbox-details-header">
            <h3 className="sandbox-panel-title">Webhook Details</h3>
            <button
              type="button"
              className="sandbox-icon-btn"
              onClick={() => handleSelectRow(events[0])}
              title="Reset selection"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={15} />
            </button>
          </div>

          <div className="sandbox-details-id-bar">
            <span className="sandbox-id-link">{selectedEvent.id}</span>
            <button
              type="button"
              className="sandbox-icon-btn"
              onClick={handleCopyId}
              title="Copy Webhook ID"
            >
              <HugeiconsIcon icon={copiedId ? CheckIcon : Copy01Icon} size={14} color={copiedId ? '#4ae54a' : undefined} />
            </button>
          </div>

          <div className="sandbox-meta-grid">
            <div className="sandbox-meta-chip">
              <span>Method</span>
              <strong>{selectedEvent.method}</strong>
            </div>
            <div className="sandbox-meta-chip">
              <span>Headers</span>
              <strong>{Object.keys(selectedEvent.headers).length} ({selectedEvent.headersSize})</strong>
            </div>
            <div className="sandbox-meta-chip">
              <span>Received At</span>
              <strong>{selectedEvent.receivedAt}</strong>
            </div>
            <div className="sandbox-meta-chip">
              <span>Body Size</span>
              <strong>{selectedEvent.bodySize}</strong>
            </div>
          </div>

          <div className="sandbox-detail-tabs">
            {[
              { id: 'headers', label: 'Headers' },
              { id: 'body', label: 'Body' },
              { id: 'response', label: 'Response' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`sandbox-detail-tab ${detailTab === tab.id ? 'active' : ''}`}
                onClick={() => setDetailTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="sandbox-code-viewer">
            <div className="sandbox-code-toolbar">
              <button
                type="button"
                className="sandbox-icon-btn"
                onClick={handleCopyCode}
                title="Copy JSON"
              >
                <HugeiconsIcon icon={copiedCode ? CheckIcon : Copy01Icon} size={13} color={copiedCode ? '#4ae54a' : undefined} />
              </button>
              <select
                className="sandbox-viewer-select"
                value={rawFormat}
                onChange={(e) => setRawFormat(e.target.value)}
                aria-label="JSON format"
              >
                <option value="Pretty">Pretty</option>
                <option value="Raw">Raw</option>
              </select>
            </div>
            <div className="sandbox-code-body">
              {formatHighlightedJson(activeJsonPayload, rawFormat === 'Raw')}
            </div>
          </div>

          <div className="sandbox-recent-replays">
            <div className="sandbox-recent-header">
              <span>Recent Replays</span>
              <span className="sandbox-view-all">View all</span>
            </div>
            {selectedEvent.replays.length === 0 ? (
              <p className="sandbox-empty-replays">No replays recorded for this webhook.</p>
            ) : (
              <div className="sandbox-mini-replays">
                {selectedEvent.replays.map((rep) => (
                  <div key={rep.id} className="sandbox-mini-replay-row">
                    <span className="sandbox-id-link">{rep.id}</span>
                    <span className="sandbox-mini-meta">
                      {rep.code} • {rep.duration} • {rep.at}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {replayNotice && (
            <div className="sandbox-replay-toast" role="status">
              ✓ {replayNotice}
            </div>
          )}

          <div className="sandbox-replay-controls">
            <input
              type="url"
              className="sandbox-url-input"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              aria-label="Replay target URL"
            />
            <button
              type="button"
              className="sandbox-replay-cta"
              onClick={handleReplay}
              disabled={isReplaying}
            >
              <HugeiconsIcon icon={ReloadIcon} size={14} className={isReplaying ? 'animate-spin' : ''} />
              <span>{isReplaying ? 'Replaying...' : 'Replay Webhook'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
