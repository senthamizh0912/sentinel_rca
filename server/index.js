require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');

const { getDb } = require('./db/db');
const { seed } = require('./db/seed');
const emitter = require('./socket/emitter');
const { startAllMonitors, runManualProbe } = require('./services/monitor');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

emitter.init(io);

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/apps', require('./routes/apps'));
app.use('/api', require('./routes/monitoring'));
app.use('/api/rca', require('./routes/rca'));
app.use('/api/alerts', require('./routes/alerts'));

// Manual analyze — fixed route (was conflicting before)
app.post('/api/analyze', async (req, res) => {
  try {
    const { app_id } = req.body;
    if (!app_id) {
      return res.status(400).json({ error: true, message: 'app_id is required', code: 'VALIDATION_ERROR' });
    }
    const result = await runManualProbe(parseInt(app_id));
    res.json(result || { success: true });
  } catch (err) {
    res.status(500).json({ error: true, message: err.message, code: 'INTERNAL_ERROR' });
  }
});

// Serve built frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('disconnect', () => console.log('Client disconnected:', socket.id));
});

// Initialize
getDb();
seed();
startAllMonitors();

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`SentinelRCA server running on port ${PORT}`);
});
