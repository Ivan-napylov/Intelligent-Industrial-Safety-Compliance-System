import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';
import { getSettings, updateSettings } from '../api/settings';
import toast from 'react-hot-toast';

export default function Settings() {
  const [confidence, setConfidence] = useState(0.5);
  const [modelVersion, setModelVersion] = useState('yolov8');
  const [zones, setZones] = useState([]);
  const [newZone, setNewZone] = useState('');
  const [emailNotif, setEmailNotif] = useState(true);
  const [wsNotif, setWsNotif] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await getSettings();
      const s = res.data;
      setModelVersion(s.model_version);
      setConfidence(s.confidence_threshold);
      setZones(s.active_zones || []);
      setEmailNotif(s.email_notifications);
      setWsNotif(s.ws_notifications);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSettings(); }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSettings({
        model_version: modelVersion,
        confidence_threshold: confidence,
        active_zones: zones,
        email_notifications: emailNotif,
        ws_notifications: wsNotif,
      });
      toast.success('Settings saved successfully');
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 flex items-center justify-center"><LoadingSpinner size="lg" /></main>
    </div>
  );

  if (error) return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 flex items-center justify-center"><ErrorState message={error} onRetry={fetchSettings} /></main>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Navbar title="Settings" />
        <div className="p-6 max-w-2xl space-y-6">
          {/* AI Settings */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-semibold text-slate-800 mb-4">AI Detection Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="form-label">Model Version</label>
                <select className="form-input" value={modelVersion} onChange={e => setModelVersion(e.target.value)}>
                  <option value="yolov8">YOLOv8 (Default)</option>
                  <option value="yolov8s">YOLOv8s (Small)</option>
                  <option value="yolov8m">YOLOv8m (Medium)</option>
                </select>
              </div>
              <div>
                <label className="form-label">Confidence Threshold: {(confidence * 100).toFixed(0)}%</label>
                <input
                  type="range" min="0.1" max="1" step="0.05" value={confidence}
                  onChange={e => setConfidence(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1"><span>10%</span><span>100%</span></div>
              </div>
            </div>
          </div>

          {/* Zone Management */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-semibold text-slate-800 mb-4">Zone Management</h3>
            <div className="space-y-2 mb-4">
              {zones.map((zone, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <span className="text-sm text-slate-700">{zone}</span>
                  <button onClick={() => setZones(zones.filter((_, idx) => idx !== i))} className="text-red-500 hover:text-red-700 text-sm">&#x2715;</button>
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <input
                className="form-input flex-1"
                placeholder="New zone name"
                value={newZone}
                onChange={e => setNewZone(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (newZone.trim()) { setZones([...zones, newZone.trim()]); setNewZone(''); } } }}
              />
              <button
                onClick={() => { if (newZone.trim()) { setZones([...zones, newZone.trim()]); setNewZone(''); } }}
                className="btn-primary"
              >
                Add
              </button>
            </div>
          </div>

          {/* Notifications */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-semibold text-slate-800 mb-4">Notification Settings</h3>
            <div className="space-y-3">
              {[
                { label: 'WebSocket Notifications', desc: 'Real-time browser notifications', value: wsNotif, setter: setWsNotif },
                { label: 'Email Notifications', desc: 'Email alerts for new violations', value: emailNotif, setter: setEmailNotif },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between p-3 border border-slate-100 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-slate-700">{item.label}</p>
                    <p className="text-xs text-slate-400">{item.desc}</p>
                  </div>
                  <button
                    onClick={() => item.setter(!item.value)}
                    className={`w-12 h-6 rounded-full transition-colors ${item.value ? 'bg-blue-600' : 'bg-slate-300'} relative`}
                  >
                    <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${item.value ? 'translate-x-7' : 'translate-x-1'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button onClick={handleSave} disabled={saving} className="btn-primary px-8 py-3 disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </main>
    </div>
  );
}
