import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getApps, createApp, deleteApp } from '../api';
import { useToast } from '../components/Toast';
import { formatDate } from '../utils';

const INTERVALS = [
  { label: '15 seconds', value: 15000 },
  { label: '30 seconds', value: 30000 },
  { label: '1 minute', value: 60000 },
  { label: '5 minutes', value: 300000 },
];

function ServiceRow({ index, svc, allServices, onChange, onRemove }) {
  const others = allServices.filter((_, i) => i !== index);
  return (
    <div className="flex gap-2 items-start">
      <div className="flex-1 grid grid-cols-2 gap-2">
        <input
          placeholder="Service name"
          value={svc.service_name}
          onChange={(e) => onChange(index, 'service_name', e.target.value)}
          className="px-3 py-2 rounded-lg text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
          style={{ background: '#0f1117', border: '1px solid #2a3045' }}
        />
        <input
          placeholder="Endpoint (e.g. /health)"
          value={svc.endpoint}
          onChange={(e) => onChange(index, 'endpoint', e.target.value)}
          className="px-3 py-2 rounded-lg text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
          style={{ background: '#0f1117', border: '1px solid #2a3045' }}
        />
      </div>
      <select
        value={svc.depends_on || ''}
        onChange={(e) => onChange(index, 'depends_on', e.target.value || null)}
        className="px-2 py-2 rounded-lg text-sm text-slate-300 outline-none"
        style={{ background: '#0f1117', border: '1px solid #2a3045', minWidth: 120 }}
      >
        <option value="">No dependency</option>
        {others.filter((o) => o.service_name).map((o, i) => (
          <option key={i} value={o.service_name}>{o.service_name}</option>
        ))}
      </select>
      <button onClick={() => onRemove(index)} className="text-red-400 hover:text-red-300 px-2 py-2 text-lg leading-none">×</button>
    </div>
  );
}

export default function Apps() {
  const [apps, setApps] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', domain: '', interval_ms: 30000, services: [{ service_name: '', endpoint: '', depends_on: null }] });
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadApps();
  }, []);

  async function loadApps() {
    try {
      const data = await getApps();
      setApps(data);
    } catch {
      toast('Failed to load apps', 'error');
    }
  }

  function updateServiceRow(index, field, value) {
    setForm((f) => {
      const services = [...f.services];
      services[index] = { ...services[index], [field]: value };
      return { ...f, services };
    });
  }

  function addServiceRow() {
    setForm((f) => ({ ...f, services: [...f.services, { service_name: '', endpoint: '', depends_on: null }] }));
  }

  function removeServiceRow(index) {
    setForm((f) => ({ ...f, services: f.services.filter((_, i) => i !== index) }));
  }

  async function handleSubmit() {
    if (!form.name.trim()) return toast('App name is required', 'error');
    try { new URL(form.domain); } catch { return toast('Domain must be a valid URL', 'error'); }
    const validServices = form.services.filter((s) => s.service_name && s.endpoint);
    if (validServices.length === 0) return toast('At least one service with name and endpoint is required', 'error');

    setSubmitting(true);
    try {
      const app = await createApp({ ...form, services: validServices });
      toast('App created', 'success');
      setShowForm(false);
      setForm({ name: '', domain: '', interval_ms: 30000, services: [{ service_name: '', endpoint: '', depends_on: null }] });
      await loadApps();
      navigate(`/?app=${app.id}`);
    } catch (e) {
      toast(e.response?.data?.message || 'Failed to create app', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this app and all its data?')) return;
    try {
      await deleteApp(id);
      toast('App deleted', 'success');
      setApps((prev) => prev.filter((a) => a.id !== id));
    } catch {
      toast('Failed to delete app', 'error');
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Apps</h1>
          <p className="text-sm text-slate-500">Manage monitored applications</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="text-sm px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors"
        >
          {showForm ? '× Cancel' : '+ Add App'}
        </button>
      </div>

      {/* Add App Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-lg p-5 flex flex-col gap-4" style={{ background: '#1a1f2e', border: '1px solid #2a3045' }}>
              <h2 className="text-base font-semibold text-white">New Application</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">App Name</label>
                  <input
                    placeholder="My API"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                    style={{ background: '#0f1117', border: '1px solid #2a3045' }}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Domain URL</label>
                  <input
                    placeholder="https://api.example.com"
                    value={form.domain}
                    onChange={(e) => setForm((f) => ({ ...f, domain: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                    style={{ background: '#0f1117', border: '1px solid #2a3045' }}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 mb-1 block">Probe Interval</label>
                <select
                  value={form.interval_ms}
                  onChange={(e) => setForm((f) => ({ ...f, interval_ms: parseInt(e.target.value) }))}
                  className="px-3 py-2 rounded-lg text-sm text-white outline-none"
                  style={{ background: '#0f1117', border: '1px solid #2a3045' }}
                >
                  {INTERVALS.map((i) => (
                    <option key={i.value} value={i.value}>{i.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs text-slate-400">Services</label>
                  <button onClick={addServiceRow} className="text-xs text-blue-400 hover:text-blue-300">+ Add service</button>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 px-1">
                    <span>Name</span><span>Endpoint</span>
                  </div>
                  {form.services.map((svc, i) => (
                    <ServiceRow
                      key={i}
                      index={i}
                      svc={svc}
                      allServices={form.services}
                      onChange={updateServiceRow}
                      onRemove={removeServiceRow}
                    />
                  ))}
                </div>
              </div>

              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="self-start text-sm px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Create App'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Apps Table */}
      <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #2a3045' }}>
        {apps.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-slate-500 text-sm" style={{ background: '#1a1f2e' }}>
            No apps registered yet
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wide" style={{ background: '#131720' }}>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Domain</th>
                <th className="px-4 py-3 font-medium">Interval</th>
                <th className="px-4 py-3 font-medium">Services</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {apps.map((app, i) => (
                <tr
                  key={app.id}
                  style={{ background: i % 2 === 0 ? '#1a1f2e' : '#161b28', borderTop: '1px solid #2a3045' }}
                >
                  <td className="px-4 py-3 font-medium text-white">{app.name}</td>
                  <td className="px-4 py-3 font-mono text-blue-400 text-xs">{app.domain}</td>
                  <td className="px-4 py-3 text-slate-400">{app.interval_ms / 1000}s</td>
                  <td className="px-4 py-3 text-slate-400">{app.services?.length || 0}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{formatDate(app.created_at)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleDelete(app.id)}
                      className="text-xs px-2 py-1 rounded border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
