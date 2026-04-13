const express = require('express');
const router = express.Router();
const { getDb } = require('../db/db');

// GET /api/status/:app_id
router.get('/status/:app_id', (req, res) => {
  try {
    const db = getDb();
    const app_id = parseInt(req.params.app_id);

    const app = db.prepare('SELECT * FROM apps WHERE id = ?').get(app_id);
    if (!app) {
      return res.status(404).json({ error: true, message: 'App not found', code: 'NOT_FOUND' });
    }

    const services = db.prepare('SELECT * FROM services WHERE app_id = ?').all(app_id);

    const result = services.map((svc) => {
      const log = db
        .prepare('SELECT * FROM logs WHERE service_id = ? ORDER BY id DESC LIMIT 1')
        .get(svc.id);
      return {
        service_id: svc.id,
        service_name: svc.service_name,
        endpoint: svc.endpoint,
        depends_on: svc.depends_on,
        status: log ? log.status : null,
        latency_ms: log ? log.latency_ms : null,
        is_anomaly: log ? log.is_anomaly === 1 : false,
        is_down: log ? (log.status === 0 || log.status >= 500) : null,
        timestamp: log ? log.timestamp : null,
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: true, message: err.message, code: 'INTERNAL_ERROR' });
  }
});

// GET /api/logs/:app_id
router.get('/logs/:app_id', (req, res) => {
  try {
    const db = getDb();
    const app_id = parseInt(req.params.app_id);
    const service_id = req.query.service_id ? parseInt(req.query.service_id) : null;
    const limit = parseInt(req.query.limit || '100');
    const offset = parseInt(req.query.offset || '0');

    const app = db.prepare('SELECT * FROM apps WHERE id = ?').get(app_id);
    if (!app) {
      return res.status(404).json({ error: true, message: 'App not found', code: 'NOT_FOUND' });
    }

    let query, params;
    if (service_id) {
      query = `
        SELECT l.*, s.service_name FROM logs l
        JOIN services s ON l.service_id = s.id
        WHERE s.app_id = ? AND l.service_id = ?
        ORDER BY l.id DESC LIMIT ? OFFSET ?
      `;
      params = [app_id, service_id, limit, offset];
    } else {
      query = `
        SELECT l.*, s.service_name FROM logs l
        JOIN services s ON l.service_id = s.id
        WHERE s.app_id = ?
        ORDER BY l.id DESC LIMIT ? OFFSET ?
      `;
      params = [app_id, limit, offset];
    }

    const logs = db.prepare(query).all(...params);

    // Total count
    let countQuery, countParams;
    if (service_id) {
      countQuery = `SELECT COUNT(*) as total FROM logs l JOIN services s ON l.service_id = s.id WHERE s.app_id = ? AND l.service_id = ?`;
      countParams = [app_id, service_id];
    } else {
      countQuery = `SELECT COUNT(*) as total FROM logs l JOIN services s ON l.service_id = s.id WHERE s.app_id = ?`;
      countParams = [app_id];
    }
    const { total } = db.prepare(countQuery).get(...countParams);

    res.json({ logs, total, limit, offset });
  } catch (err) {
    res.status(500).json({ error: true, message: err.message, code: 'INTERNAL_ERROR' });
  }
});

module.exports = router;
