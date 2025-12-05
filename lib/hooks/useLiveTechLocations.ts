import { useCallback, useEffect, useState } from 'react';

export interface LiveTechLocation {
  techId: string;
  name: string | null;
  role: 'tech' | 'dispatcher' | 'admin' | 'superadmin';
  branchId: string | null;
  branchName?: string | null;
  lat: number;
  lng: number;
  accuracyMeters?: number;
  lastUpdate: string;
  shiftStart?: string;
  shiftEnd?: string;
}

interface UseLiveTechLocationsOptions {
  branchId?: string | null;
  pollInterval?: number;
}

export function useLiveTechLocations({ branchId, pollInterval = 30000 }: UseLiveTechLocationsOptions) {
  const [locations, setLocations] = useState<LiveTechLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLocations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (branchId) params.set('branchId', branchId);

      const response = await fetch(`/api/map/live-techs?${params.toString()}`, {
        headers: { 'Cache-Control': 'no-cache' },
      });

      if (!response.ok) {
        throw new Error('Impossible de charger les positions des techniciens');
      }

      const data = await response.json();
      setLocations(data.techs || []);
    } catch (err: any) {
      setError(err.message ?? 'Erreur carte');
      setLocations([]);
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    fetchLocations();
    if (!pollInterval) return;
    const handle = setInterval(fetchLocations, pollInterval);
    return () => clearInterval(handle);
  }, [fetchLocations, pollInterval]);

  return { locations, loading, error, refresh: fetchLocations };
}
