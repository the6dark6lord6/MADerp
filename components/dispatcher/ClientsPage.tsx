'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useClients, type ClientRecord } from '@/lib/hooks/useClients';

type Role = 'dispatcher' | 'admin' | 'superadmin' | 'accounting';

interface ClientsPageProps {
  currentUser: {
    id: string;
    name: string;
    role: Role;
  };
}

interface ClientFormState {
  name: string;
  phone: string;
  email: string;
  address: string;
  contactName: string;
  contactPhone: string;
  billingMethod: 'email' | 'sms' | 'portal' | 'other';
  depositRequired: boolean;
  notes: string;
}

const emptyForm: ClientFormState = {
  name: '',
  phone: '',
  email: '',
  address: '',
  contactName: '',
  contactPhone: '',
  billingMethod: 'email',
  depositRequired: true,
  notes: '',
};

function toForm(client: ClientRecord | null): ClientFormState {
  if (!client) return emptyForm;
  return {
    name: client.name || '',
    phone: client.phone || '',
    email: client.email || '',
    address: client.address || '',
    contactName: client.contactName || '',
    contactPhone: client.contactPhone || '',
    billingMethod: (client.billingMethod as any) || 'email',
    depositRequired: client.depositRequired ?? true,
    notes: (client as any).notes || '',
  };
}

export function ClientsPage({ currentUser }: ClientsPageProps) {
  const { clients, proposals, loading, error, refresh } = useClients();
  const [createForm, setCreateForm] = useState<ClientFormState>(emptyForm);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ClientFormState>(emptyForm);
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canReview = currentUser.role === 'admin' || currentUser.role === 'superadmin' || currentUser.role === 'accounting';
  const canToggleDeposit = canReview;

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || null,
    [clients, selectedClientId],
  );

  useEffect(() => {
    setEditForm(toForm(selectedClient));
  }, [selectedClient]);

  const handleCreate = async () => {
    if (!createForm.name.trim()) {
      setServerMessage('Nom requis pour créer un client');
      return;
    }
    setSubmitting(true);
    setServerMessage(null);
    try {
      const res = await fetch('/api/dispatcher/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...createForm,
          depositRequired: createForm.depositRequired,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Création impossible');
      setCreateForm(emptyForm);
      await refresh();
      setServerMessage('Client créé');
    } catch (err: any) {
      setServerMessage(err?.message || 'Erreur création client');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!selectedClient) {
      setServerMessage('Sélectionnez un client');
      return;
    }

    setSubmitting(true);
    setServerMessage(null);
    try {
      if (canReview) {
        // Mise à jour directe
        const payload: Record<string, any> = {};
        (Object.keys(editForm) as Array<keyof ClientFormState>).forEach((key) => {
          const base = (selectedClient as any)[key] ?? '';
          const current = (editForm as any)[key];
          if (key === 'depositRequired') {
            if (current !== selectedClient.depositRequired) {
              payload.depositRequired = current;
            }
          } else if (typeof current === 'string' && current.trim() !== (base || '').trim()) {
            payload[key] = current.trim();
          }
        });

        if (Object.keys(payload).length === 0) {
          setServerMessage('Aucun changement');
          setSubmitting(false);
          return;
        }

        const res = await fetch(`/api/dispatcher/clients/${selectedClient.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Mise à jour impossible');
        await refresh();
        setServerMessage('Client mis à jour');
      } else {
        // Proposer une mise à jour
        const payload: Record<string, any> = {};
        (Object.keys(editForm) as Array<keyof ClientFormState>).forEach((key) => {
          const base = (selectedClient as any)[key] ?? '';
          const current = (editForm as any)[key];
          if (key === 'depositRequired') return; // verrouillé pour dispatcher
          if (typeof current === 'string' && current.trim() !== (base || '').trim()) {
            payload[key] = current.trim();
          }
        });

        if (Object.keys(payload).length === 0) {
          setServerMessage('Aucun changement proposé');
          setSubmitting(false);
          return;
        }

        const res = await fetch('/api/dispatcher/clients/proposals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId: selectedClient.id, payload }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Proposition impossible');
        await refresh();
        setServerMessage('Proposition envoyée');
      }
    } catch (err: any) {
      setServerMessage(err?.message || 'Erreur mise à jour');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (proposalId: string, action: 'approve' | 'reject') => {
    setSubmitting(true);
    setServerMessage(null);
    try {
      const res = await fetch('/api/dispatcher/clients/proposals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposalId, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Action impossible');
      await refresh();
      setServerMessage(action === 'approve' ? 'Proposition approuvée' : 'Proposition rejetée');
    } catch (err: any) {
      setServerMessage(err?.message || 'Erreur décision');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-4">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Gestion clients</p>
          <h1 className="text-2xl font-bold text-slate-900">Clients & propositions</h1>
          <p className="text-sm text-slate-600">
            Dispatch: crée/propose. Admin/Compta: approuve et peut modifier le dépôt requis.
          </p>
        </div>
        <Link
          href="/dispatcher"
          className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-blue-300 hover:text-blue-700"
        >
          ← Retour Dispatch
        </Link>
      </div>

      {serverMessage && (
        <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-800">
          {serverMessage}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Liste</p>
                <h2 className="text-lg font-semibold text-slate-900">Clients</h2>
              </div>
              <button
                type="button"
                onClick={refresh}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Rafraîchir
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {loading && <p className="py-3 text-sm text-slate-500">Chargement...</p>}
              {!loading && clients.length === 0 && (
                <p className="py-3 text-sm text-slate-500">Aucun client pour l'instant.</p>
              )}
              {clients.map((c) => {
                const selected = c.id === selectedClientId;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedClientId(c.id)}
                    className={`flex w-full items-start justify-between gap-3 py-3 text-left ${
                      selected ? 'bg-blue-50 px-3 rounded-lg border border-blue-200' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-600">
                        {c.contactName || c.phone || c.email || 'Contact inconnu'}
                      </p>
                      <p className="text-[11px] text-slate-500">{c.billingMethod || 'email'}</p>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        c.depositRequired ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {c.depositRequired ? 'Dépôt requis' : 'Dépôt dispensé'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">
                {canReview ? 'Éditer' : 'Proposer'} un client
              </p>
              <h2 className="text-lg font-semibold text-slate-900">
                {selectedClient ? selectedClient.name : 'Sélectionnez un client'}
              </h2>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <input
                placeholder="Nom"
                value={editForm.name}
                onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                placeholder="Téléphone"
                value={editForm.phone}
                onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                placeholder="Email"
                value={editForm.email}
                onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                placeholder="Adresse"
                value={editForm.address}
                onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                placeholder="Contact"
                value={editForm.contactName}
                onChange={(e) => setEditForm((p) => ({ ...p, contactName: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                placeholder="Téléphone contact"
                value={editForm.contactPhone}
                onChange={(e) => setEditForm((p) => ({ ...p, contactPhone: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={editForm.billingMethod}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, billingMethod: e.target.value as ClientFormState['billingMethod'] }))
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="email">Email</option>
                <option value="sms">SMS</option>
                <option value="portal">Portail</option>
                <option value="other">Autre</option>
              </select>
              <textarea
                placeholder="Notes (optionnel)"
                value={editForm.notes}
                onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
                className="md:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={2}
              />
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={editForm.depositRequired}
                  onChange={(e) => setEditForm((p) => ({ ...p, depositRequired: e.target.checked }))}
                  disabled={!canToggleDeposit}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                />
                Dépôt requis
                {!canToggleDeposit && <span className="text-xs text-slate-500">(admin/compta uniquement)</span>}
              </label>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleUpdate}
                disabled={submitting || !selectedClient}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {canReview ? 'Enregistrer' : 'Envoyer la proposition'}
              </button>
              <button
                type="button"
                onClick={() => setEditForm(toForm(selectedClient))}
                disabled={!selectedClient}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Réinitialiser
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Créer</p>
              <h2 className="text-lg font-semibold text-slate-900">Nouveau client</h2>
            </div>
            <div className="space-y-3">
              <input
                placeholder="Nom"
                value={createForm.name}
                onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                placeholder="Téléphone"
                value={createForm.phone}
                onChange={(e) => setCreateForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                placeholder="Email"
                value={createForm.email}
                onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={createForm.depositRequired}
                  onChange={(e) => setCreateForm((p) => ({ ...p, depositRequired: e.target.checked }))}
                  disabled={!canToggleDeposit}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                />
                Dépôt requis
                {!canToggleDeposit && <span className="text-xs text-slate-500">(admin/compta uniquement)</span>}
              </label>
              <button
                type="button"
                onClick={handleCreate}
                disabled={submitting}
                className="w-full rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Créer le client
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Propositions</p>
                <h2 className="text-lg font-semibold text-slate-900">En attente</h2>
              </div>
            </div>
            <div className="space-y-3">
              {proposals.length === 0 && (
                <p className="text-sm text-slate-500">Aucune proposition en attente.</p>
              )}
              {proposals.map((p) => (
                <div key={p.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {p.clientName || 'Client'} · {p.status}
                      </p>
                      <p className="text-xs text-slate-600">Payload: {Object.keys(p.payload || {}).join(', ')}</p>
                    </div>
                    {canReview && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleDecision(p.id, 'reject')}
                          disabled={submitting}
                          className="rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          Rejeter
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(p.id, 'approve')}
                          disabled={submitting}
                          className="rounded-lg border border-green-200 bg-green-600 px-3 py-1 text-xs font-semibold text-white hover:bg-green-700"
                        >
                          Approuver
                        </button>
                      </div>
                    )}
                  </div>
                  {p.note && <p className="mt-2 text-xs text-slate-600">{p.note}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
