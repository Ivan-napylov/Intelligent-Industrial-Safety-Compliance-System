import React, { useEffect, useState } from 'react';
import { useWebSocketContext } from '../../context/WebSocketContext';
import { getUnreadCount } from '../../api/notifications';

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
    <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
      <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
      <div className="flex items-center gap-4">
        {unreadCount > 0 && (
          <div className="flex items-center gap-2 bg-red-50 text-red-700 px-3 py-1.5 rounded-full text-sm">
            🔔 <span>{unreadCount} new</span>
          </div>
        )}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm ${
          isConnected ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        }`}>
          <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
          {isConnected ? 'Live' : 'Offline'}
        </div>
      </div>
    </header>
  );
}
