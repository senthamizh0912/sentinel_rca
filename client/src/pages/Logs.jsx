import React, { useState, useEffect, useRef } from 'react';
import { getApps, getLogs } from '../api';
import { useToast } from '../components/Toast';
import { formatDate, formatLatency } from '../utils';

const PAGE_SIZE = 50;

export default function Logs() {
  const [apps, setApps] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [selectedServiceId, setSelectedServiceId] = useState(null);
  const [services, setServices] = useState([]);
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const autoRefreshRef = useRef(null);
  const toast = useToast();

  useEffect(() => {
    getApps()
      .then((data) => {
        setApps(data);
        if (data.length > 0) {
          setSelectedAppId(data[0].id);
          setServices(data[0].services || []);
        }
      })
      .catch(() => toast('Failed to load apps', 'error'));
  }, []);

  useEffect(() => {
    if (!selectedAppId) return;
    const app = apps.find((a) => a.id === selectedAppId);
    setServices(app?.services || []);
    setSelectedServiceId(null);
    setPage(0);
  }, [selectedAppId]);

  useEffect(() => {
    fetchLogs();
  }, [selectedAppId, selectedServiceId, page]);

  useEffect(() => {
    if (autoRefresh) {
      autoRefreshRef.current = setInterval(fetchLogs, 10000);
    } else {
      clearInterval(autoRefreshRef.current);
    }
    return () => clearInterval(autoRefreshRef.current);
  }, [autoRefresh, selectedAppId, selectedServiceId, page]);

  async function fetchLogs() {
    if (!selectedAppId) return;
    try {
      const params = { limit: PAGE_SIZE, offset: page * PAGE_SIZE };
      if (selectedServiceId) params.service_id = selectedServiceId;
      const data = await getLogs(selectedAppId, params);
      setLogs(data.logs || []);
      setTotal(data.total || 0);
    } catch {
      toast('Failed to load logs', 'error');
    }
  }

  function rowStyle(log) {
    if (log.status === 0 || log.status >= 500) return { background: '#2a1a1a', borderLeft: '3px solid #ef4444' };
    if (log.is_anomaly) return { background: '#2a2210', borderLeft: '3px solid #f59e0b' };
    return { background: 'transparent', borderLeft: '3px solid transparent' };
  }

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-white">Logs</h1>
        <p className="text-sm text-slate-500">Probe history and anomaly records</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={selectedAppId || ''}
          onChange={(e) => setSelectedAppId(parseInt(e.target.value))}
          className="text-sm px-3 py-2 rounded-lg text-white outline-none"
          style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}
        >
          {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>

        <select
          value={selectedServiceId || ''}
          onChange={(e) => { setSelectedServiceId(e.target.value ? parseInt(e.target.value) : null); setPage(0); }}
          className="text-sm px-3 py-2 rounded-lg text-white outline-none"
          style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}
        >
          <option value="">All services</option>
          {services.map((s) => <option key={s.id} value={s.id}>{s.service_name}</option>)}
        </select>

        <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer ml-auto">
          <div
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`w-9 h-5 rounded-full relative transition-colors cursor-pointer ${autoRefresh ? 'bg-blue-600' : 'bg-slate-700'}`}
          >
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${autoRefresh ? 'left-4' : 'left-0.5'}`} />
          </div>
          Auto-refresh
        </label>
      </div>

      {/* Legend */}
      <div className="flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-red-500" /> Down / Error</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-amber-500" /> Anomaly</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-green-500" /> Normal</span>
      </div>

      {/* Table */}
      <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #2a3045' }}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500 uppercase tracking-wide" style={{ background: '#131720' }}>
              <th className="px-4 py-3 font-medium">Time</th>
              <th className="px-4 py-3 font-medium">Service</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Latency</th>
              <th className="px-4 py-3 font-medium">Anomaly</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  {selectedAppId ? 'Waiting for first probe...' : 'Select an app'}
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} style={{ ...rowStyle(log), borderTop: '1px solid #2a3045' }}>
                  <td className="px-4 py-2.5 text-xs text-slate-400 font-mono whitespace-nowrap">{formatDate(log.timestamp)}</td>
                  <td className="px-4 py-2.5 font-medium text-white">{log.service_name}</td>
                  <td className="px-4 py-2.5">
                    <span className={`font-mono text-xs ${log.status === 0 ? 'text-red-400' : log.status >= 400 ? 'text-amber-400' : 'text-green-400'}`}>
                      {log.status === 0 ? 'TIMEOUT' : log.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-300 font-mono text-xs">{formatLatency(log.latency_ms)}</td>
                  <td className="px-4 py-2.5">
                    {log.is_anomaly ? (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">YES</span>
                    ) : (
                      <span className="text-xs text-slate-600">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500">
            {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total} entries
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-3 py-1.5 rounded-lg text-slate-300 disabled:opacity-30 hover:bg-white/5 transition-colors"
              style={{ border: '1px solid #2a3045' }}
            >
              ← Previous
            </button>
            <span className="px-3 py-1.5 text-slate-400">
              Page {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="px-3 py-1.5 rounded-lg text-slate-300 disabled:opacity-30 hover:bg-white/5 transition-colors"
              style={{ border: '1px solid #2a3045' }}
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
