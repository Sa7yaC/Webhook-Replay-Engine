import React, { useMemo, useState } from 'react';
import { formatCount, generateBezierSpline } from '../utils/analyticsUtils';

const SHOWCASE_PRESETS = {
  '1 Day': {
    stats: {
      totalWebhooks: 12480,
      totalReplays: 1420,
      successful: 1418,
      failed: 2,
      avgLatency: '14.2ms',
      webhooksSub: '1 Day • +14.2%',
      replaysSub: '1 Day • 99.8% SLA',
      successSub: 'Successful replays',
      failedSub: 'Failed replays',
      latencySub: 'Across all replays • p99 38ms',
    },
    points: [
      { label: '14:00', showLabel: true, fullDate: 'Dec 2, 14:00', webhooks: 420, replays: 54 },
      { label: '16:00', showLabel: false, fullDate: 'Dec 2, 16:00', webhooks: 610, replays: 82 },
      { label: '18:00', showLabel: true, fullDate: 'Dec 2, 18:00', webhooks: 530, replays: 70 },
      { label: '20:00', showLabel: false, fullDate: 'Dec 2, 20:00', webhooks: 890, replays: 118 },
      { label: '22:00', showLabel: true, fullDate: 'Dec 2, 22:00', webhooks: 760, replays: 96 },
      { label: '00:00', showLabel: false, fullDate: 'Dec 2, 00:00', webhooks: 480, replays: 62 },
      { label: '02:00', showLabel: true, fullDate: 'Dec 2, 02:00', webhooks: 940, replays: 135 },
      { label: '04:00', showLabel: false, fullDate: 'Dec 2, 04:00', webhooks: 1120, replays: 168 },
      { label: '06:00', showLabel: true, fullDate: 'Dec 2, 06:00', webhooks: 840, replays: 112 },
      { label: '08:00', showLabel: false, fullDate: 'Dec 2, 08:00', webhooks: 1390, replays: 215 },
      { label: '10:00', showLabel: true, fullDate: 'Dec 2, 10:00', webhooks: 1740, replays: 280 },
      { label: '11:30', showLabel: false, fullDate: 'Dec 2, 11:30', webhooks: 1480, replays: 196 },
      { label: '13:00', showLabel: true, fullDate: 'Dec 2, 13:00', webhooks: 1280, replays: 172 },
    ],
  },
  '7 Days': {
    stats: {
      totalWebhooks: 284920,
      totalReplays: 18640,
      successful: 18614,
      failed: 26,
      avgLatency: '13.8ms',
      webhooksSub: '7 Days • +18.6%',
      replaysSub: '7 Days • 99.9% SLA',
      successSub: 'Successful replays',
      failedSub: 'Failed replays',
      latencySub: 'Across all replays • p99 35ms',
    },
    points: [
      { label: 'Nov 26', showLabel: true, fullDate: 'Nov 26, 2026', webhooks: 31400, replays: 2150 },
      { label: 'Nov 27', showLabel: true, fullDate: 'Nov 27, 2026', webhooks: 36800, replays: 2490 },
      { label: 'Nov 28', showLabel: true, fullDate: 'Nov 28, 2026', webhooks: 29200, replays: 1880 },
      { label: 'Nov 29', showLabel: true, fullDate: 'Nov 29, 2026', webhooks: 44500, replays: 3120 },
      { label: 'Nov 30', showLabel: true, fullDate: 'Nov 30, 2026', webhooks: 51200, replays: 3640 },
      { label: 'Dec 1', showLabel: true, fullDate: 'Dec 1, 2026', webhooks: 43900, replays: 2710 },
      { label: 'Dec 2', showLabel: true, fullDate: 'Dec 2, 2026', webhooks: 47920, replays: 2650 },
    ],
  },
  '30 Days': {
    stats: {
      totalWebhooks: 1842500,
      totalReplays: 94280,
      successful: 94261,
      failed: 19,
      avgLatency: '14.0ms',
      webhooksSub: '30 Days • +24.1%',
      replaysSub: '30 Days • 99.98% SLA',
      successSub: 'Successful replays',
      failedSub: 'Failed replays',
      latencySub: 'Across all replays • p99 36ms',
    },
    points: [
      { label: 'Nov 3', showLabel: true, fullDate: 'Nov 3, 2026', webhooks: 42100, replays: 2180 },
      { label: 'Nov 6', showLabel: false, fullDate: 'Nov 6, 2026', webhooks: 49800, replays: 2540 },
      { label: 'Nov 9', showLabel: true, fullDate: 'Nov 9, 2026', webhooks: 46200, replays: 2310 },
      { label: 'Nov 12', showLabel: false, fullDate: 'Nov 12, 2026', webhooks: 58400, replays: 3190 },
      { label: 'Nov 15', showLabel: true, fullDate: 'Nov 15, 2026', webhooks: 53900, replays: 2840 },
      { label: 'Nov 18', showLabel: false, fullDate: 'Nov 18, 2026', webhooks: 66200, replays: 3620 },
      { label: 'Nov 21', showLabel: true, fullDate: 'Nov 21, 2026', webhooks: 74500, replays: 4180 },
      { label: 'Nov 24', showLabel: false, fullDate: 'Nov 24, 2026', webhooks: 69100, replays: 3790 },
      { label: 'Nov 27', showLabel: true, fullDate: 'Nov 27, 2026', webhooks: 78900, replays: 4460 },
      { label: 'Nov 30', showLabel: false, fullDate: 'Nov 30, 2026', webhooks: 72400, replays: 3980 },
      { label: 'Dec 2', showLabel: true, fullDate: 'Dec 2, 2026', webhooks: 81600, replays: 4620 },
    ],
  },
};

const TIMEFRAMES = ['1 Day', '7 Days', '30 Days'];

export default function LandingAnalyticsShowcase() {
  const [timeframe, setTimeframe] = useState('1 Day');
  const [hoverIdx, setHoverIdx] = useState(null);
  const [hoveredDonutId, setHoveredDonutId] = useState(null);

  const preset = SHOWCASE_PRESETS[timeframe];
  const { stats, points } = preset;

  // Line Chart geometry (matches Dashboard LineChart ratios)
  const svgWidth = 740;
  const svgHeight = 250;
  const padLeft = 14;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 32;
  const chartWidth = svgWidth - padLeft - padRight;
  const chartHeight = svgHeight - padTop - padBottom;
  const baseline = padTop + chartHeight;

  const { webhookPoints, replayPoints, webhookLinePath, replayLinePath, webhookAreaPath } =
    useMemo(() => {
      const maxVal = Math.max(...points.map((p) => Math.max(p.webhooks, p.replays)), 10);
      const maxY = maxVal * 1.12;
      const n = points.length;
      const stepX = n > 1 ? chartWidth / (n - 1) : chartWidth / 2;

      const wPts = points.map((p, idx) => {
        const x = padLeft + idx * stepX;
        const y = padTop + chartHeight - (p.webhooks / maxY) * chartHeight;
        return { x, y, val: p.webhooks, point: p };
      });

      const rPts = points.map((p, idx) => {
        const x = padLeft + idx * stepX;
        const y = padTop + chartHeight - (p.replays / maxY) * chartHeight;
        return { x, y, val: p.replays, point: p };
      });

      const wPath = generateBezierSpline(wPts, baseline);
      const rPath = generateBezierSpline(rPts, baseline);
      const areaPath =
        wPts.length && wPath
          ? `${wPath} L ${wPts[wPts.length - 1].x.toFixed(1)} ${baseline} L ${wPts[0].x.toFixed(1)} ${baseline} Z`
          : '';

      return {
        webhookPoints: wPts,
        replayPoints: rPts,
        webhookLinePath: wPath,
        replayLinePath: rPath,
        webhookAreaPath: areaPath,
      };
    }, [points, chartWidth, chartHeight, padLeft, padTop, baseline]);

  // Donut Chart geometry (matches Dashboard DonutChart)
  const donutMetrics = useMemo(
    () => [
      { id: 'webhooks', label: 'Total Webhooks', shortLabel: 'Webhooks', value: stats.totalWebhooks, color: '#9333EA' },
      { id: 'replays', label: 'Total Replays', shortLabel: 'Replays', value: stats.totalReplays, color: '#E4E4E7' },
      { id: 'successful', label: 'Successful Replays', shortLabel: 'Successful', value: stats.successful, color: '#4ae54a' },
      { id: 'failed', label: 'Failed Replays', shortLabel: 'Failed', value: stats.failed, color: '#ef3b2c' },
    ],
    [stats]
  );

  const donutSize = 210;
  const donutStroke = 22;
  const donutRadius = (donutSize - donutStroke) / 2 - 4;
  const donutCenter = donutSize / 2;
  const donutCircumference = 2 * Math.PI * donutRadius;

  const donutSegments = useMemo(() => {
    const active = donutMetrics.filter((m) => m.value > 0);
    const total = active.reduce((sum, m) => sum + m.value, 0);
    if (!total) return [];

    const gapTotal = active.length > 1 ? active.length * 6 : 0;
    const avail = Math.max(donutCircumference - gapTotal, 0);
    let offset = 0;

    return donutMetrics.map((m) => {
      if (m.value <= 0) return { ...m, arcLength: 0 };
      const arcLength = Math.max((m.value / total) * avail, 5);
      const dasharray = `${arcLength} ${donutCircumference - arcLength}`;
      const dashoffset = -offset;
      offset += arcLength + (active.length > 1 ? 6 : 0);
      return { ...m, arcLength, dasharray, dashoffset };
    });
  }, [donutMetrics, donutCircumference]);

  const activeDonut = hoveredDonutId
    ? donutMetrics.find((m) => m.id === hoveredDonutId)
    : null;

  const activePoint = hoverIdx != null ? points[hoverIdx] : null;
  const activeW = hoverIdx != null ? webhookPoints[hoverIdx] : null;
  const activeR = hoverIdx != null ? replayPoints[hoverIdx] : null;

  const kpiCards = [
    { label: 'Total Webhooks', value: formatCount(stats.totalWebhooks), sub: stats.webhooksSub },
    { label: 'Total Replays', value: formatCount(stats.totalReplays), sub: stats.replaysSub },
    { label: 'Successful', value: formatCount(stats.successful), sub: stats.successSub },
    { label: 'Failed', value: formatCount(stats.failed), sub: stats.failedSub },
    { label: 'Avg Delivery Latency', value: stats.avgLatency, sub: stats.latencySub },
  ];

  const handleSvgMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * svgWidth;
    let closest = 0;
    let minDiff = Infinity;
    webhookPoints.forEach((pt, idx) => {
      const diff = Math.abs(pt.x - svgX);
      if (diff < minDiff) {
        minDiff = diff;
        closest = idx;
      }
    });
    setHoverIdx(closest);
  };

  return (
    <div className="landing-analytics-backdrop">
      <div className="landing-analytics-shell">
        {/* Top Row: 5 Dashboard KPI Stat Cards */}
        <div className="landing-dash-stats-grid">
          {kpiCards.map((card) => (
            <div key={card.label} className="landing-dash-stat-card">
              <div className="landing-dash-stat-label">{card.label}</div>
              <div className="landing-dash-stat-value">{card.value}</div>
              <div className="landing-dash-stat-sub">{card.sub}</div>
            </div>
          ))}
        </div>

        {/* Bottom Row: Webhook Activity Line Chart (2fr) + Event Overview Donut (1fr) */}
        <div className="landing-dash-charts-grid">
          {/* Left: Webhook Activity Card */}
          <div className="landing-dash-panel-card landing-dash-line-card">
            <div className="landing-dash-panel-header">
              <div>
                <h3 className="landing-dash-panel-title">WEBHOOK ACTIVITY</h3>
                <p className="landing-dash-panel-sub">Webhook and replay activity over time</p>
              </div>

              <div className="landing-dash-panel-controls">
                <div className="landing-dash-legend">
                  <span className="landing-dash-legend-item">
                    <span className="landing-dash-dot" style={{ backgroundColor: '#9333EA' }} />
                    <span>Webhooks</span>
                  </span>
                  <span className="landing-dash-legend-item">
                    <span className="landing-dash-dot" style={{ backgroundColor: '#E4E4E7' }} />
                    <span>Replays</span>
                  </span>
                </div>

                <div className="landing-dash-segmented" role="group" aria-label="Preview Timeframe">
                  {TIMEFRAMES.map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      className={`landing-dash-seg-btn ${timeframe === tf ? 'active' : ''}`}
                      onClick={() => {
                        setTimeframe(tf);
                        setHoverIdx(null);
                      }}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="landing-dash-line-wrap">
              <svg
                className="landing-dash-line-svg"
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                onMouseMove={handleSvgMouseMove}
                onMouseLeave={() => setHoverIdx(null)}
              >
                <defs>
                  <linearGradient id="landingWebhookArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#9333EA" stopOpacity="0.34" />
                    <stop offset="65%" stopColor="#4B0082" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#4B0082" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {[0, 0.33, 0.66, 1].map((frac, idx) => {
                  const yPos = baseline - frac * chartHeight;
                  return (
                    <line
                      key={idx}
                      x1={padLeft}
                      y1={yPos}
                      x2={svgWidth - padRight}
                      y2={yPos}
                      stroke={idx === 0 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.08)'}
                      strokeWidth="1"
                      strokeDasharray={idx === 0 ? undefined : '4 4'}
                    />
                  );
                })}

                {webhookAreaPath && <path d={webhookAreaPath} fill="url(#landingWebhookArea)" />}

                {replayLinePath && (
                  <path
                    d={replayLinePath}
                    fill="none"
                    stroke="#E4E4E7"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                  />
                )}

                {webhookLinePath && (
                  <path
                    d={webhookLinePath}
                    fill="none"
                    stroke="#9333EA"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}

                {hoverIdx != null && activeW && (
                  <line
                    x1={activeW.x}
                    y1={padTop}
                    x2={activeW.x}
                    y2={baseline}
                    stroke="#C084FC"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    opacity="0.7"
                  />
                )}

                {webhookPoints.map((pt, idx) => (
                  <circle
                    key={`lw-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={hoverIdx === idx ? 5.5 : 3.5}
                    fill="#0b0812"
                    stroke="#9333EA"
                    strokeWidth={hoverIdx === idx ? 2.5 : 2}
                  />
                ))}

                {replayPoints.map((pt, idx) => (
                  <circle
                    key={`lr-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={hoverIdx === idx ? 4.5 : 2.5}
                    fill="#0b0812"
                    stroke="#E4E4E7"
                    strokeWidth="1.8"
                  />
                ))}

                {points.map((p, idx) => {
                  if (!p.showLabel) return null;
                  const pt = webhookPoints[idx];
                  const anchor = idx === 0 ? 'start' : idx === points.length - 1 ? 'end' : 'middle';
                  return (
                    <text
                      key={`lt-${idx}`}
                      x={pt.x}
                      y={svgHeight - 8}
                      textAnchor={anchor}
                      className="landing-dash-axis-label"
                    >
                      {p.label}
                    </text>
                  );
                })}
              </svg>

              {hoverIdx != null && activePoint && activeW && (
                <div
                  className="landing-dash-tooltip"
                  style={{
                    left: `${(activeW.x / svgWidth) * 100}%`,
                    top: `${(Math.min(activeW.y, activeR?.y ?? activeW.y) / svgHeight) * 100}%`,
                    transform: `translate(${activeW.x > svgWidth * 0.72 ? '-104%' : activeW.x < svgWidth * 0.28 ? '4%' : '-50%'}, -114%)`,
                  }}
                >
                  <div className="landing-dash-tooltip-date">{activePoint.fullDate}</div>
                  <div className="landing-dash-tooltip-row">
                    <span className="landing-dash-dot" style={{ backgroundColor: '#9333EA' }} />
                    <span>Webhooks</span>
                    <strong>{formatCount(activePoint.webhooks)}</strong>
                  </div>
                  <div className="landing-dash-tooltip-row">
                    <span className="landing-dash-dot" style={{ backgroundColor: '#E4E4E7' }} />
                    <span>Replays</span>
                    <strong>{formatCount(activePoint.replays)}</strong>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Event Overview Donut Card */}
          <div className="landing-dash-panel-card landing-dash-donut-card">
            <div className="landing-dash-panel-header">
              <div>
                <h3 className="landing-dash-panel-title">EVENT OVERVIEW</h3>
                <p className="landing-dash-panel-sub">Metric Overview</p>
              </div>
            </div>

            <div className="landing-dash-donut-wrap">
              <div className="landing-dash-donut-visual">
                <svg width={donutSize} height={donutSize} viewBox={`0 0 ${donutSize} ${donutSize}`}>
                  <circle
                    cx={donutCenter}
                    cy={donutCenter}
                    r={donutRadius}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.08)"
                    strokeWidth={donutStroke - 4}
                  />
                  <g transform={`rotate(-90 ${donutCenter} ${donutCenter})`}>
                    {donutSegments.map((seg) => {
                      if (seg.arcLength <= 0) return null;
                      const isHovered = hoveredDonutId === seg.id;
                      const anyHovered = hoveredDonutId != null;
                      return (
                        <circle
                          key={seg.id}
                          cx={donutCenter}
                          cy={donutCenter}
                          r={donutRadius}
                          fill="none"
                          stroke={seg.color}
                          strokeWidth={isHovered ? donutStroke + 3 : donutStroke}
                          strokeDasharray={seg.dasharray}
                          strokeDashoffset={seg.dashoffset}
                          strokeLinecap="round"
                          style={{
                            opacity: anyHovered && !isHovered ? 0.35 : 1,
                            transition: 'all 0.2s ease',
                            cursor: 'pointer',
                          }}
                          onMouseEnter={() => setHoveredDonutId(seg.id)}
                          onMouseLeave={() => setHoveredDonutId(null)}
                        />
                      );
                    })}
                  </g>
                </svg>

                <div className="landing-dash-donut-center">
                  <span className="landing-dash-donut-title">
                    {activeDonut ? activeDonut.label.toUpperCase() : 'TOTAL WEBHOOKS'}
                  </span>
                  <span
                    className="landing-dash-donut-num"
                    style={{ color: activeDonut ? activeDonut.color : '#C084FC' }}
                  >
                    {formatCount(activeDonut ? activeDonut.value : stats.totalWebhooks)}
                  </span>
                  <span className="landing-dash-donut-sub">
                    {activeDonut ? 'Selected Metric' : `${timeframe} Total`}
                  </span>
                </div>
              </div>

              <div className="landing-dash-donut-list">
                {donutMetrics.map((m) => (
                  <div
                    key={m.id}
                    className={`landing-dash-donut-row ${hoveredDonutId === m.id ? 'active' : ''}`}
                    onMouseEnter={() => setHoveredDonutId(m.id)}
                    onMouseLeave={() => setHoveredDonutId(null)}
                  >
                    <div className="landing-dash-donut-row-left">
                      <span className="landing-dash-dot" style={{ backgroundColor: m.color }} />
                      <span>{m.shortLabel}</span>
                    </div>
                    <span className="landing-dash-donut-row-val">{formatCount(m.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
