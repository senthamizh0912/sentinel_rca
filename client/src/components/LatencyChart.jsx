import React, { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend,
} from 'recharts';
import { formatTimestamp } from '../utils';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#a78bfa', '#f472b6', '#34d399', '#fb923c', '#60a5fa'];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg p-3 text-xs" style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}>
      <div className="text-slate-400 mb-1">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span style={{ color: p.color }}>●</span>
          <span className="text-slate-300">{p.name}:</span>
          <span className="text-white font-semibold">{p.value}ms</span>
        </div>
      ))}
    </div>
  );
}

export default function LatencyChart({ logs, services }) {
  const { chartData, serviceNames } = useMemo(() => {
    if (!logs || logs.length === 0) return { chartData: [], serviceNames: [] };

    // Group by timestamp bucket
    const byTime = {};
    const names = new Set();

    for (const log of logs) {
      const ts = formatTimestamp(log.timestamp);
      if (!byTime[ts]) byTime[ts] = { time: ts };
      byTime[ts][log.service_name] = log.latency_ms;
      names.add(log.service_name);
    }

    return {
      chartData: Object.values(byTime).slice(-20),
      serviceNames: [...names],
    };
  }, [logs]);

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-slate-500 text-sm">
        Waiting for first probe...
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#2a3045" />
        <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} interval="preserveStartEnd" />
        <YAxis tick={{ fill: '#64748b', fontSize: 10 }} unit="ms" />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
        {serviceNames.map((name, i) => (
          <Line
            key={name}
            type="monotone"
            dataKey={name}
            stroke={COLORS[i % COLORS.length]}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
