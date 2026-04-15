import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';
import EmptyState from '../components/common/EmptyState';
import { getViolations } from '../api/violations';
import { getCameras } from '../api/cameras';
import { IconDownload } from '../components/Icons';

const PPE_TYPES = ['helmet', 'vest', 'goggles', 'gloves', 'boots', 'mask', 'no-helmet', 'no-vest'];

export default function Violations() {
  const [violations, setViolations] = useState([]);
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ ppe_type: '', camera: '', zone: '', is_reviewed: '', date_from: '', date_to: '' });
  const [pagination, setPagination] = useState({ count: 0, next: null, previous: null, page: 1 });

  useEffect(() => {
    getCameras().then(res => setCameras(res.data.results || res.data)).catch(() => {});
  }, []);

  const fetchViolations = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')) };
      const res = await getViolations(params);
      const data = res.data;
      if (data.results !== undefined) {
        setViolations(data.results);
        setPagination({ count: data.count, next: data.next, previous: data.previous, page });
      } else {
        setViolations(data);
        setPagination({ count: data.length, next: null, previous: null, page: 1 });
      }
      setError(null);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { fetchViolations(1); }, [fetchViolations]);

  const exportCSV = async () => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
    const res = await getViolations({ ...params, page_size: 10000 });
    const data = res.data.results || res.data;
    const csv = ['ID,Camera,Zone,PPE Type,Confidence,Detected At,Reviewed',
      ...data.map(v => `${v.id},${v.camera_name},${v.zone},${v.ppe_type},${(v.confidence * 100).toFixed(1)}%,${v.detected_at},${v.is_reviewed}`)
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'violations.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Navbar title="Violations" />
        <div className="p-6 space-y-4">
          {/* Filters */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <select className="form-input" value={filters.ppe_type} onChange={e => setFilters({ ...filters, ppe_type: e.target.value })}>
                <option value="">All types</option>
                {PPE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <select className="form-input" value={filters.camera} onChange={e => setFilters({ ...filters, camera: e.target.value })}>
                <option value="">All cameras</option>
                {cameras.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input className="form-input" placeholder="Zone" value={filters.zone} onChange={e => setFilters({ ...filters, zone: e.target.value })} />
              <select className="form-input" value={filters.is_reviewed} onChange={e => setFilters({ ...filters, is_reviewed: e.target.value })}>
                <option value="">All statuses</option>
                <option value="false">New</option>
                <option value="true">Reviewed</option>
              </select>
              <input type="date" className="form-input" value={filters.date_from} onChange={e => setFilters({ ...filters, date_from: e.target.value })} />
              <input type="date" className="form-input" value={filters.date_to} onChange={e => setFilters({ ...filters, date_to: e.target.value })} />
            </div>
            <div className="flex justify-between mt-3">
              <button onClick={() => setFilters({ ppe_type: '', camera: '', zone: '', is_reviewed: '', date_from: '', date_to: '' })} className="btn-secondary text-xs">
                Clear filters
              </button>
              <button onClick={exportCSV} className="btn-secondary text-xs">
                <IconDownload className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-800 text-sm">
                Violations
                <span className="ml-2 text-slate-400 font-normal">({pagination.count})</span>
              </h3>
            </div>
            {loading ? <LoadingSpinner /> : error ? (
              <ErrorState message={error} onRetry={() => fetchViolations(pagination.page)} />
            ) : violations.length === 0 ? (
              <EmptyState message="No violations match the current filters" />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        {['#', 'Camera', 'Zone', 'PPE Type', 'Confidence', 'Detected', 'Status', ''].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {violations.map(v => (
                        <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 text-slate-400 text-xs">#{v.id}</td>
                          <td className="px-4 py-3 text-slate-800 font-medium">{v.camera_name}</td>
                          <td className="px-4 py-3 text-slate-600">{v.zone}</td>
                          <td className="px-4 py-3">
                            <span className={v.ppe_type.startsWith('no-') ? 'badge-red' : 'badge-blue'}>{v.ppe_type}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-600">{(v.confidence * 100).toFixed(1)}%</td>
                          <td className="px-4 py-3 text-slate-400 text-xs">{new Date(v.detected_at).toLocaleString()}</td>
                          <td className="px-4 py-3">
                            <span className={v.is_reviewed ? 'badge-green' : 'badge-red'}>{v.is_reviewed ? 'Reviewed' : 'New'}</span>
                          </td>
                          <td className="px-4 py-3">
                            <Link to={`/violations/${v.id}`} className="text-blue-600 hover:text-blue-700 text-xs font-medium">View</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Page {pagination.page}</span>
                  <div className="flex gap-2">
                    <button disabled={!pagination.previous} onClick={() => fetchViolations(pagination.page - 1)} className="btn-secondary text-xs disabled:opacity-40">Prev</button>
                    <button disabled={!pagination.next} onClick={() => fetchViolations(pagination.page + 1)} className="btn-secondary text-xs disabled:opacity-40">Next</button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
