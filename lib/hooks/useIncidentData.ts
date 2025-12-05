/**
 * useIncidentData Hook
 * 
 * Récupère les données de base de l'incident (position, client, etc.)
 */

import { useState, useEffect } from 'react';

interface IncidentData {
  id: string;
  clientName: string;
  problemDescription: string;
  locationDescription: string | null;
  assignedTechId: string | null;
  lat: number;
  lng: number;
  status: string;
  createdAt: Date;
  equipment?: Array<{
    id: string;
    unitNumber: string | null;
    vin: string | null;
    type: string | null;
    make?: string | null;
    model?: string | null;
  }>;
  unitNumber?: string | null;
}

export function useIncidentData(incidentId: string) {
  const [data, setData] = useState<IncidentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchIncident = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/incident/${incidentId}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch incident: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.success && result.incident) {
          setData({
            id: result.incident.id,
          clientName: result.incident.clientName,
          problemDescription: result.incident.problemDescription,
          locationDescription: result.incident.locationDescription,
          assignedTechId: result.incident.assignedTechId ?? null,
          lat: result.incident.lat,
          lng: result.incident.lng,
          status: result.incident.status,
          createdAt: new Date(result.incident.createdAt),
            equipment: Array.isArray(result.incident.equipment) ? result.incident.equipment : [],
            unitNumber: result.incident.unitNumber ?? null,
          });
          setError(null);
        } else {
          throw new Error('Invalid incident data');
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchIncident();
  }, [incidentId]);

  return {
    incident: data,
    loading,
    error,
  };
}
