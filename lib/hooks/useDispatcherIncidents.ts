import { useCallback, useEffect, useMemo, useState } from 'react';

export interface DispatcherIncident {
  id: string;
  clientId: string | null;
  status: string;
  clientCompany: string | null;
  clientPhone: string | null;
  clientEmail: string | null;
  billingMethod?: 'email' | 'sms' | 'portal' | 'other' | null;
  depositRequired?: boolean | null;
  problemNature: string | null;
  locationAddress: string | null;
  locationLat: number | null;
  locationLng: number | null;
  onsiteContactName: string | null;
  onsiteContactPhone: string | null;
  responsibleName: string | null;
  responsiblePhone: string | null;
  assignedTechId: string | null;
  assignedTechName: string | null;
  assignedTechPhone: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const DEFAULT_POLL_INTERVAL = 30_000;

function ensureDate(value: number | string | Date): Date {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'number') {
    // Drizzle returns unix seconds; convert if needed.
    return value > 1e12 ? new Date(value) : new Date(value * 1000);
  }
  return new Date(value);
}

export function useDispatcherIncidents(pollInterval = DEFAULT_POLL_INTERVAL) {
  const [incidents, setIncidents] = useState<DispatcherIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIncidents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/dispatcher/incidents', {
        headers: {
          'Cache-Control': 'no-cache',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load incidents (${response.status})`);
      }

      const data = await response.json();
      const normalized: DispatcherIncident[] = (data.incidents ?? []).map(
        (incident: Record<string, any>) => ({
          id: incident.id,
          clientId: incident.clientId ?? null,
          status: incident.status,
          clientCompany: incident.clientCompany ?? null,
          clientPhone: incident.clientPhone ?? null,
          clientEmail: incident.clientEmail ?? null,
          billingMethod: incident.clientBillingMethod ?? null,
          depositRequired:
            typeof incident.clientDepositRequired === 'boolean'
              ? incident.clientDepositRequired
              : incident.clientDepositRequired === 1
              ? true
              : incident.clientDepositRequired === 0
              ? false
              : null,
          problemNature: incident.problemNature ?? null,
          locationAddress: incident.locationAddress ?? null,
          locationLat: incident.locationLat ?? null,
          locationLng: incident.locationLng ?? null,
          onsiteContactName: incident.onsiteContactName ?? null,
          onsiteContactPhone: incident.onsiteContactPhone ?? null,
          responsibleName: incident.responsibleName ?? null,
          responsiblePhone: incident.responsiblePhone ?? null,
          assignedTechId: incident.assignedTechId ?? null,
           assignedTechName: incident.assignedTechName ?? null,
           assignedTechPhone: incident.assignedTechPhone ?? null,
          createdAt: ensureDate(incident.createdAt),
          updatedAt: ensureDate(incident.updatedAt),
        }),
      );

      setIncidents(normalized);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  useEffect(() => {
    if (!pollInterval || pollInterval <= 0) {
      return;
    }
    const id = setInterval(fetchIncidents, pollInterval);
    return () => clearInterval(id);
  }, [fetchIncidents, pollInterval]);

  const stats = useMemo(() => {
    const assigned = incidents.filter((inc) => inc.assignedTechId).length;
    const inProgress = incidents.filter((inc) => inc.status === 'in_progress').length;
    const pending = incidents.filter((inc) => inc.status === 'pending_acceptance').length;
    return { total: incidents.length, assigned, inProgress, pending };
  }, [incidents]);

  return {
    incidents,
    loading,
    error,
    refresh: fetchIncidents,
    stats,
  };
}
