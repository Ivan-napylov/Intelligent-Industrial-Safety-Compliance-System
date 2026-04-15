import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';
import { getViolation, reviewViolation } from '../api/violations';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { IconAlert, IconCamera, IconCheckCircle } from '../components/Icons';

export default function ViolationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [violation, setViolation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    getViolation(id).then(res => { setViolation(res.data); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [id]);

  const handleReview = async () => {
    setReviewing(true);
    try {
      const res = await reviewViolation(id);
      setViolation(res.data);
      toast.success('Violation marked as reviewed');
    } catch (e) {
      toast.error('Failed to mark as reviewed');
    } finally {
      setReviewing(false);
    }
  };

  const content = loading ? <LoadingSpinner size="lg" /> : error ? <ErrorState message={error} /> : (
    <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Snapshot */}
      <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">Violation Snapshot</h3>
        </div>
        <div className="bg-slate-900 min-h-64 flex items-center justify-center p-4">
          {violation.snapshot_url ? (
            <img src={violation.snapshot_url} alt="violation" className="max-w-full max-h-96 object-contain rounded-lg" />
          ) : (
            <div className="text-center text-slate-500">
              <IconCamera className="w-12 h-12 mx-auto mb-2 text-slate-600" />
              <p className="text-sm">No snapshot available</p>
            </div>
          )}
        </div>
        {/* Bounding Box Info */}
        {violation.bbox && Object.keys(violation.bbox).length > 0 && (
          <div className="p-4 border-t border-slate-100">
            <p className="text-xs text-slate-500 font-semibold uppercase mb-2">Bounding Box</p>
            <div className="flex gap-4 text-sm text-slate-600">
              {Object.entries(violation.bbox).map(([k, v]) => (
                <span key={k}><strong>{k}:</strong> {typeof v === 'number' ? v.toFixed(1) : v}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Details */}
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${violation.ppe_type.startsWith('no-') ? 'bg-red-100' : 'bg-blue-100'}`}>
              <IconAlert className={`w-6 h-6 ${violation.ppe_type.startsWith('no-') ? 'text-red-500' : 'text-blue-500'}`} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">{violation.ppe_type}</h2>
              <span className={violation.is_reviewed ? 'badge-green' : 'badge-red'}>
                {violation.is_reviewed ? 'Reviewed' : 'New'}
              </span>
            </div>
          </div>
          <div className="space-y-3 text-sm">
            {[
              { label: 'Camera', value: violation.camera_name },
              { label: 'Zone', value: violation.zone },
              { label: 'Confidence', value: `${(violation.confidence * 100).toFixed(2)}%` },
              { label: 'Detected', value: new Date(violation.detected_at).toLocaleString() },
              { label: 'Reviewed By', value: violation.reviewed_by_name || '—' },
              { label: 'Reviewed At', value: violation.reviewed_at ? new Date(violation.reviewed_at).toLocaleString() : '—' },
            ].map(item => (
              <div key={item.label} className="flex justify-between border-b border-slate-50 pb-2">
                <span className="text-slate-500">{item.label}</span>
                <span className="text-slate-800 font-medium">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 space-y-3">
          {!violation.is_reviewed && (user?.role === 'admin' || user?.role === 'safety_officer') && (
            <button onClick={handleReview} disabled={reviewing} className="w-full btn-primary py-2.5 disabled:opacity-50 flex items-center justify-center gap-2">
              <IconCheckCircle className="w-4 h-4" />
              {reviewing ? 'Marking...' : 'Mark as reviewed'}
            </button>
          )}
          <button onClick={() => navigate(-1)} className="w-full btn-secondary py-2.5">Back to violations</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Navbar title={`Violation #${id}`} />
        {content}
      </main>
    </div>
  );
}
