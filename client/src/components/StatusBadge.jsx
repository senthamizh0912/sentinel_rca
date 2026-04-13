import React from 'react';

const configs = {
  UP:       { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/30', dot: 'bg-green-400' },
  DOWN:     { bg: 'bg-red-500/10',   text: 'text-red-400',   border: 'border-red-500/30',   dot: 'bg-red-400' },
  DEGRADED: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30', dot: 'bg-amber-400' },
};

export default function StatusBadge({ status }) {
  const cfg = configs[status] || configs.UP;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} animate-pulse`} />
      {status}
    </span>
  );
}
