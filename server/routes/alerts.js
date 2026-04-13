const express = require('express');
const router = express.Router();
const { getDb } = require('../db/db');
const { resolveAlert } = require('../services/alert-manager');

// GET /api/alerts
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { app_id, resolved, limit = 50 } = req.query;

    let query = `
      SELECT a.*, ap.name as app_name FROM alerts a
      JOIN apps ap ON a.app_id = ap.id
      WHERE 1=1
    `;
    const params = [];

    if (app_id) {
      query += ' AND a.app_id = ?';
      params.push(parseInt(app_id));
    }
    if (resolved !== undefined) {
      query += ' AND a.resolved = ?';
      params.push(parseInt(resolved));
    }

    query += ' ORDER BY a.id DESC LIMIT ?';
    params.push(parseInt(limit));

    const alerts = db.prepare(query).all(...params);
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: true, message: err.message, code: 'INTERNAL_ERROR' });
  }
});

// PATCH /api/alerts/:id/resolve
router.patch('/:id/resolve', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const db = getDb();
    const alert = db.prepare('SELECT * FROM alerts WHERE id = ?').get(id);
    if (!alert) {
      return res.status(404).json({ error: true, message: 'Alert not found', code: 'NOT_FOUND' });
    }
    const updated = resolveAlert(id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: true, message: err.message, code: 'INTERNAL_ERROR' });
  }
});

module.exports = router;
