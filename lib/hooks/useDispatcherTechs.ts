import { useCallback, useEffect, useState } from 'react';

export interface DispatcherTech {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  active: boolean | null;
  role: 'tech' | 'superadmin';
  branchId?: string | null;
}

export function useDispatcherTechs() {
  const [techs, setTechs] = useState<DispatcherTech[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTechs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/dispatcher/techs', {
        headers: {
          'Cache-Control': 'no-cache',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load techs (${response.status})`);
      }

      const data = await response.json();
      const normalized: DispatcherTech[] = (data.techs || []).map(
        (tech: Record<string, any>) => ({
          id: tech.id,
          name: tech.name ?? null,
          email: tech.email ?? null,
          phone: tech.phone ?? null,
          active: tech.active ?? null,
          role: tech.role === 'superadmin' ? 'superadmin' : 'tech',
          branchId: tech.branchId ?? null,
        }),
      );
      setTechs(normalized);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load techs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTechs();
  }, [fetchTechs]);

  return {
    techs,
    loading,
    error,
    refresh: fetchTechs,
  };
}
