import React from 'react';

const configs = {
  critical: { bg: 'bg-red-500/10',   text: 'text-red-400',   border: 'border-red-500/30' },
  warning:  { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' },
  info:     { bg: 'bg-blue-500/10',  text: 'text-blue-400',  border: 'border-blue-500/30' },
};

export default function SeverityBadge({ severity }) {
  const cfg = configs[severity] || configs.info;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border uppercase tracking-wide ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      {severity}
    </span>
  );
}
