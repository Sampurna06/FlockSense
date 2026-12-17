import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Lightweight data-fetching hook managing loading, error, and refetch states,
 * guarded by a monotonic request ID so overlapping/stale responses never
 * overwrite newer state or update unmounted components.
 */
export function useApiQuery(queryFn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const requestIdRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const execute = useCallback(async () => {
    const currentRequestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const response = await queryFn();
      if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
        return;
      }
      setData(response?.data ?? response);
    } catch (err) {
      if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
        return;
      }
      setError(err);
    } finally {
      if (isMountedRef.current && currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    execute();
  }, [execute]);

  return { data, loading, error, refetch: execute, setData };
}
