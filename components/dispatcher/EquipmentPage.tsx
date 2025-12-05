'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useEquipment, type EquipmentTypeProposal } from '@/lib/hooks/useEquipment';

type Role = 'dispatcher' | 'admin' | 'superadmin' | 'accounting';

interface EquipmentPageProps {
  currentUser: {
    id: string;
    name: string;
    role: Role;
  };
}

interface EquipmentForm {
  clientId: string;
  unitNumber: string;
  vin: string;
  type: string;
  equipmentTypeId: string;
  mobility: 'mobile' | 'fixed';
  status: 'active' | 'out_of_service';
  branchId: string;
  location: string;
  odometerKm: string;
  engineHours: string;
  notes: string;
}

interface TypeForm {
  name: string;
  mobility: 'mobile' | 'fixed';
  note: string;
}

const emptyForm: EquipmentForm = {
  clientId: '',
  unitNumber: '',
  vin: '',
  type: '',
  equipmentTypeId: '',
  mobility: 'mobile',
  status: 'active',
  branchId: '',
  location: '',
  odometerKm: '',
  engineHours: '',
  notes: '',
};

const emptyTypeForm: TypeForm = { name: '', mobility: 'mobile', note: '' };

function label(eq: any) {
  return eq.unitNumber || eq.vin || eq.type || eq.equipmentType || 'Équipement';
}

export function EquipmentPage({ currentUser }: EquipmentPageProps) {
  const [filterClientId, setFilterClientId] = useState('');
  const { items, types, proposals, loading, error, refresh } = useEquipment({ clientId: filterClientId || undefined });
  const [createForm, setCreateForm] = useState<EquipmentForm>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EquipmentForm>(emptyForm);
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [detailIncidents, setDetailIncidents] = useState<any[]>([]);
  const [detailInstalledParts, setDetailInstalledParts] = useState<any[]>([]);
  const [detailConsumedParts, setDetailConsumedParts] = useState<any[]>([]);
  const [typeForm, setTypeForm] = useState<TypeForm>(emptyTypeForm);

  const selected = useMemo(() => items.find((i) => i.id === selectedId) || null, [items, selectedId]);

  useEffect(() => {
    if (!selected) {
      setEditForm(emptyForm);
      setDetailIncidents([]);
      setDetailInstalledParts([]);
      setDetailConsumedParts([]);
      return;
    }
    setEditForm({
      clientId: selected.clientId,
      unitNumber: selected.unitNumber || '',
      vin: selected.vin || '',
      type: selected.type || '',
      equipmentTypeId: selected.equipmentTypeId || '',
      mobility: (selected.mobility as any) || 'mobile',
      status: (selected.status as any) || 'active',
      branchId: selected.branchId || '',
      location: selected.location || '',
      odometerKm: selected.odometerKm ? String(selected.odometerKm) : '',
      engineHours: selected.engineHours ? String(selected.engineHours) : '',
      notes: selected.notes || '',
    });
    (async () => {
      try {
        const res = await fetch(`/api/dispatcher/equipment/${selected.id}`, { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setDetailIncidents(data.incidents || []);
          setDetailInstalledParts(data.installedParts || []);
          setDetailConsumedParts(data.consumedParts || []);
        } else {
          setDetailIncidents([]);
          setDetailInstalledParts([]);
          setDetailConsumedParts([]);
        }
      } catch {
        setDetailIncidents([]);
        setDetailInstalledParts([]);
        setDetailConsumedParts([]);
      }
    })();
  }, [selected]);

  const handleCreate = async () => {
    if (!createForm.clientId.trim()) {
      setServerMessage('clientId requis');
      return;
    }
    setSubmitting(true);
    setServerMessage(null);
    try {
      const res = await fetch('/api/dispatcher/equipment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...createForm,
          odometerKm: createForm.odometerKm ? Number(createForm.odometerKm) : null,
          engineHours: createForm.engineHours ? Number(createForm.engineHours) : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Création impossible');
      setCreateForm(emptyForm);
      await refresh();
      setServerMessage('Équipement créé');
    } catch (err: any) {
      setServerMessage(err?.message || 'Erreur création équipement');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!selected) return;
    setSubmitting(true);
    setServerMessage(null);
    try {
      const payload: Record<string, any> = {};
      (Object.keys(editForm) as Array<keyof EquipmentForm>).forEach((key) => {
        const base = (selected as any)[key] ?? '';
        const current = (editForm as any)[key];
        if (key === 'odometerKm' || key === 'engineHours') {
          const num = current ? Number(current) : null;
          if ((selected as any)[key] ?? null !== (num ?? null)) payload[key] = num;
        } else if (typeof current === 'string') {
          if (current.trim() !== (base || '').trim()) payload[key] = current.trim();
        } else if (current !== base) {
          payload[key] = current;
        }
      });
      if (!Object.keys(payload).length) {
        setServerMessage('Aucun changement');
        setSubmitting(false);
        return;
      }
      const res = await fetch(`/api/dispatcher/equipment/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Mise à jour impossible');
      await refresh();
      setServerMessage('Équipement mis à jour');
    } catch (err: any) {
      setServerMessage(err?.message || 'Erreur mise à jour');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTypeProposal = async () => {
    if (!typeForm.name.trim()) {
      setServerMessage('Nom du type requis');
      return;
    }
    setSubmitting(true);
    setServerMessage(null);
    try {
      const res = await fetch('/api/dispatcher/equipment-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(typeForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Proposition impossible');
      setTypeForm(emptyTypeForm);
      await refresh();
      setServerMessage('Type proposé');
    } catch (err: any) {
      setServerMessage(err?.message || 'Erreur proposition type');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProposalDecision = async (proposalId: string, action: 'approve' | 'reject') => {
    setSubmitting(true);
    setServerMessage(null);
    try {
      const res = await fetch('/api/dispatcher/equipment-types/proposals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposalId, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Action impossible');
      await refresh();
      setServerMessage(action === 'approve' ? 'Type approuvé' : 'Type rejeté');
    } catch (err: any) {
      setServerMessage(err?.message || 'Erreur action type');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-4">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Gestion équipements</p>
          <h1 className="text-2xl font-bold text-slate-900">Équipements & types</h1>
          <p className="text-sm text-slate-600">Dispatch peut créer; admin peut approuver types et mettre hors service.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dispatcher" className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-blue-300 hover:text-blue-700">← Retour Dispatch</Link>
          <Link href="/dispatcher/clients" className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-blue-300 hover:text-blue-700">Gestion clients</Link>
        </div>
      </div>

      {serverMessage && <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-800">{serverMessage}</div>}
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Liste</p>
                <h2 className="text-lg font-semibold text-slate-900">Équipements</h2>
              </div>
              <button onClick={refresh} className="text-xs font-semibold text-blue-600 hover:text-blue-700">Rafraîchir</button>
            </div>
            <div className="mb-3 flex gap-3">
              <input placeholder="Filtrer par clientId" value={filterClientId} onChange={(e) => setFilterClientId(e.target.value)} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button type="button" onClick={() => refresh()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Filtrer</button>
            </div>
            <div className="divide-y divide-slate-100">
              {loading && <p className="py-3 text-sm text-slate-500">Chargement...</p>}
              {!loading && items.length === 0 && <p className="py-3 text-sm text-slate-500">Aucun équipement.</p>}
              {items.map((eq) => {
                const selectedRow = eq.id === selectedId;
                return (
                  <button key={eq.id} onClick={() => setSelectedId(eq.id)} className={`flex w-full items-start justify-between gap-3 py-3 text-left ${selectedRow ? 'bg-blue-50 px-3 rounded-lg border border-blue-200' : ''}`}>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-900">{label(eq)}</p>
                      <p className="text-xs text-slate-600">{(eq.type || eq.equipmentType || 'Type')} · {eq.mobility || 'mobile'}</p>
                    </div>
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${(eq.status || 'active') === 'active' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                      {eq.status === 'out_of_service' ? 'Hors service' : 'Actif'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Éditer</p>
              <h2 className="text-lg font-semibold text-slate-900">{selected ? label(selected) : 'Sélectionnez un équipement'}</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <input placeholder="Client ID" value={editForm.clientId} onChange={(e) => setEditForm((p) => ({ ...p, clientId: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <select value={editForm.equipmentTypeId} onChange={(e) => setEditForm((p) => ({ ...p, equipmentTypeId: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Type (libre)</option>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} · {t.mobility}</option>
                ))}
              </select>
              <input placeholder="Type (texte libre)" value={editForm.type} onChange={(e) => setEditForm((p) => ({ ...p, type: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <select value={editForm.mobility} onChange={(e) => setEditForm((p) => ({ ...p, mobility: e.target.value as any }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="mobile">Mobile</option>
                <option value="fixed">Fixe</option>
              </select>
              <input placeholder="Unité" value={editForm.unitNumber} onChange={(e) => setEditForm((p) => ({ ...p, unitNumber: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input placeholder="VIN" value={editForm.vin} onChange={(e) => setEditForm((p) => ({ ...p, vin: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <select value={editForm.status} onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value as any }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="active">Actif</option>
                <option value="out_of_service">Hors service</option>
              </select>
              <input placeholder="Branche ID" value={editForm.branchId} onChange={(e) => setEditForm((p) => ({ ...p, branchId: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input placeholder="Localisation" value={editForm.location} onChange={(e) => setEditForm((p) => ({ ...p, location: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input placeholder="Odomètre (km)" value={editForm.odometerKm} onChange={(e) => setEditForm((p) => ({ ...p, odometerKm: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input placeholder="Heures moteur" value={editForm.engineHours} onChange={(e) => setEditForm((p) => ({ ...p, engineHours: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <textarea placeholder="Notes" value={editForm.notes} onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))} className="md:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" rows={2} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={handleUpdate} disabled={submitting || !selected} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">Enregistrer</button>
              <button type="button" onClick={() => setEditForm(emptyForm)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Réinitialiser</button>
            </div>
            {detailIncidents.length > 0 && (
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 mb-2">Incidents liés</p>
                <div className="space-y-1">
                  {detailIncidents.map((inc) => (
                    <div key={inc.incidentId} className="text-xs text-slate-700">#{inc.incidentId} · {inc.status} · {inc.problemNature || 'N/A'}</div>
                  ))}
                </div>
              </div>
            )}
            {(detailInstalledParts.length > 0 || detailConsumedParts.length > 0) && (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {detailInstalledParts.length > 0 && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 mb-2">Pièces installées</p>
                    <div className="space-y-1">
                      {detailInstalledParts.map((p: any) => (
                        <div key={p.id} className="text-xs text-slate-700">
                          {p.partName} x{p.quantity} · incident {p.incidentId || '-'} · km {p.odometerKm ?? '-'} · h {p.engineHours ?? '-'}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {detailConsumedParts.length > 0 && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 mb-2">Pièces consommées</p>
                    <div className="space-y-1">
                      {detailConsumedParts.map((p: any) => (
                        <div key={p.id} className="text-xs text-slate-700">
                          {p.partName} x{p.quantity} · incident {p.incidentId || '-'} · km {p.odometerKm ?? '-'} · h {p.engineHours ?? '-'}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Créer</p>
              <h2 className="text-lg font-semibold text-slate-900">Nouvel équipement</h2>
            </div>
            <div className="space-y-3">
              <input placeholder="Client ID" value={createForm.clientId} onChange={(e) => setCreateForm((p) => ({ ...p, clientId: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <div className="grid gap-2 sm:grid-cols-2">
                <input placeholder="Unité" value={createForm.unitNumber} onChange={(e) => setCreateForm((p) => ({ ...p, unitNumber: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <input placeholder="VIN" value={createForm.vin} onChange={(e) => setCreateForm((p) => ({ ...p, vin: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <select
                value={createForm.equipmentTypeId}
                onChange={(e) => {
                  const t = types.find((type) => type.id === e.target.value);
                  setCreateForm((p) => ({ ...p, equipmentTypeId: e.target.value, mobility: t?.mobility || p.mobility }));
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Type (liste approuvée)</option>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} · {t.mobility}</option>
                ))}
              </select>
              <input placeholder="Type texte (si non approuvé)" value={createForm.type} onChange={(e) => setCreateForm((p) => ({ ...p, type: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <select value={createForm.mobility} onChange={(e) => setCreateForm((p) => ({ ...p, mobility: e.target.value as any }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="mobile">Mobile</option>
                <option value="fixed">Fixe</option>
              </select>
              <select value={createForm.status} onChange={(e) => setCreateForm((p) => ({ ...p, status: e.target.value as any }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="active">Actif</option>
                <option value="out_of_service">Hors service</option>
              </select>
              <input placeholder="Branche ID" value={createForm.branchId} onChange={(e) => setCreateForm((p) => ({ ...p, branchId: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input placeholder="Localisation" value={createForm.location} onChange={(e) => setCreateForm((p) => ({ ...p, location: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input placeholder="Odomètre (km)" value={createForm.odometerKm} onChange={(e) => setCreateForm((p) => ({ ...p, odometerKm: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input placeholder="Heures moteur" value={createForm.engineHours} onChange={(e) => setCreateForm((p) => ({ ...p, engineHours: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <textarea placeholder="Notes" value={createForm.notes} onChange={(e) => setCreateForm((p) => ({ ...p, notes: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" rows={2} />
              <button type="button" onClick={handleCreate} disabled={submitting} className="w-full rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50">Créer l'équipement</button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Types</p>
                <h2 className="text-lg font-semibold text-slate-900">Propositions en attente</h2>
              </div>
            </div>
            <div className="space-y-2">
              {proposals.length === 0 && <p className="text-sm text-slate-500">Aucune proposition.</p>}
              {proposals.map((p: EquipmentTypeProposal) => (
                <div key={p.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{p.name} · {p.mobility}</p>
                      {p.note && <p className="text-xs text-slate-600">{p.note}</p>}
                    </div>
                    {currentUser.role !== 'dispatcher' && (
                      <div className="flex gap-2">
                        <button type="button" onClick={() => handleProposalDecision(p.id, 'reject')} disabled={submitting} className="rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50">Rejeter</button>
                        <button type="button" onClick={() => handleProposalDecision(p.id, 'approve')} disabled={submitting} className="rounded-lg border border-green-200 bg-green-600 px-3 py-1 text-xs font-semibold text-white hover:bg-green-700">Approuver</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 space-y-2">
              <input placeholder="Nom du type" value={typeForm.name} onChange={(e) => setTypeForm((p) => ({ ...p, name: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <select value={typeForm.mobility} onChange={(e) => setTypeForm((p) => ({ ...p, mobility: e.target.value as any }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="mobile">Mobile</option>
                <option value="fixed">Fixe</option>
              </select>
              <textarea placeholder="Note (optionnel)" value={typeForm.note} onChange={(e) => setTypeForm((p) => ({ ...p, note: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" rows={2} />
              <button type="button" onClick={handleTypeProposal} disabled={submitting} className="w-full rounded-lg border border-blue-200 bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">Proposer un type</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
