import React from 'react';
import SeverityBadge from './SeverityBadge';
import ConfidenceBar from './ConfidenceBar';
import { formatDate } from '../utils';

export default function RCAPanel({ rca }) {
  if (!rca) {
    return (
      <div className="flex items-center justify-center h-32 text-slate-500 text-sm">
        Waiting for first probe...
      </div>
    );
  }

  const affected = Array.isArray(rca.affected)
    ? rca.affected
    : JSON.parse(rca.affected || '[]');

  const rules = Array.isArray(rca.triggered_rules)
    ? rca.triggered_rules
    : JSON.parse(rca.triggered_rules || '[]');

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 flex-wrap">
        <SeverityBadge severity={rca.severity} />
        <span className="font-mono text-sm font-bold text-white">{rca.root_cause}</span>
        <span className="text-xs text-slate-500 ml-auto">{formatDate(rca.timestamp)}</span>
      </div>

      <p className="text-sm text-slate-300 leading-relaxed">{rca.explanation}</p>

      <div>
        <div className="text-xs text-slate-500 mb-1.5">Confidence</div>
        <ConfidenceBar confidence={rca.confidence} />
      </div>

      {affected.length > 0 && (
        <div>
          <div className="text-xs text-slate-500 mb-1.5">Affected Services</div>
          <div className="flex flex-wrap gap-1.5">
            {affected.map((svc) => (
              <span key={svc} className="px-2 py-0.5 rounded text-xs font-mono bg-red-500/10 text-red-300 border border-red-500/20">
                {svc}
              </span>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="text-xs text-slate-500 mb-1.5">Triggered Rules</div>
        <div className="flex flex-wrap gap-1.5">
          {rules.map((rule) => (
            <span key={rule} className="px-2 py-0.5 rounded text-xs font-mono bg-blue-500/10 text-blue-300 border border-blue-500/20">
              {rule}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
