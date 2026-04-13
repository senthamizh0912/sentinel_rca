import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SeverityBadge from './SeverityBadge';
import { formatDate } from '../utils';
import { resolveAlert } from '../api';

export default function AlertsPanel({ alerts, onResolved }) {
  if (!alerts || alerts.length === 0) {
    return (
      <div className="flex items-center justify-center h-24 text-slate-500 text-sm">
        No active alerts
      </div>
    );
  }

  async function handleResolve(id) {
    try {
      await resolveAlert(id);
      onResolved(id);
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <AnimatePresence>
        {alerts.map((alert) => (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.2 }}
            className="flex items-start gap-3 p-3 rounded-lg"
            style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}
          >
            <SeverityBadge severity={alert.severity} />
            <div className="flex-1 min-w-0">
              <div className="text-sm text-slate-200 leading-snug">{alert.message}</div>
              <div className="text-xs text-slate-500 mt-1">{formatDate(alert.created_at)}</div>
            </div>
            <button
              onClick={() => handleResolve(alert.id)}
              className="text-xs px-2 py-1 rounded border border-slate-600 text-slate-400 hover:text-white hover:border-slate-400 transition-colors shrink-0"
            >
              Resolve
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
