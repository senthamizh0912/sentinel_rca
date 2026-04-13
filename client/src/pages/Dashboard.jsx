import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { getApps, getStatus, getLogs, getRCAHistory, getAlerts, triggerAnalysis } from '../api';
import { useSocket } from '../hooks/useSocket';
import { useToast } from '../components/Toast';
import ServiceCard from '../components/ServiceCard';
import LatencyChart from '../components/LatencyChart';
import RCAPanel from '../components/RCAPanel';
import AlertsPanel from '../components/AlertsPanel';

export default function Dashboard() {
  const [apps, setApps] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [services, setServices] = useState([]);
  const [logs, setLogs] = useState([]);
  const [rca, setRca] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const { on } = useSocket();
  const toast = useToast();

  // Load apps list
  useEffect(() => {
    getApps()
      .then((data) => {
        setApps(data);
        if (data.length > 0 && !selectedAppId) setSelectedAppId(data[0].id);
      })
      .catch(() => toast('Failed to load apps', 'error'));
  }, []);

  // Load data when app changes
  const loadAppData = useCallback(async (appId) => {
    if (!appId) return;
    try {
      const [statusData, logsData, rcaData, alertsData] = await Promise.all([
        getStatus(appId),
        getLogs(appId, { limit: 100 }),
        getRCAHistory(appId, 1),
        getAlerts({ app_id: appId, resolved: 0, limit: 10 }),
      ]);
      setServices(statusData);
      setLogs(logsData.logs || []);
      setRca(rcaData[0] || null);
      setAlerts(alertsData);
    } catch (e) {
      toast('Failed to load app data', 'error');
    }
  }, []);

  useEffect(() => {
    loadAppData(selectedAppId);
  }, [selectedAppId]);

  // Socket.io real-time updates
  useEffect(() => {
    const off1 = on('probe_complete', (data) => {
      if (data.app_id !== selectedAppId) return;
      setServices(data.services.map((s) => ({
        service_id: s.service_id,
        service_name: s.service_name,
        endpoint: s.endpoint,
        status: s.status,
        latency_ms: s.latency_ms,
        is_anomaly: s.is_anomaly,
        is_down: s.is_down,
        timestamp: data.timestamp,
      })));
      // Append to logs for chart
      setLogs((prev) => {
        const newEntries = data.services.map((s) => ({
          service_name: s.service_name,
          latency_ms: s.latency_ms,
          status: s.status,
          is_anomaly: s.is_anomaly ? 1 : 0,
          timestamp: data.timestamp,
        }));
        return [...prev, ...newEntries].slice(-200);
      });
    });

    const off2 = on('rca_result', (data) => {
      if (data.app_id !== selectedAppId) return;
      setRca(data);
    });

    const off3 = on('new_alert', (alert) => {
      if (alert.app_id !== selectedAppId) return;
      setAlerts((prev) => [alert, ...prev].slice(0, 10));
      toast(`[${alert.severity.toUpperCase()}] ${alert.type}`, alert.severity === 'critical' ? 'error' : 'info');
    });

    const off4 = on('alert_resolved', ({ id }) => {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    });

    return () => { off1(); off2(); off3(); off4(); };
  }, [selectedAppId, on]);

  async function handleAnalyze() {
    if (!selectedAppId || analyzing) return;
    setAnalyzing(true);
    try {
      await triggerAnalysis(selectedAppId);
      toast('Analysis triggered', 'success');
      await loadAppData(selectedAppId);
    } catch {
      toast('Analysis failed', 'error');
    } finally {
      setAnalyzing(false);
    }
  }

  function handleAlertResolved(id) {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }

  const selectedApp = apps.find((a) => a.id === selectedAppId);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-slate-500">Real-time service health monitoring</p>
        </div>
        <div className="flex items-center gap-3 ml-auto">
          <select
            value={selectedAppId || ''}
            onChange={(e) => setSelectedAppId(parseInt(e.target.value))}
            className="text-sm px-3 py-2 rounded-lg text-white"
            style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}
          >
            {apps.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          <button
            onClick={handleAnalyze}
            disabled={analyzing}
            className="text-sm px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors disabled:opacity-50"
          >
            {analyzing ? 'Analyzing...' : '⟳ Analyze Now'}
          </button>
        </div>
      </div>

      {selectedApp && (
        <div className="text-xs text-slate-500 flex items-center gap-3">
          <span className="font-mono text-blue-400">{selectedApp.domain}</span>
          <span>· probe every {selectedApp.interval_ms / 1000}s</span>
          <span>· {services.length} services</span>
        </div>
      )}

      {/* Service Grid */}
      <section>
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">Service Health</h2>
        {services.length === 0 ? (
          <div className="flex items-center justify-center h-32 rounded-lg text-slate-500 text-sm" style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}>
            Waiting for first probe...
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {services.map((svc) => (
              <ServiceCard key={svc.service_id || svc.service_name} service={svc} />
            ))}
          </div>
        )}
      </section>

      {/* Latency Chart */}
      <section className="rounded-lg p-4" style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}>
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-4">Latency (Last 20 Readings)</h2>
        <LatencyChart logs={logs} services={services} />
      </section>

      {/* RCA + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-lg p-4" style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}>
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-4">Latest RCA Result</h2>
          <RCAPanel rca={rca} />
        </section>

        <section className="rounded-lg p-4" style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}>
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-4">
            Active Alerts
            {alerts.length > 0 && (
              <span className="ml-2 px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs">{alerts.length}</span>
            )}
          </h2>
          <AlertsPanel alerts={alerts} onResolved={handleAlertResolved} />
        </section>
      </div>
    </div>
  );
}
