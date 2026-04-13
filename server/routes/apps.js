const express = require('express');
const router = express.Router();
const { getDb } = require('../db/db');
const { startMonitor, stopMonitor } = require('../services/monitor');

// GET /api/apps
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const apps = db.prepare('SELECT * FROM apps ORDER BY created_at DESC').all();

    const result = apps.map((app) => {
      const services = db.prepare('SELECT * FROM services WHERE app_id = ?').all(app.id);
      const servicesWithHealth = services.map((svc) => {
        const lastLog = db
          .prepare('SELECT * FROM logs WHERE service_id = ? ORDER BY id DESC LIMIT 1')
          .get(svc.id);
        return { ...svc, last_log: lastLog || null };
      });
      return { ...app, services: servicesWithHealth };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: true, message: err.message, code: 'INTERNAL_ERROR' });
  }
});

// POST /api/apps
router.post('/', (req, res) => {
  try {
    const { name, domain, interval_ms = 30000, services } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: true, message: 'App name is required', code: 'VALIDATION_ERROR' });
    }

    try {
      new URL(domain);
    } catch {
      return res.status(400).json({ error: true, message: 'Domain must be a valid URL', code: 'VALIDATION_ERROR' });
    }

    if (!services || !Array.isArray(services) || services.length === 0) {
      return res.status(400).json({ error: true, message: 'At least one service is required', code: 'VALIDATION_ERROR' });
    }

    const db = getDb();

    const insertApp = db.prepare('INSERT INTO apps (name, domain, interval_ms) VALUES (?, ?, ?)');
    const insertService = db.prepare(
      'INSERT INTO services (app_id, service_name, endpoint, depends_on) VALUES (?, ?, ?, ?)'
    );

    let appId;
    const insertAll = db.transaction(() => {
      const result = insertApp.run(name.trim(), domain.trim(), interval_ms);
      appId = result.lastInsertRowid;
      for (const svc of services) {
        insertService.run(
          appId,
          svc.service_name,
          svc.endpoint,
          svc.depends_on || null
        );
      }
    });
    insertAll();

    const app = db.prepare('SELECT * FROM apps WHERE id = ?').get(appId);
    const createdServices = db.prepare('SELECT * FROM services WHERE app_id = ?').all(appId);

    startMonitor(app);

    res.status(201).json({ ...app, services: createdServices });
  } catch (err) {
    res.status(500).json({ error: true, message: err.message, code: 'INTERNAL_ERROR' });
  }
});

// DELETE /api/apps/:id
router.delete('/:id', (req, res) => {
  try {
    const db = getDb();
    const id = parseInt(req.params.id);
    const app = db.prepare('SELECT * FROM apps WHERE id = ?').get(id);
    if (!app) {
      return res.status(404).json({ error: true, message: 'App not found', code: 'NOT_FOUND' });
    }

    stopMonitor(id);
    db.prepare('DELETE FROM apps WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: true, message: err.message, code: 'INTERNAL_ERROR' });
  }
});

module.exports = router;
