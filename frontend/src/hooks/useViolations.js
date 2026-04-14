import { useState, useEffect } from 'react';
import { getViolations, getViolationStats } from '../api/violations';

export function useViolations(filters = {}) {
  const [violations, setViolations] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [vRes, sRes] = await Promise.all([
          getViolations(filters),
          getViolationStats(filters),
        ]);
        setViolations(vRes.data.results || vRes.data);
        setStats(sRes.data);
        setError(null);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [JSON.stringify(filters)]);

  return { violations, stats, loading, error };
}
