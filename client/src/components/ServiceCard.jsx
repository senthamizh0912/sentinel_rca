import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import StatusBadge from './StatusBadge';
import { formatLatency, formatTimestamp, statusLabel, statusColor } from '../utils';

export default function ServiceCard({ service }) {
  const { service_name, endpoint, status, latency_ms, is_anomaly, is_down, timestamp } = service;
  const label = statusLabel(is_down, is_anomaly);
  const borderColor = statusColor(is_down, is_anomaly);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="rounded-lg p-4 flex flex-col gap-3"
      style={{
        background: '#1a1f2e',
        border: `1px solid ${borderColor}33`,
        boxShadow: is_down ? `0 0 12px ${borderColor}22` : 'none',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-semibold text-white text-sm">{service_name}</div>
          <div className="text-xs text-slate-400 font-mono mt-0.5 truncate max-w-[180px]">{endpoint}</div>
        </div>
        <StatusBadge status={status === null ? 'UP' : label} />
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <div className="text-slate-500 mb-0.5">Latency</div>
          <div className="font-semibold text-white">{formatLatency(latency_ms)}</div>
        </div>
        <div>
          <div className="text-slate-500 mb-0.5">HTTP Status</div>
          <div className="font-semibold" style={{ color: status === 0 ? '#ef4444' : status >= 400 ? '#f59e0b' : '#22c55e' }}>
            {status === null ? '—' : status === 0 ? 'Timeout' : status}
          </div>
        </div>
      </div>

      <div className="text-xs text-slate-500">
        Last checked: {formatTimestamp(timestamp)}
      </div>
    </motion.div>
  );
}
