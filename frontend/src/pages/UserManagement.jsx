import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState({ username: '', email: '', password: '', password2: '', first_name: '', last_name: '', role: 'safety_officer', department: '' });
  const [saving, setSaving] = useState(false);

  const fetchUsers = () => {
    api.get('/users/').then(res => { setUsers(res.data.results || res.data); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(fetchUsers, []);

  const openAdd = () => {
    setForm({ username: '', email: '', password: '', password2: '', first_name: '', last_name: '', role: 'safety_officer', department: '' });
    setEditUser(null);
    setShowModal(true);
  };

  const openEdit = (u) => {
    setForm({ username: u.username, email: u.email || '', password: '', password2: '', first_name: u.first_name || '', last_name: u.last_name || '', role: u.role, department: u.department || '' });
    setEditUser(u);
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editUser && form.password !== form.password2) { toast.error('Passwords do not match'); return; }
    setSaving(true);
    try {
      if (editUser) {
        const { password, password2, ...data } = form;
        await api.patch(`/users/${editUser.id}/`, data);
        toast.success('User updated');
      } else {
        await api.post('/users/', form);
        toast.success('User created');
      }
      setShowModal(false);
      fetchUsers();
    } catch (e) {
      const errors = e.response?.data;
      if (errors) Object.values(errors).flat().forEach(m => toast.error(String(m)));
      else toast.error('Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this user?')) return;
    try { await api.delete(`/users/${id}/`); fetchUsers(); toast.success('User deleted'); }
    catch { toast.error('Delete failed'); }
  };

  const handleRoleChange = async (userId, newRole) => {
    try { await api.patch(`/users/${userId}/`, { role: newRole }); fetchUsers(); toast.success('Role updated'); }
    catch { toast.error('Failed to update role'); }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Navbar title="User Management" />
        <div className="p-6 space-y-4">
          <div className="flex justify-end">
            <button onClick={openAdd} className="btn-primary">+ Add User</button>
          </div>
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
            {loading ? <LoadingSpinner /> : users.length === 0 ? <EmptyState message="No users found" icon="👥" /> : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>{['User', 'Email', 'Department', 'Role', 'Status', 'Created', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold">{u.username[0].toUpperCase()}</div>
                          <span className="font-medium text-slate-800">{u.username}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{u.email || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{u.department || '—'}</td>
                      <td className="px-4 py-3">
                        <select value={u.role} onChange={e => handleRoleChange(u.id, e.target.value)} className="text-xs border border-slate-200 rounded px-2 py-1">
                          <option value="admin">Admin</option>
                          <option value="safety_officer">Safety Officer</option>
                        </select>
                      </td>
                      <td className="px-4 py-3"><span className={u.is_active ? 'badge-green' : 'badge-red'}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button onClick={() => openEdit(u)} className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded font-medium">Edit</button>
                          <button onClick={() => handleDelete(u.id)} className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded font-medium">Del</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 max-h-screen overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-slate-900 text-lg">{editUser ? 'Edit User' : 'Add User'}</h3>
                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
              </div>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="form-label">First Name</label><input className="form-input" value={form.first_name} onChange={e => setForm({...form, first_name: e.target.value})} /></div>
                  <div><label className="form-label">Last Name</label><input className="form-input" value={form.last_name} onChange={e => setForm({...form, last_name: e.target.value})} /></div>
                </div>
                <div>
                  <label className="form-label">Username *</label>
                  <input required className="form-input" value={form.username} onChange={e => setForm({...form, username: e.target.value})} readOnly={!!editUser} />
                </div>
                <div><label className="form-label">Email</label><input type="email" className="form-input" value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
                <div><label className="form-label">Department</label><input className="form-input" value={form.department} onChange={e => setForm({...form, department: e.target.value})} /></div>
                <div>
                  <label className="form-label">Role</label>
                  <select className="form-input" value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                    <option value="safety_officer">Safety Officer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                {!editUser && (
                  <>
                    <div><label className="form-label">Password *</label><input required type="password" className="form-input" value={form.password} onChange={e => setForm({...form, password: e.target.value})} /></div>
                    <div><label className="form-label">Confirm Password *</label><input required type="password" className="form-input" value={form.password2} onChange={e => setForm({...form, password2: e.target.value})} /></div>
                  </>
                )}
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
