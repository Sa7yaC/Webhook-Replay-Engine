import React from 'react';
import MetricChange from './MetricChange';

export default function SummaryCard({ stats, type = 'webhooks' }) {
  const isReplays = type === 'replays';

  const cards = isReplays
    ? [
        {
          id: 'total-replays',
          title: 'Total Replays',
          value: stats?.totalReplays ?? '—',
          percentageChange: stats?.totalReplaysChange,
          subtext: stats?.timeRange || 'All time',
        },
        {
          id: 'successful-replays',
          title: 'Successful',
          value: stats?.successful ?? '—',
          percentageChange: stats?.successfulChange,
          subtext: 'Completed replays',
        },
        {
          id: 'failed-replays',
          title: 'Failed',
          value: stats?.failed ?? '—',
          percentageChange: stats?.failedChange,
          subtext: 'Failed replays',
        },
        {
          id: 'total-webhooks-ref',
          title: 'Webhooks In DB',
          value: stats?.totalWebhooks ?? '—',
          percentageChange: stats?.totalWebhooksChange,
          subtext: 'Available to replay',
        }
      ]
    : [
        {
          id: 'webhooks',
          title: 'Total Webhooks',
          value: stats?.totalWebhooks ?? '—',
          percentageChange: stats?.totalWebhooksChange,
          subtext: stats?.timeRange || 'All time',
        },
        {
          id: 'replays',
          title: 'Total Replays',
          value: stats?.totalReplays ?? '—',
          percentageChange: stats?.totalReplaysChange,
          subtext: stats?.timeRange || 'All time',
        },
        {
          id: 'successful',
          title: 'Successful',
          value: stats?.successful ?? '—',
          percentageChange: stats?.successfulChange ?? null,
          subtext: stats?.successfulSubtext || (stats?.successful !== '—' && stats?.successful != null ? 'Successful replays' : 'Delivery status not stored'),
        },
        {
          id: 'failed',
          title: 'Failed',
          value: stats?.failed ?? '—',
          percentageChange: stats?.failedChange ?? null,
          subtext: stats?.failedSubtext || (stats?.failed !== '—' && stats?.failed != null ? 'Failed replays' : 'Delivery status not stored'),
        },
        {
          id: 'avg-latency',
          title: 'Avg Delivery Latency',
          value: stats?.avgDeliveryLatency != null ? `${stats.avgDeliveryLatency}ms` : '—',
          percentageChange: stats?.avgDeliveryLatencyChange ?? null,
          subtext: stats?.avgDeliveryLatency != null ? 'Across all replays' : 'No replay data yet',
          invertChangeColor: true,
        }
      ];

  return (
    <div className="summary-grid">
      {cards.map((card) => (
        <div key={card.id} className="summary-card">
          <div className="summary-card-header">
            <h2 className="summary-label">{card.title}</h2>
            {card.percentageChange != null && (
              <MetricChange percentage={card.percentageChange} />
            )}
          </div>
          <div className="summary-value">{card.value}</div>
          {card.subtext && <div className="summary-subtext">{card.subtext}</div>}
        </div>
      ))}
    </div>
  );
}
