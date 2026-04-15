import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useWebSocketContext } from '../context/WebSocketContext';
import { getCameras, startDetection, stopDetection } from '../api/cameras';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { IconCamera, IconAlert, IconCheckCircle, IconStop, IconPlay, IconMapPin } from '../components/Icons';

function CameraFeed({ camera }) {
  const [imgError, setImgError] = useState(false);
  const imgRef = useRef(null);

  // Force refresh MJPEG stream by appending timestamp
  useEffect(() => {
    setImgError(false);
  }, [camera.stream_url]);

  if (camera.stream_url && !imgError) {
    return (
      <img
        ref={imgRef}
        src={camera.stream_url}
        alt={camera.name}
        className="w-full h-full object-cover"
        onError={() => setImgError(true)}
        style={{ display: 'block' }}
      />
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center">
      <IconCamera className="w-10 h-10 text-slate-600 mb-1.5" />
      <p className="text-xs text-slate-500 px-4 text-center truncate w-full">
        {camera.stream_url ? 'Stream unavailable' : camera.rtsp_url}
      </p>
    </div>
  );
}

export default function LiveMonitor() {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [expandedCamera, setExpandedCamera] = useState(null);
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
      setRecentAlerts(prev => [{ ...lastViolation, receivedAt: new Date().toISOString() }, ...prev.slice(0, 9)]);
      toast.custom(() => (
        <div className="bg-red-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 max-w-sm">
          <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <IconAlert className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-semibold text-sm">Violation: {lastViolation.ppe_type}</p>
            <p className="text-xs opacity-80 mt-0.5">{lastViolation.zone} — {lastViolation.camera_name}</p>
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

  // Modal with expanded camera view
  if (expandedCamera) {
    const cam = cameras.find(c => c.id === expandedCamera);
    return (
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar />
        <main className="flex-1 overflow-auto">
          <Navbar title="Live Monitor" />
          <div className="p-6">
            <button onClick={() => setExpandedCamera(null)} className="btn-secondary mb-4">
              Back to all cameras
            </button>
            <div className="bg-slate-900 rounded-xl overflow-hidden" style={{ height: '70vh' }}>
              {cam && <CameraFeed camera={cam} />}
            </div>
            {cam && (
              <div className="mt-4 bg-white rounded-xl border border-slate-100 p-4 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-slate-800">{cam.name}</h3>
                  <p className="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
                    <IconMapPin className="w-3 h-3" />
                    {cam.zone} — {cam.location}
                  </p>
                </div>
                <div className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                  cam.is_detecting ? 'bg-red-100 text-red-700' : cam.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                }`}>
                  {cam.is_detecting ? 'Detecting' : cam.is_active ? 'Active' : 'Offline'}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Navbar title="Live Monitor" />
        <div className="p-6 space-y-5">
          {/* Connection status */}
          <div className={`rounded-xl px-4 py-3 flex items-center gap-3 border ${
            isConnected ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
          }`}>
            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
            <span className={`text-sm font-medium ${isConnected ? 'text-emerald-800' : 'text-red-800'}`}>
              {isConnected ? 'Connected — receiving live violation alerts' : 'Disconnected — attempting to reconnect...'}
            </span>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Camera Grid */}
            <div className="xl:col-span-2">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">Camera feeds ({cameras.length})</h3>
              {loading ? <LoadingSpinner /> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {cameras.map(camera => (
                    <div key={camera.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                      {/* Video feed */}
                      <div
                        className="bg-slate-900 h-48 relative overflow-hidden cursor-pointer group"
                        onClick={() => camera.stream_url && setExpandedCamera(camera.id)}
                        title={camera.stream_url ? 'Click to expand' : ''}
                      >
                        <CameraFeed camera={camera} />

                        {/* Expand hint */}
                        {camera.stream_url && (
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                            <span className="opacity-0 group-hover:opacity-100 text-white text-xs font-medium bg-black/50 px-3 py-1.5 rounded-full transition-opacity">
                              Click to expand
                            </span>
                          </div>
                        )}

                        {/* Status badge */}
                        <div className={`absolute top-2.5 right-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                          camera.is_detecting ? 'bg-red-500 text-white' : camera.is_active ? 'bg-emerald-500 text-white' : 'bg-slate-600 text-white'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full bg-white ${camera.is_detecting ? 'animate-pulse' : ''}`} />
                          {camera.is_detecting ? 'Detecting' : camera.is_active ? 'Active' : 'Offline'}
                        </div>
                      </div>

                      {/* Camera info */}
                      <div className="p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="font-semibold text-slate-800 text-sm truncate">{camera.name}</h4>
                            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                              <IconMapPin className="w-3 h-3 flex-shrink-0" />
                              {camera.zone} — {camera.location}
                            </p>
                          </div>
                          {user?.role === 'admin' && camera.is_active && (
                            <button
                              onClick={() => handleToggleDetection(camera)}
                              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors flex-shrink-0 ${
                                camera.is_detecting
                                  ? 'bg-red-50 text-red-700 hover:bg-red-100'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {camera.is_detecting
                                ? <><IconStop className="w-3 h-3" />Stop</>
                                : <><IconPlay className="w-3 h-3" />Start</>
                              }
                            </button>
                          )}
                        </div>
                        {camera.violations_count > 0 && (
                          <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
                            <IconAlert className="w-3 h-3" />
                            {camera.violations_count} total violations
                          </p>
                        )}
                      </div>
                    </div>
                  ))}

                  {cameras.length === 0 && (
                    <div className="col-span-2 text-center py-16 text-slate-400">
                      <IconCamera className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                      <p className="text-sm">No cameras configured</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Live Alerts */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col">
              <div className="px-4 py-4 border-b border-slate-100">
                <h3 className="font-semibold text-slate-800 text-sm">Live alerts</h3>
                <p className="text-xs text-slate-400 mt-0.5">Real-time violation feed</p>
              </div>
              <div className="p-3 space-y-2 overflow-y-auto flex-1 max-h-[28rem]">
                {recentAlerts.length === 0 ? (
                  <div className="text-center py-10 text-slate-400">
                    <IconCheckCircle className="w-8 h-8 mx-auto mb-2 text-emerald-300" />
                    <p className="text-sm">No recent alerts</p>
                  </div>
                ) : recentAlerts.map((alert, i) => (
                  <div key={i} className="p-3 bg-red-50 border border-red-100 rounded-lg">
                    <div className="flex items-start gap-2">
                      <div className="w-7 h-7 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                        <IconAlert className="w-3.5 h-3.5 text-red-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-red-800">{alert.ppe_type}</p>
                        <p className="text-xs text-red-600">{alert.camera_name} — {alert.zone}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {new Date(alert.receivedAt).toLocaleTimeString()}
                          {alert.confidence && ` · ${(alert.confidence * 100).toFixed(0)}% confidence`}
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
