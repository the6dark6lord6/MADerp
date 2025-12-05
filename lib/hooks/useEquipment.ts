'use client';

import { useCallback, useEffect, useState } from 'react';

export interface EquipmentItem {
  id: string;
  clientId: string;
  unitNumber: string | null;
  vin: string | null;
  type: string | null;
  equipmentTypeId?: string | null;
  equipmentType?: string | null;
  mobility?: 'mobile' | 'fixed' | null;
  make: string | null;
  model: string | null;
  year: number | null;
  color: string | null;
  notes: string | null;
  status?: 'active' | 'out_of_service' | null;
  branchId?: string | null;
  branchName?: string | null;
  location?: string | null;
  odometerKm?: number | null;
  engineHours?: number | null;
}

export interface EquipmentTypeRecord {
  id: string;
  name: string;
  mobility: 'mobile' | 'fixed';
  active: boolean;
}

export interface EquipmentTypeProposal {
  id: string;
  name: string;
  mobility: 'mobile' | 'fixed';
  status: 'pending' | 'approved' | 'rejected';
  note?: string | null;
  createdAt?: any;
  reviewedAt?: any;
}

function normalizeList(rows: any[]): EquipmentItem[] {
  return rows.map((row) => ({
    ...row,
    odometerKm: typeof row.odometerKm === 'number' ? row.odometerKm : null,
    engineHours: typeof row.engineHours === 'number' ? row.engineHours : null,
  }));
}

export function useEquipment(filter: { clientId?: string } = {}) {
  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [types, setTypes] = useState<EquipmentTypeRecord[]>([]);
  const [proposals, setProposals] = useState<EquipmentTypeProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (filter.clientId) params.set('clientId', filter.clientId);
      const [equipmentRes, typesRes, proposalsRes] = await Promise.all([
        fetch(`/api/dispatcher/equipment?${params.toString()}`, { cache: 'no-store' }),
        fetch('/api/dispatcher/equipment-types', { cache: 'no-store' }),
        fetch('/api/dispatcher/equipment-types/proposals?status=pending', { cache: 'no-store' }),
      ]);
      if (!equipmentRes.ok) throw new Error(`Equipements: HTTP ${equipmentRes.status}`);
      if (!typesRes.ok) throw new Error(`Types: HTTP ${typesRes.status}`);
      if (!proposalsRes.ok) throw new Error(`Propositions: HTTP ${proposalsRes.status}`);
      const equipmentJson = await equipmentRes.json();
      const typesJson = await typesRes.json();
      const proposalsJson = await proposalsRes.json();
      setItems(normalizeList(equipmentJson.equipment || []));
      setTypes(typesJson.types || []);
      setProposals(proposalsJson.proposals || []);
    } catch (err: any) {
      setError(err?.message || 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, [filter.clientId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return {
    items,
    types,
    proposals,
    loading,
    error,
    refresh: fetchAll,
  };
}
