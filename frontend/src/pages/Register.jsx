import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { IconShield } from '../components/Icons';

export default function Register() {
  const [form, setForm] = useState({ username: '', email: '', password: '', password2: '', first_name: '', last_name: '', department: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.password2) { toast.error('Passwords do not match'); return; }
    setLoading(true);
    try {
      await api.post('/auth/register/', form);
      toast.success('Account created. Please sign in.');
      navigate('/login');
    } catch (err) {
      const errors = err.response?.data;
      if (errors) {
        Object.values(errors).flat().forEach(msg => toast.error(msg));
      } else {
        toast.error('Registration failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const field = (key, label, opts = {}) => (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-1.5">{label}</label>
      <input
        {...opts}
        className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-colors"
        value={form[key]}
        onChange={e => setForm({ ...form, [key]: e.target.value })}
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center">
            <IconShield className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-semibold text-sm">PPE Safety Monitor</span>
        </div>

        <h1 className="text-white text-2xl font-bold mb-1">Create account</h1>
        <p className="text-slate-400 text-sm mb-8">Fill in the details below to get started</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {field('first_name', 'First name', { placeholder: 'First' })}
            {field('last_name', 'Last name', { placeholder: 'Last' })}
          </div>
          {field('username', 'Username *', { required: true, placeholder: 'Choose a username' })}
          {field('email', 'Email', { type: 'email', placeholder: 'you@example.com' })}
          {field('department', 'Department', { placeholder: 'e.g. Operations' })}
          {field('password', 'Password *', { required: true, type: 'password', placeholder: 'Min. 8 characters' })}
          {field('password2', 'Confirm password *', { required: true, type: 'password', placeholder: 'Repeat password' })}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-400 font-medium hover:text-blue-300">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
