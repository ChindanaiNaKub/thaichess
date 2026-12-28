import { useEffect, useState } from 'react';
import type { AwardProgress, AwardStats } from '@shared/awards';
import { useAuth } from './auth';

export interface AwardsResponse {
  stats: AwardStats;
  awards: AwardProgress[];
}

export function useAwards(): { data: AwardsResponse | null; isLoading: boolean } {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [data, setData] = useState<AwardsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!userId) {
      setData(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    fetch('/api/awards')
      .then(async (response) => (response.ok ? await response.json() as AwardsResponse : null))
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setIsLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { data, isLoading };
}
