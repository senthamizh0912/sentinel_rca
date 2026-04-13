const { getDb } = require('../db/db');
const emitter = require('../socket/emitter');

function createAlert({ app_id, service_id = null, type, message, severity }) {
  const db = getDb();

  // Deduplication: check if same type alert exists for this app in last 5 min and unresolved
  const existing = db.prepare(`
    SELECT id FROM alerts
    WHERE app_id = ? AND type = ? AND resolved = 0
      AND created_at >= datetime('now', '-5 minutes')
    LIMIT 1
  `).get(app_id, type);

  if (existing) return null;

  const result = db.prepare(`
    INSERT INTO alerts (app_id, service_id, type, message, severity)
    VALUES (?, ?, ?, ?, ?)
  `).run(app_id, service_id, type, message, severity);

  const alert = db.prepare('SELECT * FROM alerts WHERE id = ?').get(result.lastInsertRowid);
  emitter.emit('new_alert', alert);
  return alert;
}

function resolveAlert(id) {
  const db = getDb();
  db.prepare('UPDATE alerts SET resolved = 1 WHERE id = ?').run(id);
  const alert = db.prepare('SELECT * FROM alerts WHERE id = ?').get(id);
  emitter.emit('alert_resolved', { id, app_id: alert ? alert.app_id : null });
  return alert;
}

module.exports = { createAlert, resolveAlert };
