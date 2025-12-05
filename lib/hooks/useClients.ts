'use client';

import { useCallback, useEffect, useState } from 'react';

export interface ClientRecord {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  contactName: string | null;
  contactPhone: string | null;
  billingMethod: 'email' | 'sms' | 'portal' | 'other' | null;
  depositRequired: boolean;
  notes?: string | null;
  updatedAt: Date | number | string | null;
}

export interface ClientProposal {
  id: string;
  clientId: string;
  status: 'pending' | 'approved' | 'rejected';
  payload: Record<string, any>;
  note?: string | null;
  createdAt: Date | number | string | null;
  updatedAt: Date | number | string | null;
  reviewedAt: Date | number | string | null;
  createdBy?: string | null;
  reviewedBy?: string | null;
  clientName?: string | null;
  clientDepositRequired?: boolean | null;
}

function toBool(val: any): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1;
  if (typeof val === 'string') return val === 'true' || val === '1';
  return false;
}

export function useClients() {
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [proposals, setProposals] = useState<ClientProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [clientsRes, proposalsRes] = await Promise.all([
        fetch('/api/dispatcher/clients', { cache: 'no-store' }),
        fetch('/api/dispatcher/clients/proposals?status=pending', { cache: 'no-store' }),
      ]);

      if (!clientsRes.ok) throw new Error(`Clients: HTTP ${clientsRes.status}`);
      if (!proposalsRes.ok) throw new Error(`Propositions: HTTP ${proposalsRes.status}`);

      const clientsJson = await clientsRes.json();
      const proposalsJson = await proposalsRes.json();

      setClients(
        (clientsJson.clients || []).map((c: any) => ({
          ...c,
          depositRequired: toBool(c.depositRequired),
        })),
      );
      setProposals((proposalsJson.proposals || []) as ClientProposal[]);
    } catch (err: any) {
      setError(err?.message || 'Erreur de chargement des clients');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    clients,
    proposals,
    loading,
    error,
    refresh: fetchData,
  };
}
