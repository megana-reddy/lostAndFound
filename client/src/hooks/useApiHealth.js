import { useEffect, useState } from 'react';
import { fetchHealthStatus } from '../services/apiClient';

/**
 * Fetches live backend API and integration configuration readiness from /api/v1/health.
 */
export function useApiHealth() {
  const [state, setState] = useState({
    loading: true,
    data: null,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    async function checkHealth() {
      try {
        const result = await fetchHealthStatus();
        if (isMounted) {
          setState({ loading: false, data: result, error: null });
        }
      } catch (err) {
        if (isMounted) {
          setState({ loading: false, data: null, error: err.message });
        }
      }
    }

    checkHealth();

    return () => {
      isMounted = false;
    };
  }, []);

  return state;
}
