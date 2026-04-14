import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { Bar, Line, Pie } from 'react-chartjs-2';
import { getViolationStats } from '../api/violations';
import { getCameras } from '../api/cameras';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement,
  LineElement, Title, Tooltip, Legend, ArcElement,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

const COLORS = ['#ef4444','#f97316','#eab308','#22c55e','#3b82f6','#a855f7','#14b8a6','#f43f5e'];

export default function Analytics() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cameras, setCameras] = useState([]);
  const [filters, setFilters] = useState({ date_from: '', date_to: '', ppe_type: '', camera: '' });

  useEffect(() => {
    getCameras().then(res => setCameras(res.data.results || res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    getViolationStats(params).then(res => { setStats(res.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [JSON.stringify(filters)]);

  if (loading) return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 flex items-center justify-center"><LoadingSpinner size="lg" /></main>
    </div>
  );

  const typeLabels = Object.keys(stats?.by_type || {});
  const typeValues = Object.values(stats?.by_type || {});
  const zoneLabels = Object.keys(stats?.by_zone || {});
  const zoneValues = Object.values(stats?.by_zone || {});
  const dayLabels = (stats?.by_day || []).map(d => d.day);
  const dayValues = (stats?.by_day || []).map(d => d.count);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Navbar title="Analytics" />
        <div className="p-6 space-y-6">
          {/* Filters */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <input type="date" className="form-input" value={filters.date_from} onChange={e => setFilters({...filters, date_from: e.target.value})} placeholder="From" />
              <input type="date" className="form-input" value={filters.date_to} onChange={e => setFilters({...filters, date_to: e.target.value})} placeholder="To" />
              <select className="form-input" value={filters.ppe_type} onChange={e => setFilters({...filters, ppe_type: e.target.value})}>
                <option value="">All PPE Types</option>
                {['helmet','vest','goggles','gloves','boots','mask','no-helmet','no-vest'].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <select className="form-input" value={filters.camera} onChange={e => setFilters({...filters, camera: e.target.value})}>
                <option value="">All Cameras</option>
                {cameras.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Total', value: stats?.total || 0, color: 'text-slate-800' },
              { label: 'Reviewed', value: stats?.reviewed || 0, color: 'text-green-600' },
              { label: 'Unreviewed', value: stats?.unreviewed || 0, color: 'text-red-600' },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 text-center">
                <p className="text-slate-500 text-sm">{s.label}</p>
                <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Charts row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-semibold text-slate-800 mb-4">Violations by Day</h3>
              {dayLabels.length > 0 ? (
                <Line data={{ labels: dayLabels, datasets: [{ label: 'Violations', data: dayValues, borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.1)', fill: true, tension: 0.4 }] }} options={{ responsive: true, plugins: { legend: { display: false } } }} />
              ) : <div className="h-48 flex items-center justify-center text-slate-400">No data</div>}
            </div>
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-semibold text-slate-800 mb-4">By PPE Type</h3>
              {typeLabels.length > 0 ? (
                <Bar data={{ labels: typeLabels, datasets: [{ data: typeValues, backgroundColor: COLORS }] }} options={{ responsive: true, plugins: { legend: { display: false } } }} />
              ) : <div className="h-48 flex items-center justify-center text-slate-400">No data</div>}
            </div>
          </div>

          {/* Charts row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-semibold text-slate-800 mb-4">By Zone</h3>
              {zoneLabels.length > 0 ? (
                <Bar data={{ labels: zoneLabels, datasets: [{ data: zoneValues, backgroundColor: '#a855f7' }] }} options={{ responsive: true, plugins: { legend: { display: false } }, indexAxis: 'y' }} />
              ) : <div className="h-48 flex items-center justify-center text-slate-400">No data</div>}
            </div>
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-semibold text-slate-800 mb-4">Distribution (Pie)</h3>
              {typeLabels.length > 0 ? (
                <Pie data={{ labels: typeLabels, datasets: [{ data: typeValues, backgroundColor: COLORS }] }} options={{ responsive: true }} />
              ) : <div className="h-48 flex items-center justify-center text-slate-400">No data</div>}
            </div>
          </div>

          {/* Zone heatmap table */}
          {zoneLabels.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100"><h3 className="font-semibold text-slate-800">Zone Heatmap</h3></div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50"><tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Zone</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Violations</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">% of Total</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Risk Level</th>
                  </tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {zoneLabels.map((zone, i) => {
                      const count = zoneValues[i];
                      const pct = stats?.total ? ((count / stats.total) * 100).toFixed(1) : 0;
                      const risk = count > 10 ? 'High' : count > 5 ? 'Medium' : 'Low';
                      return (
                        <tr key={zone} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-slate-800">{zone}</td>
                          <td className="px-4 py-3 text-slate-600">{count}</td>
                          <td className="px-4 py-3 text-slate-600">{pct}%</td>
                          <td className="px-4 py-3"><span className={`badge-${risk === 'High' ? 'red' : risk === 'Medium' ? 'yellow' : 'green'}`}>{risk}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
