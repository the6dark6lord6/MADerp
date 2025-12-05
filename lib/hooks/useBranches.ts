'use client';

import { useCallback, useEffect, useState } from 'react';

export interface BranchSummary {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  territory?: string | null;
}

export function useBranches() {
  const [branches, setBranches] = useState<BranchSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBranches = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/branches', {
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!response.ok) {
        throw new Error('Impossible de charger les succursales');
      }
      const data = await response.json();
      setBranches(data.branches || []);
    } catch (err: any) {
      setError(err.message ?? 'Erreur chargement succursales');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  return { branches, loading, error, refresh: fetchBranches };
}
