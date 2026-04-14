import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useWebSocketContext } from '../context/WebSocketContext';
import { getCameras, startDetection, stopDetection } from '../api/cameras';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LiveMonitor() {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const { isConnected, lastViolation } = useWebSocketContext();
  const { user } = useAuth();

  useEffect(() => {
    getCameras().then(res => {
      setCameras(res.data.results || res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (lastViolation) {
      setRecentAlerts(prev => [{ ...lastViolation, id: Date.now() }, ...prev.slice(0, 9)]);
      toast.custom(() => (
        <div className="bg-red-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 max-w-sm">
          <span className="text-2xl">🚨</span>
          <div>
            <p className="font-bold text-sm">Violation: {lastViolation.ppe_type}</p>
            <p className="text-xs opacity-90">Zone: {lastViolation.zone} | Camera: {lastViolation.camera_name}</p>
          </div>
        </div>
      ), { duration: 8000 });
    }
  }, [lastViolation]);

  const handleToggleDetection = async (camera) => {
    if (!user || user.role !== 'admin') { toast.error('Admin access required'); return; }
    try {
      if (camera.is_detecting) {
        await stopDetection(camera.id);
        toast.success(`Detection stopped for ${camera.name}`);
      } else {
        await startDetection(camera.id);
        toast.success(`Detection started for ${camera.name}`);
      }
      const res = await getCameras();
      setCameras(res.data.results || res.data);
    } catch (e) {
      toast.error(e.response?.data?.error || 'Action failed');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Navbar title="Live Monitor" />
        <div className="p-6 space-y-6">
          {/* Status Bar */}
          <div className={`rounded-xl p-4 flex items-center gap-3 ${isConnected ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className={`font-medium ${isConnected ? 'text-green-800' : 'text-red-800'}`}>
              {isConnected ? '🟢 Connected — Receiving live violation alerts' : '🔴 Disconnected — Attempting to reconnect...'}
            </span>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Camera Grid */}
            <div className="xl:col-span-2">
              <h3 className="font-semibold text-slate-800 mb-4">Camera Feeds ({cameras.length})</h3>
              {loading ? <LoadingSpinner /> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {cameras.map(camera => (
                    <div key={camera.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                      {/* Camera Preview */}
                      <div className="bg-slate-900 h-40 flex items-center justify-center relative">
                        <div className="text-center text-slate-400">
                          <div className="text-4xl mb-2">📹</div>
                          <p className="text-xs">{camera.rtsp_url.substring(0, 30)}...</p>
                        </div>
                        <div className={`absolute top-2 right-2 flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${
                          camera.is_detecting ? 'bg-red-500 text-white' : camera.is_active ? 'bg-green-500 text-white' : 'bg-slate-600 text-white'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full bg-white ${camera.is_detecting ? 'animate-pulse' : ''}`} />
                          {camera.is_detecting ? 'RECORDING' : camera.is_active ? 'ACTIVE' : 'OFFLINE'}
                        </div>
                      </div>
                      {/* Camera Info */}
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-semibold text-slate-800 text-sm">{camera.name}</h4>
                            <p className="text-xs text-slate-500 mt-0.5">📍 {camera.zone} — {camera.location}</p>
                          </div>
                          {user?.role === 'admin' && camera.is_active && (
                            <button
                              onClick={() => handleToggleDetection(camera)}
                              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                                camera.is_detecting ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-green-100 text-green-700 hover:bg-green-200'
                              }`}
                            >
                              {camera.is_detecting ? '⏹ Stop' : '▶ Start'}
                            </button>
                          )}
                        </div>
                        {camera.violations_count > 0 && (
                          <p className="text-xs text-red-600 mt-2">⚠️ {camera.violations_count} total violations</p>
                        )}
                      </div>
                    </div>
                  ))}
                  {cameras.length === 0 && (
                    <div className="col-span-2 text-center py-12 text-slate-400">
                      <div className="text-4xl mb-2">📹</div>
                      <p>No cameras configured</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Live Alerts */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="p-4 border-b border-slate-100">
                <h3 className="font-semibold text-slate-800">Live Alerts</h3>
                <p className="text-xs text-slate-500 mt-0.5">Real-time violation feed</p>
              </div>
              <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
                {recentAlerts.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-sm">
                    <div className="text-3xl mb-2">✅</div>
                    <p>No recent alerts</p>
                  </div>
                ) : recentAlerts.map(alert => (
                  <div key={alert.id} className="p-3 bg-red-50 border border-red-100 rounded-lg">
                    <div className="flex items-start gap-2">
                      <span className="text-red-500 text-lg">🚨</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-red-800">{alert.ppe_type}</p>
                        <p className="text-xs text-red-600">{alert.camera_name} • {alert.zone}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          {new Date(alert.receivedAt).toLocaleTimeString()}
                          {' '}• {(alert.confidence * 100).toFixed(0)}% confidence
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
