import { useCallback, useEffect, useState } from 'react';

export interface ClientEquipment {
  id: string;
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
  attached: boolean;
}

function normalizeEquipment(items: any[]): ClientEquipment[] {
  return items.map((item) => ({
    id: item.id,
    unitNumber: item.unitNumber ?? null,
    vin: item.vin ?? null,
    type: item.type ?? null,
    equipmentTypeId: item.equipmentTypeId ?? null,
    equipmentType: item.equipmentType ?? null,
    mobility: item.mobility ?? null,
    make: item.make ?? null,
    model: item.model ?? null,
    year: typeof item.year === 'number' ? item.year : item.year ? Number(item.year) : null,
    color: item.color ?? null,
    notes: item.notes ?? null,
    status: item.status ?? null,
    branchId: item.branchId ?? null,
    branchName: item.branchName ?? null,
    location: item.location ?? null,
    odometerKm: typeof item.odometerKm === 'number' ? item.odometerKm : null,
    engineHours: typeof item.engineHours === 'number' ? item.engineHours : null,
    attached: Boolean(item.attached),
  }));
}

export function useClientEquipment(clientId: string | null | undefined, incidentId?: string) {
  const [equipment, setEquipment] = useState<ClientEquipment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEquipment = useCallback(async () => {
    if (!clientId) {
      setEquipment([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ clientId });
      if (incidentId) {
        params.set('incidentId', incidentId);
      }
      const response = await fetch(`/api/dispatcher/equipment?${params.toString()}`, {
        headers: { 'Cache-Control': 'no-cache' },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Chargement equipements impossible');
      }
      setEquipment(normalizeEquipment(Array.isArray(data.equipment) ? data.equipment : []));
    } catch (err: any) {
      setError(err?.message || 'Chargement equipements impossible');
    } finally {
      setLoading(false);
    }
  }, [clientId, incidentId]);

  useEffect(() => {
    fetchEquipment();
  }, [fetchEquipment]);

  return {
    equipment,
    loading,
    error,
    refresh: fetchEquipment,
  };
}
