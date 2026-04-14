import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { getReports, generateReport, downloadReport } from '../api/reports';
import toast from 'react-hot-toast';

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [form, setForm] = useState({ title: '', format: 'pdf', date_from: '', date_to: '', ppe_type: '', zone: '' });

  useEffect(() => {
    getReports().then(res => { setReports(res.data.results || res.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!form.title || !form.date_from || !form.date_to) { toast.error('Please fill required fields'); return; }
    setGenerating(true);
    try {
      const res = await generateReport(form);
      setReports(prev => [res.data, ...prev]);
      toast.success('Report generated successfully!');
      setForm({ title: '', format: 'pdf', date_from: '', date_to: '', ppe_type: '', zone: '' });
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to generate report');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (report) => {
    try {
      const res = await downloadReport(report.id);
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${report.title}.${report.format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Download failed');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Navbar title="Reports" />
        <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Generate Form */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-semibold text-slate-800 mb-4">Generate Report</h3>
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="form-label">Title *</label>
                <input required className="form-input" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Monthly Safety Report" />
              </div>
              <div>
                <label className="form-label">Format</label>
                <select className="form-input" value={form.format} onChange={e => setForm({...form, format: e.target.value})}>
                  <option value="pdf">PDF</option>
                  <option value="csv">CSV</option>
                </select>
              </div>
              <div>
                <label className="form-label">Date From *</label>
                <input required type="date" className="form-input" value={form.date_from} onChange={e => setForm({...form, date_from: e.target.value})} />
              </div>
              <div>
                <label className="form-label">Date To *</label>
                <input required type="date" className="form-input" value={form.date_to} onChange={e => setForm({...form, date_to: e.target.value})} />
              </div>
              <div>
                <label className="form-label">PPE Type (optional)</label>
                <select className="form-input" value={form.ppe_type} onChange={e => setForm({...form, ppe_type: e.target.value})}>
                  <option value="">All Types</option>
                  {['helmet','vest','goggles','gloves','boots','mask','no-helmet','no-vest'].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Zone (optional)</label>
                <input className="form-input" value={form.zone} onChange={e => setForm({...form, zone: e.target.value})} placeholder="Filter by zone" />
              </div>
              <button type="submit" disabled={generating} className="w-full btn-primary py-3 disabled:opacity-50">
                {generating ? '⏳ Generating...' : '📊 Generate Report'}
              </button>
            </form>
          </div>

          {/* Reports History */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm">
            <div className="p-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">Report History</h3>
            </div>
            {loading ? <LoadingSpinner /> : reports.length === 0 ? (
              <EmptyState message="No reports generated yet" icon="📋" />
            ) : (
              <div className="divide-y divide-slate-100">
                {reports.map(report => (
                  <div key={report.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${report.format === 'pdf' ? 'bg-red-100' : 'bg-green-100'}`}>
                        {report.format === 'pdf' ? '📄' : '📊'}
                      </div>
                      <div>
                        <p className="font-medium text-slate-800 text-sm">{report.title}</p>
                        <p className="text-xs text-slate-500">{report.date_from} → {report.date_to} • {report.format.toUpperCase()}</p>
                        <p className="text-xs text-slate-400">{new Date(report.generated_at).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`badge-${report.status === 'completed' ? 'green' : report.status === 'failed' ? 'red' : 'yellow'}`}>
                        {report.status}
                      </span>
                      {report.status === 'completed' && (
                        <button onClick={() => handleDownload(report)} className="btn-secondary text-xs">📥 Download</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
