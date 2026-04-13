import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';

const links = [
  { to: '/', label: 'Dashboard', icon: '◈' },
  { to: '/apps', label: 'Apps', icon: '⊞' },
  { to: '/logs', label: 'Logs', icon: '≡' },
  { to: '/rca', label: 'RCA History', icon: '⊛' },
];

export default function Navbar() {
  const { connected } = useSocket();
  const [open, setOpen] = useState(false);

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 h-14"
      style={{ background: '#0f1117', borderBottom: '1px solid #2a3045' }}
    >
      <div className="flex items-center gap-2">
        <button className="md:hidden text-slate-400 hover:text-white mr-2" onClick={() => setOpen(!open)}>
          ☰
        </button>
        <span className="text-accent font-bold text-lg tracking-tight">⬡ SentinelRCA</span>
      </div>

      <div className="hidden md:flex items-center gap-1">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1.5 rounded text-sm transition-colors ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`
            }
          >
            <span>{l.icon}</span>
            {l.label}
          </NavLink>
        ))}
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'}`} />
        <span className="text-slate-500 hidden sm:block">{connected ? 'Live' : 'Reconnecting...'}</span>
      </div>

      {open && (
        <div
          className="absolute top-14 left-0 right-0 flex flex-col gap-1 p-2 md:hidden"
          style={{ background: '#0f1117', borderBottom: '1px solid #2a3045' }}
        >
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded text-sm ${
                  isActive ? 'bg-blue-600/20 text-blue-400' : 'text-slate-400'
                }`
              }
            >
              {l.icon} {l.label}
            </NavLink>
          ))}
        </div>
      )}
    </nav>
  );
}
