import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import {
  IconDashboard, IconLiveMonitor, IconViolations, IconAnalytics,
  IconReports, IconCamera, IconUsers, IconSettings, IconLogout, IconShield,
} from '../Icons';

const navItems = [
  { to: '/dashboard', Icon: IconDashboard, label: 'Dashboard' },
  { to: '/live', Icon: IconLiveMonitor, label: 'Live Monitor' },
  { to: '/violations', Icon: IconViolations, label: 'Violations' },
  { to: '/analytics', Icon: IconAnalytics, label: 'Analytics' },
  { to: '/reports', Icon: IconReports, label: 'Reports' },
];

const adminItems = [
  { to: '/cameras', Icon: IconCamera, label: 'Cameras' },
  { to: '/users', Icon: IconUsers, label: 'Users' },
  { to: '/settings', Icon: IconSettings, label: 'Settings' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
      isActive
        ? 'bg-blue-600 text-white'
        : 'text-slate-400 hover:bg-slate-700/60 hover:text-slate-100'
    }`;

  return (
    <aside className="w-64 bg-slate-900 min-h-screen flex flex-col flex-shrink-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-slate-700/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center">
            <IconShield className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm leading-tight">PPE Safety</p>
            <p className="text-slate-500 text-xs">Monitor System</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        <p className="text-slate-600 text-xs font-semibold uppercase tracking-widest mb-2 px-2">Main</p>
        {navItems.map(({ to, Icon, label }) => (
          <NavLink key={to} to={to} className={linkClass}>
            <Icon className="w-4.5 h-4.5 flex-shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}

        {user?.role === 'admin' && (
          <>
            <p className="text-slate-600 text-xs font-semibold uppercase tracking-widest mt-5 mb-2 px-2">Admin</p>
            {adminItems.map(({ to, Icon, label }) => (
              <NavLink key={to} to={to} className={linkClass}>
                <Icon className="w-4.5 h-4.5 flex-shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* User footer */}
      <div className="px-3 py-4 border-t border-slate-700/60">
        <div className="flex items-center gap-3 px-2 mb-3">
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {user?.username?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-slate-200 text-sm font-medium truncate">{user?.username}</p>
            <p className="text-slate-500 text-xs capitalize">{user?.role?.replace('_', ' ')}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-700/60 hover:text-slate-100 transition-all text-sm font-medium"
        >
          <IconLogout className="w-4 h-4 flex-shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
