import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';
import { Line, Doughnut } from 'react-chartjs-2';
import { useWebSocketContext } from '../context/WebSocketContext';
import toast from 'react-hot-toast';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Legend, ArcElement,
} from 'chart.js';
import api from '../api/axios';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

const PPE_COLORS = {
  'no-helmet': '#ef4444', 'no-vest': '#f97316', helmet: '#22c55e',
  vest: '#3b82f6', goggles: '#a855f7', gloves: '#eab308', boots: '#06b6d4', mask: '#14b8a6',
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recentViolations, setRecentViolations] = useState([]);
  const [activeCameras, setActiveCameras] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { isConnected, lastViolation } = useWebSocketContext();

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsRes, violationsRes, camerasRes, notifRes] = await Promise.all([
        api.get('/violations/stats/'),
        api.get('/violations/', { params: { page_size: 5 } }),
        api.get('/cameras/'),
        api.get('/notifications/unread_count/'),
      ]);
      setStats(statsRes.data);
      setRecentViolations(violationsRes.data.results || violationsRes.data);
      setActiveCameras((camerasRes.data.results || camerasRes.data).filter(c => c.is_active).length);
      setUnreadNotifications(notifRes.data.count);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    if (lastViolation) {
      toast.custom(() => (
        <div className="bg-red-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3">
          <span className="text-2xl">🚨</span>
          <div>
            <p className="font-bold">PPE Violation Detected!</p>
            <p className="text-sm opacity-90">{lastViolation.ppe_type} at {lastViolation.zone}</p>
          </div>
        </div>
      ), { duration: 6000 });
      fetchData();
    }
  }, [lastViolation]);

  if (loading) return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 flex items-center justify-center"><LoadingSpinner size="lg" /></main>
    </div>
  );
  if (error) return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 flex items-center justify-center"><ErrorState message={error} onRetry={fetchData} /></main>
    </div>
  );

  const lineData = {
    labels: (stats?.by_day || []).map(d => d.day),
    datasets: [{
      label: 'Violations',
      data: (stats?.by_day || []).map(d => d.count),
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59,130,246,0.1)',
      tension: 0.4,
      fill: true,
    }],
  };

  const doughnutData = {
    labels: Object.keys(stats?.by_type || {}),
    datasets: [{
      data: Object.values(stats?.by_type || {}),
      backgroundColor: Object.keys(stats?.by_type || {}).map(k => PPE_COLORS[k] || '#94a3b8'),
    }],
  };

  const statCards = [
    { label: 'Total Violations', value: stats?.total || 0, icon: '⚠️', color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Unreviewed', value: stats?.unreviewed || 0, icon: '🔍', color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { label: 'Active Cameras', value: activeCameras, icon: '📹', color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Notifications', value: unreadNotifications, icon: '🔔', color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Navbar title="Dashboard" />
        <div className="p-6 space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map(card => (
              <div key={card.label} className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{card.label}</p>
                    <p className={`text-3xl font-bold mt-1 ${card.color}`}>{card.value}</p>
                  </div>
                  <div className={`w-12 h-12 ${card.bg} rounded-xl flex items-center justify-center text-2xl`}>
                    {card.icon}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-semibold text-slate-800 mb-4">Violations Over Time</h3>
              {stats?.by_day?.length > 0 ? (
                <Line data={lineData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
              ) : (
                <div className="h-48 flex items-center justify-center text-slate-400">No data yet</div>
              )}
            </div>
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-semibold text-slate-800 mb-4">By PPE Type</h3>
              {Object.keys(stats?.by_type || {}).length > 0 ? (
                <Doughnut data={doughnutData} options={{ responsive: true }} />
              ) : (
                <div className="h-48 flex items-center justify-center text-slate-400">No data yet</div>
              )}
            </div>
          </div>

          {/* Recent Violations */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-800">Recent Violations</h3>
              <Link to="/violations" className="text-blue-600 text-sm hover:underline">View all →</Link>
            </div>
            {recentViolations.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      {['Camera', 'Zone', 'PPE Type', 'Confidence', 'Time', 'Status'].map(h => (
                        <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentViolations.map(v => (
                      <tr key={v.id} className="hover:bg-slate-50">
                        <td className="px-6 py-4 text-slate-800">{v.camera_name}</td>
                        <td className="px-6 py-4 text-slate-600">{v.zone}</td>
                        <td className="px-6 py-4">
                          <span className={`badge-${v.ppe_type.startsWith('no-') ? 'red' : 'blue'}`}>{v.ppe_type}</span>
                        </td>
                        <td className="px-6 py-4 text-slate-600">{(v.confidence * 100).toFixed(1)}%</td>
                        <td className="px-6 py-4 text-slate-500 text-xs">{new Date(v.detected_at).toLocaleString()}</td>
                        <td className="px-6 py-4">
                          <span className={v.is_reviewed ? 'badge-green' : 'badge-red'}>{v.is_reviewed ? 'Reviewed' : 'New'}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 text-center text-slate-400">No violations recorded yet</div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
