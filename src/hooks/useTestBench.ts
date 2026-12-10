import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { benchFree, subscribeBench, testHour } from '../services/testBench';

export function useBenchFree(): boolean {
  const { user } = useAuth();
  const [on, setOn] = useState(() => benchFree(user?.email));
  useEffect(() => {
    const sync = () => setOn(benchFree(user?.email));
    sync();
    return subscribeBench(sync);
  }, [user?.email]);
  return on;
}

export function useTestHour(): number | null {
  const [hour, setHour] = useState<number | null>(() => testHour());
  useEffect(() => {
    const sync = () => setHour(testHour());
    window.addEventListener('clock-override', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('clock-override', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);
  return hour;
}
