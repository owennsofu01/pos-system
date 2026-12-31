import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "../utils/errorText";

// Loads on mount and whenever deps change. Old data stays visible during a
// reload, and a slow earlier response never overwrites a newer one.
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => {
    const call = ++latest.current;
    setLoading(true);
    try {
      const result = await load();
      if (call !== latest.current) return;
      setData(result);
      setError("");
    } catch (err) {
      if (call === latest.current) setError(errorText(err));
    } finally {
      if (call === latest.current) setLoading(false);
    }
  }, deps);

  useEffect(() => { void reload(); }, [reload]);

  return { data, setData, error, loading, reload };
}
