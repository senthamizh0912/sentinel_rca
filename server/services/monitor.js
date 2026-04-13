const axios = require('axios');
const { getDb } = require('../db/db');
const emitter = require('../socket/emitter');
const { runRCA } = require('./rca-engine');

const PROBE_TIMEOUT_MS = parseInt(process.env.PROBE_TIMEOUT_MS || '8000');
const activeProbes = {}; // app_id -> intervalId
const probeRunning = {}; // app_id -> boolean

function getDynamicThreshold(serviceId) {
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT latency_ms FROM logs WHERE service_id = ? ORDER BY id DESC LIMIT 20'
    )
    .all(serviceId);

  if (rows.length < 5) return 2000;

  const latencies = rows.map((r) => r.latency_ms);
  const mean = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const variance = latencies.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / latencies.length;
  const stddev = Math.sqrt(variance);
  return Math.round(mean + 2 * stddev);
}

async function probeService(domain, service) {
  const url = `${domain}${service.endpoint}`;
  const start = Date.now();
  try {
    const response = await axios.get(url, {
      timeout: PROBE_TIMEOUT_MS,
      validateStatus: () => true,
    });
    const latency = Date.now() - start;
    return { status: response.status, latency_ms: latency };
  } catch (err) {
    const latency = Date.now() - start;
    return { status: 0, latency_ms: latency };
  }
}

async function runProbeCycle(app) {
  if (probeRunning[app.id]) return;
  probeRunning[app.id] = true;

  const db = getDb();
  const services = db.prepare('SELECT * FROM services WHERE app_id = ?').all(app.id);

  try {
    const results = await Promise.allSettled(
      services.map((svc) => probeService(app.domain, svc))
    );

    const timestamp = new Date().toISOString();
    const probeServices = [];

    for (let i = 0; i < services.length; i++) {
      const svc = services[i];
      const outcome = results[i];
      let status = 0;
      let latency_ms = PROBE_TIMEOUT_MS;

      if (outcome.status === 'fulfilled') {
        status = outcome.value.status;
        latency_ms = outcome.value.latency_ms;
      }

      const threshold = getDynamicThreshold(svc.id);
      const is_anomaly = latency_ms > threshold ? 1 : 0;
      const is_down = status === 0 || status >= 500;

      db.prepare(
        'INSERT INTO logs (service_id, status, latency_ms, is_anomaly) VALUES (?, ?, ?, ?)'
      ).run(svc.id, status, latency_ms, is_anomaly);

      probeServices.push({
        service_id: svc.id,
        service_name: svc.service_name,
        endpoint: svc.endpoint,
        status,
        latency_ms,
        is_anomaly: is_anomaly === 1,
        is_down,
      });
    }

    const probeResult = { app_id: app.id, timestamp, services: probeServices };
    emitter.emit('probe_complete', probeResult);
    await runRCA(probeResult);
  } catch (err) {
    console.error(`Probe error for app ${app.id}:`, err.message);
  } finally {
    probeRunning[app.id] = false;
  }
}

function startMonitor(app) {
  if (activeProbes[app.id]) return;

  // Run immediately on start
  runProbeCycle(app);

  const intervalId = setInterval(() => runProbeCycle(app), app.interval_ms);
  activeProbes[app.id] = intervalId;
  console.log(`Started monitor for app ${app.id} (${app.name}) every ${app.interval_ms}ms`);
}

function stopMonitor(appId) {
  if (activeProbes[appId]) {
    clearInterval(activeProbes[appId]);
    delete activeProbes[appId];
    delete probeRunning[appId];
  }
}

function startAllMonitors() {
  const db = getDb();
  const apps = db.prepare('SELECT * FROM apps').all();
  for (const app of apps) {
    startMonitor(app);
  }
}

async function runManualProbe(appId) {
  const db = getDb();
  const app = db.prepare('SELECT * FROM apps WHERE id = ?').get(appId);
  if (!app) throw new Error(`App ${appId} not found`);
  probeRunning[appId] = false; // force allow
  await runProbeCycle(app);
  const result = db
    .prepare('SELECT * FROM rca_results WHERE app_id = ? ORDER BY id DESC LIMIT 1')
    .get(appId);
  return result;
}

module.exports = { startMonitor, stopMonitor, startAllMonitors, runManualProbe };
