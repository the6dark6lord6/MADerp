'use client';

import { useCallback, useEffect, useState } from 'react';

export interface StaffShiftItem {
  id: string;
  branchId: string | null;
  userId: string | null;
  role: string;
  shiftType: string | null;
  startTime: string;
  endTime: string;
  timezone: string;
  notes: string | null;
  userName?: string | null;
  userEmail?: string | null;
  branchName?: string | null;
}

interface UseStaffShiftsOptions {
  branchId?: string | null;
  from?: Date;
  to?: Date;
}

export function useStaffShifts({ branchId, from, to }: UseStaffShiftsOptions) {
  const [shifts, setShifts] = useState<StaffShiftItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchShifts = useCallback(async () => {
    if (!branchId) {
      setShifts([]);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      params.set('branchId', branchId);
      if (from) params.set('from', from.toISOString());
      if (to) params.set('to', to.toISOString());
      const response = await fetch(`/api/staff-shifts?${params.toString()}`, {
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!response.ok) {
        throw new Error('Erreur chargement horaires');
      }
      const data = await response.json();
      setShifts(data.shifts || []);
    } catch (err: any) {
      setError(err.message ?? 'Erreur API');
      setShifts([]);
    } finally {
      setLoading(false);
    }
  }, [branchId, from, to]);

  useEffect(() => {
    fetchShifts();
  }, [fetchShifts]);

  return { shifts, loading, error, refresh: fetchShifts };
}
