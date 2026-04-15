import React, { useEffect, useState } from 'react';
import { useWebSocketContext } from '../../context/WebSocketContext';
import { getUnreadCount } from '../../api/notifications';
import { IconBell } from '../Icons';

export default function Navbar({ title }) {
  const { isConnected } = useWebSocketContext();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    getUnreadCount().then(res => setUnreadCount(res.data.count)).catch(() => {});
    const interval = setInterval(() => {
      getUnreadCount().then(res => setUnreadCount(res.data.count)).catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-10">
      <h2 className="text-base font-semibold text-slate-800 tracking-tight">{title}</h2>
      <div className="flex items-center gap-3">
        {unreadCount > 0 && (
          <div className="flex items-center gap-1.5 bg-red-50 text-red-700 px-3 py-1.5 rounded-full text-xs font-medium border border-red-100">
            <IconBell className="w-3.5 h-3.5" />
            <span>{unreadCount} new</span>
          </div>
        )}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${
          isConnected
            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
            : 'bg-red-50 text-red-700 border-red-100'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
          {isConnected ? 'Live' : 'Offline'}
        </div>
      </div>
    </header>
  );
}
