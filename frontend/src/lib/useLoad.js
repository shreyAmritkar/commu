import { useEffect, useState } from 'react';

// Runs an async loader, ignores results after unmount, and offers a reload().
export function useLoad(loader, deps) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, data: null, error: null });
    loader().then(
      (data) => { if (!cancelled) setState({ loading: false, data, error: null }); },
      (error) => { if (!cancelled) setState({ loading: false, data: null, error }); },
    );
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);
  return { ...state, reload: () => setAttempt((n) => n + 1) };
}
