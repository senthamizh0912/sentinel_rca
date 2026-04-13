import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import { ToastProvider } from './components/Toast';
import Dashboard from './pages/Dashboard';
import Apps from './pages/Apps';
import Logs from './pages/Logs';
import RCAHistory from './pages/RCAHistory';

export default function App() {
  return (
    <ToastProvider>
      <div className="min-h-screen" style={{ background: '#0f1117' }}>
        <Navbar />
        <main className="pt-14">
          <div className="max-w-7xl mx-auto px-4 py-6">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/apps" element={<Apps />} />
              <Route path="/logs" element={<Logs />} />
              <Route path="/rca" element={<RCAHistory />} />
            </Routes>
          </div>
        </main>
      </div>
    </ToastProvider>
  );
}
