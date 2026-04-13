const express = require('express');
const router = express.Router();
const { getDb } = require('../db/db');
const { runManualProbe } = require('../services/monitor');

// GET /api/rca/:app_id
router.get('/:app_id', (req, res) => {
  try {
    const db = getDb();
    const app_id = parseInt(req.params.app_id);
    const limit = parseInt(req.query.limit || '20');

    const app = db.prepare('SELECT * FROM apps WHERE id = ?').get(app_id);
    if (!app) {
      return res.status(404).json({ error: true, message: 'App not found', code: 'NOT_FOUND' });
    }

    const results = db
      .prepare('SELECT * FROM rca_results WHERE app_id = ? ORDER BY id DESC LIMIT ?')
      .all(app_id, limit);

    const parsed = results.map((r) => ({
      ...r,
      affected: JSON.parse(r.affected),
      triggered_rules: JSON.parse(r.triggered_rules),
    }));

    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: true, message: err.message, code: 'INTERNAL_ERROR' });
  }
});

// POST /api/analyze
router.post('/analyze', async (req, res) => {
  try {
    const { app_id } = req.body;
    if (!app_id) {
      return res.status(400).json({ error: true, message: 'app_id is required', code: 'VALIDATION_ERROR' });
    }

    const result = await runManualProbe(parseInt(app_id));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: true, message: err.message, code: 'INTERNAL_ERROR' });
  }
});

module.exports = router;
