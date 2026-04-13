const { getDb } = require('../db/db');
const emitter = require('../socket/emitter');
const alertManager = require('./alert-manager');

function buildDependencyGraph(services) {
  // Map service_name -> list of service_names that depend on it
  const dependents = {};
  const dependsOnMap = {};
  for (const svc of services) {
    dependents[svc.service_name] = dependents[svc.service_name] || [];
    dependsOnMap[svc.service_name] = svc.depends_on
      ? svc.depends_on.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
  }
  for (const svc of services) {
    for (const dep of dependsOnMap[svc.service_name]) {
      if (!dependents[dep]) dependents[dep] = [];
      dependents[dep].push(svc.service_name);
    }
  }
  return { dependents, dependsOnMap };
}

function getDownstream(serviceName, dependents) {
  const visited = new Set();
  const queue = [serviceName];
  while (queue.length) {
    const cur = queue.shift();
    for (const dep of dependents[cur] || []) {
      if (!visited.has(dep)) {
        visited.add(dep);
        queue.push(dep);
      }
    }
  }
  return [...visited];
}

async function runRCA(probeResult) {
  const db = getDb();
  const { app_id, services: probeServices, timestamp } = probeResult;

  // Load services with dependency info
  const dbServices = db.prepare('SELECT * FROM services WHERE app_id = ?').all(app_id);

  // Build lookup
  const serviceMap = {};
  for (const svc of probeServices) {
    serviceMap[svc.service_name] = svc;
  }
  const dbServiceMap = {};
  for (const svc of dbServices) {
    dbServiceMap[svc.service_name] = svc;
  }

  const { dependents, dependsOnMap } = buildDependencyGraph(dbServices);

  const downServices = probeServices.filter((s) => s.is_down);
  const anomalyServices = probeServices.filter((s) => s.is_anomaly && !s.is_down);
  const allDown = downServices.length === probeServices.length && probeServices.length > 0;

  const triggeredRules = [];
  let rootCause = 'HEALTHY';
  let rootCauseService = 'none';
  let affected = [];
  let severity = 'info';
  let confidence = 1.0;
  let explanation = 'All services are operating within normal parameters.';

  // Rule 1: GATEWAY_FAILURE
  if (allDown) {
    triggeredRules.push('GATEWAY_FAILURE');
    rootCause = 'GATEWAY_FAILURE';
    rootCauseService = 'gateway';
    affected = probeServices.map((s) => s.service_name);
    severity = 'critical';
    confidence = 0.9;
    explanation =
      'All services are unreachable. The root cause is likely the domain gateway, load balancer, or DNS resolution failure.';
  }

  // Rule 2: SINGLE_SERVICE_FAILURE
  if (!allDown && downServices.length === 1 && anomalyServices.length === 0) {
    triggeredRules.push('SINGLE_SERVICE_FAILURE');
    const failed = downServices[0];
    rootCause = 'SINGLE_SERVICE_FAILURE';
    rootCauseService = failed.service_name;
    affected = [failed.service_name];
    severity = 'critical';
    confidence = 0.85;
    explanation = `Isolated failure detected in ${failed.service_name}. All dependent services remain operational, pointing directly to this service as the root cause.`;
  }

  // Rule 3: DEPENDENCY_CASCADE
  if (!allDown && downServices.length > 1) {
    // Find root cause: a failed service with no upstream failed dependency
    let cascadeRootCause = null;
    let cascadeAffected = [];

    for (const failedSvc of downServices) {
      const upstreams = dependsOnMap[failedSvc.service_name] || [];
      const hasFailedUpstream = upstreams.some((up) => serviceMap[up] && serviceMap[up].is_down);
      if (!hasFailedUpstream) {
        cascadeRootCause = failedSvc.service_name;
        cascadeAffected = getDownstream(failedSvc.service_name, dependents).filter(
          (name) => serviceMap[name] && (serviceMap[name].is_down || serviceMap[name].is_anomaly)
        );
        break;
      }
    }

    if (!cascadeRootCause) {
      cascadeRootCause = downServices[0].service_name;
      cascadeAffected = downServices.slice(1).map((s) => s.service_name);
    }

    triggeredRules.push('DEPENDENCY_CASCADE');
    rootCause = 'DEPENDENCY_CASCADE';
    rootCauseService = cascadeRootCause;
    affected = [cascadeRootCause, ...cascadeAffected];
    severity = 'critical';
    confidence = 0.75;
    const downstream = cascadeAffected.join(', ') || 'none';
    explanation = `Cascade failure detected. ${cascadeRootCause} failed first and propagated to ${downstream} through a dependency chain.`;
  }

  // Rule 4: PERFORMANCE_DEGRADATION
  if (downServices.length === 0 && anomalyServices.length >= 2) {
    triggeredRules.push('PERFORMANCE_DEGRADATION');
    rootCause = 'PERFORMANCE_DEGRADATION';
    rootCauseService = anomalyServices.map((s) => s.service_name).join(', ');
    affected = anomalyServices.map((s) => s.service_name);
    severity = 'warning';
    confidence = 0.65;
    const names = anomalyServices.map((s) => s.service_name).join(', ');
    explanation = `No outages detected, but latency is statistically elevated across ${names}. Possible causes: resource contention, upstream slowness, or increased traffic load.`;
  }

  // Rule 5: PARTIAL_DEGRADATION
  if (downServices.length === 0 && anomalyServices.length === 1) {
    triggeredRules.push('PARTIAL_DEGRADATION');
    const svc = anomalyServices[0];
    rootCause = 'PARTIAL_DEGRADATION';
    rootCauseService = svc.service_name;
    affected = [svc.service_name];
    severity = 'warning';
    confidence = 0.5;
    explanation = `${svc.service_name} is experiencing elevated latency (${svc.latency_ms}ms). Monitor for escalation.`;
  }

  if (triggeredRules.length === 0) {
    triggeredRules.push('HEALTHY');
  }

  const result = {
    app_id,
    root_cause: rootCause,
    root_cause_service: rootCauseService,
    affected,
    severity,
    confidence,
    explanation,
    triggered_rules: triggeredRules,
    timestamp: timestamp || new Date().toISOString(),
  };

  // Save to DB
  db.prepare(`
    INSERT INTO rca_results (app_id, root_cause, affected, severity, confidence, explanation, triggered_rules)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    app_id,
    rootCause,
    JSON.stringify(affected),
    severity,
    confidence,
    explanation,
    JSON.stringify(triggeredRules)
  );

  // Create alert if needed
  if (severity === 'critical' || severity === 'warning') {
    alertManager.createAlert({
      app_id,
      service_id: null,
      type: rootCause,
      message: explanation,
      severity,
    });
  }

  emitter.emit('rca_result', result);
  return result;
}

module.exports = { runRCA };
