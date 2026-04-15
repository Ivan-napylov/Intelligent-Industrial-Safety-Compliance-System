import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { getCameras, createCamera, updateCamera, deleteCamera, startDetection, stopDetection } from '../api/cameras';
import toast from 'react-hot-toast';
import { IconStop, IconPlay } from '../components/Icons';

const defaultForm = { name: '', rtsp_url: '', stream_url: '', zone: '', location: '', is_active: true };

export default function Cameras() {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchCameras = () => {
    getCameras().then(res => { setCameras(res.data.results || res.data); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(fetchCameras, []);

  const openAdd = () => { setForm(defaultForm); setEditId(null); setShowModal(true); };
  const openEdit = (cam) => {
    setForm({ name: cam.name, rtsp_url: cam.rtsp_url, stream_url: cam.stream_url || '', zone: cam.zone, location: cam.location, is_active: cam.is_active });
    setEditId(cam.id);
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editId) { await updateCamera(editId, form); toast.success('Camera updated'); }
      else { await createCamera(form); toast.success('Camera added'); }
      setShowModal(false);
      fetchCameras();
    } catch (e) {
      const errors = e.response?.data;
      if (errors) Object.values(errors).flat().forEach(m => toast.error(m));
      else toast.error('Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this camera?')) return;
    try { await deleteCamera(id); fetchCameras(); toast.success('Camera deleted'); }
    catch { toast.error('Delete failed'); }
  };

  const handleToggle = async (cam) => {
    try {
      if (cam.is_detecting) { await stopDetection(cam.id); toast.success('Detection stopped'); }
      else { await startDetection(cam.id); toast.success('Detection started'); }
      fetchCameras();
    } catch (e) { toast.error(e.response?.data?.error || 'Action failed'); }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Navbar title="Camera Management" />
        <div className="p-6 space-y-4">
          <div className="flex justify-end">
            <button onClick={openAdd} className="btn-primary">+ Add Camera</button>
          </div>
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
            {loading ? <LoadingSpinner /> : cameras.length === 0 ? (
              <EmptyState message="No cameras added yet" action={openAdd} actionLabel="Add Camera" />
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>{['Name', 'Zone', 'Location', 'RTSP URL', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cameras.map(cam => (
                    <tr key={cam.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-800">{cam.name}</td>
                      <td className="px-4 py-3 text-slate-600">{cam.zone}</td>
                      <td className="px-4 py-3 text-slate-600">{cam.location}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs font-mono max-w-xs truncate">{cam.rtsp_url}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <span className={cam.is_active ? 'badge-green' : 'badge-red'}>{cam.is_active ? 'Active' : 'Inactive'}</span>
                          {cam.is_detecting && <span className="badge-red">Detecting</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {cam.is_active && (
                            <button onClick={() => handleToggle(cam)} className={`flex items-center gap-1 text-xs px-2 py-1 rounded font-medium ${cam.is_detecting ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                              {cam.is_detecting ? <IconStop className="w-3 h-3" /> : <IconPlay className="w-3 h-3" />}
                            </button>
                          )}
                          <button onClick={() => openEdit(cam)} className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded font-medium">Edit</button>
                          <button onClick={() => handleDelete(cam.id)} className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded font-medium">Del</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-slate-900 text-lg">{editId ? 'Edit Camera' : 'Add Camera'}</h3>
                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 text-lg leading-none">&times;</button>
              </div>
              <form onSubmit={handleSave} className="space-y-4">
                {[
                  { label: 'Name *', key: 'name', placeholder: 'Main Entrance Camera' },
                  { label: 'RTSP URL *', key: 'rtsp_url', placeholder: 'rtsp://192.168.x.x:8080/h264_ulaw.sdp' },
                  { label: 'Stream URL (для просмотра)', key: 'stream_url', placeholder: 'http://192.168.x.x:8080/video' },
                  { label: 'Zone *', key: 'zone', placeholder: 'Zone A' },
                  { label: 'Location', key: 'location', placeholder: 'Building 1, Floor 2' },
                ].map(field => (
                  <div key={field.key}>
                    <label className="form-label">{field.label}</label>
                    <input
                      required={field.label.includes('*')}
                      className="form-input"
                      placeholder={field.placeholder}
                      value={form[field.key]}
                      onChange={e => setForm({...form, [field.key]: e.target.value})}
                    />
                  </div>
                ))}
                <div className="flex items-center gap-3">
                  <input type="checkbox" id="is_active" checked={form.is_active} onChange={e => setForm({...form, is_active: e.target.checked})} className="w-4 h-4" />
                  <label htmlFor="is_active" className="text-sm text-slate-700">Active</label>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="flex-1 btn-secondary">Cancel</button>
                  <button type="submit" disabled={saving} className="flex-1 btn-primary disabled:opacity-50">{saving ? 'Saving...' : 'Save'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
