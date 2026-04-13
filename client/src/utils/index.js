export function formatLatency(ms) {
  if (ms === null || ms === undefined) return '—';
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${ms}ms`;
}

export function formatTimestamp(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleString();
}

export function severityColor(severity) {
  switch (severity) {
    case 'critical': return '#ef4444';
    case 'warning': return '#f59e0b';
    case 'info': return '#3b82f6';
    default: return '#6b7280';
  }
}

export function statusLabel(is_down, is_anomaly) {
  if (is_down) return 'DOWN';
  if (is_anomaly) return 'DEGRADED';
  return 'UP';
}

export function statusColor(is_down, is_anomaly) {
  if (is_down) return '#ef4444';
  if (is_anomaly) return '#f59e0b';
  return '#22c55e';
}
