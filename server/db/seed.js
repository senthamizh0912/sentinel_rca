const { getDb } = require('./db');

function seed() {
  const db = getDb();

  const count = db.prepare('SELECT COUNT(*) as c FROM apps').get();
  if (count.c > 0) return;

  const insertApp = db.prepare(
    'INSERT INTO apps (name, domain, interval_ms) VALUES (?, ?, ?)'
  );
  const insertService = db.prepare(
    'INSERT INTO services (app_id, service_name, endpoint, depends_on) VALUES (?, ?, ?, ?)'
  );

  const seedData = [
    {
      name: 'GitHub API Monitor',
      domain: 'https://api.github.com',
      interval_ms: 60000,
      services: [
        { service_name: 'users', endpoint: '/users', depends_on: null },
        { service_name: 'repos', endpoint: '/repos', depends_on: null },
        { service_name: 'events', endpoint: '/events', depends_on: 'users' },
        { service_name: 'rate_limit', endpoint: '/rate_limit', depends_on: null },
      ],
    },
    {
      name: 'JSONPlaceholder Monitor',
      domain: 'https://jsonplaceholder.typicode.com',
      interval_ms: 30000,
      services: [
        { service_name: 'posts', endpoint: '/posts', depends_on: null },
        { service_name: 'comments', endpoint: '/comments', depends_on: 'posts' },
        { service_name: 'users', endpoint: '/users', depends_on: null },
        { service_name: 'todos', endpoint: '/todos', depends_on: 'users' },
      ],
    },
  ];

  const insertAll = db.transaction(() => {
    for (const app of seedData) {
      const result = insertApp.run(app.name, app.domain, app.interval_ms);
      for (const svc of app.services) {
        insertService.run(result.lastInsertRowid, svc.service_name, svc.endpoint, svc.depends_on);
      }
    }
  });

  insertAll();
  console.log(`Seeded ${seedData.length} apps`);
  return seedData.length;
}

module.exports = { seed };
