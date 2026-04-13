import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getApps, getRCAHistory } from '../api';
import { useToast } from '../components/Toast';
import SeverityBadge from '../components/SeverityBadge';
import ConfidenceBar from '../components/ConfidenceBar';
import { formatDate } from '../utils';

function RCAEntry({ result }) {
  const [expanded, setExpanded] = useState(false);
  const affected = Array.isArray(result.affected) ? result.affected : JSON.parse(result.affected || '[]');
  const rules = Array.isArray(result.triggered_rules) ? result.triggered_rules : JSON.parse(result.triggered_rules || '[]');

  return (
    <motion.div
      layout
      className="rounded-lg overflow-hidden"
      style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}
    >
      <div
        className="flex items-start gap-3 p-4 cursor-pointer hover:bg-white/5 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <SeverityBadge severity={result.severity} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-sm font-bold text-white">{result.root_cause}</span>
            <span className="text-xs text-slate-500">{formatDate(result.timestamp)}</span>
          </div>
          <p className="text-sm text-slate-400 mt-1 leading-snug line-clamp-2">{result.explanation}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-24">
            <ConfidenceBar confidence={result.confidence} />
          </div>
          <span className="text-slate-500 text-sm">{expanded ? '▲' : '▼'}</span>
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 flex flex-col gap-3 border-t" style={{ borderColor: '#2a3045' }}>
              <div className="pt-3">
                <div className="text-xs text-slate-500 mb-1.5">Full Explanation</div>
                <p className="text-sm text-slate-300 leading-relaxed">{result.explanation}</p>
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
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function RCAHistory() {
  const [apps, setApps] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [history, setHistory] = useState([]);
  const toast = useToast();

  useEffect(() => {
    getApps()
      .then((data) => {
        setApps(data);
        if (data.length > 0) setSelectedAppId(data[0].id);
      })
      .catch(() => toast('Failed to load apps', 'error'));
  }, []);

  useEffect(() => {
    if (!selectedAppId) return;
    getRCAHistory(selectedAppId, 50)
      .then(setHistory)
      .catch(() => toast('Failed to load RCA history', 'error'));
  }, [selectedAppId]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-white">RCA History</h1>
          <p className="text-sm text-slate-500">Root cause analysis timeline</p>
        </div>
        <select
          value={selectedAppId || ''}
          onChange={(e) => setSelectedAppId(parseInt(e.target.value))}
          className="ml-auto text-sm px-3 py-2 rounded-lg text-white outline-none"
          style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}
        >
          {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>

      {/* Stats bar */}
      {history.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {['critical', 'warning', 'info'].map((sev) => {
            const count = history.filter((r) => r.severity === sev).length;
            const colors = { critical: 'text-red-400', warning: 'text-amber-400', info: 'text-blue-400' };
            return (
              <div key={sev} className="rounded-lg p-3 text-center" style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}>
                <div className={`text-2xl font-bold ${colors[sev]}`}>{count}</div>
                <div className="text-xs text-slate-500 capitalize mt-0.5">{sev}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Timeline */}
      <div className="flex flex-col gap-2">
        {history.length === 0 ? (
          <div className="flex items-center justify-center h-32 rounded-lg text-slate-500 text-sm" style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}>
            No RCA results yet — waiting for first probe...
          </div>
        ) : (
          history.map((result) => <RCAEntry key={result.id} result={result} />)
        )}
      </div>
    </div>
  );
}
