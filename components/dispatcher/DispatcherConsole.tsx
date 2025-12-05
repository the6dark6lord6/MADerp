'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatcherIncidents, type DispatcherIncident } from '@/lib/hooks/useDispatcherIncidents';
import { DispatcherIncidentPanel } from './DispatcherIncidentPanel';
import { getStatusMeta } from './statusMeta';
import { CreateIncidentModal } from './CreateIncidentModal';

interface DispatcherConsoleProps {
  user: {
    id: string;
    name?: string | null;
    role: 'dispatcher' | 'admin' | 'superadmin';
  };
}

function formatDistance(date: Date) {
  const deltaMs = Date.now() - date.getTime();
  if (deltaMs < 60_000) return '< 1 min';
  const minutes = Math.round(deltaMs / 60_000);
  if (minutes < 90) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h`;
  const days = Math.round(hours / 24);
  return `${days} j`;
}

function mapIncidentToFormData(incident: DispatcherIncident) {
  return {
    companyName: incident.clientCompany ?? '',
    companyPhone: incident.clientPhone ?? '',
    companyEmail: incident.clientEmail ?? '',
    callerName: incident.responsibleName || incident.onsiteContactName || '',
    callerPhone: incident.responsiblePhone || incident.onsiteContactPhone || '',
    onsiteName: incident.onsiteContactName ?? '',
    onsitePhone: incident.onsiteContactPhone ?? '',
    onsiteSameAsCaller: false,
    responsibleName: incident.responsibleName ?? '',
    responsiblePhone: incident.responsiblePhone ?? '',
    responsibleSameAsCaller: false,
    locationAddress: incident.locationAddress ?? '',
    problemDescription: incident.problemNature ?? '',
    billingMethod: (incident as any).billingMethod ?? '',
    depositRequired: (incident as any).depositRequired ?? true,
  };
}

function IncidentListItem({
  incident,
  selected,
  onSelect,
}: {
  incident: DispatcherIncident;
  selected: boolean;
  onSelect: () => void;
}) {
  const statusMeta = getStatusMeta(incident.status);

  return (
    <button
      onClick={onSelect}
      className={`w-full text-left rounded-xl border p-4 transition ${
        selected
          ? 'border-blue-500 bg-blue-50 shadow-sm'
          : 'border-slate-200 bg-white hover:border-blue-200'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {incident.clientCompany || 'Client inconnu'}
          </p>
          <p className="text-xs text-slate-500">
            {incident.problemNature || 'Probleme non precise'}
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusMeta.bgClass} ${statusMeta.textClass}`}
        >
          {statusMeta.label}
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span className="truncate">{incident.locationAddress || 'Adresse inconnue'}</span>
        <span>{formatDistance(incident.createdAt)}</span>
      </div>
      <div className="mt-2 text-xs text-slate-500">
        <span className="font-medium text-slate-700">Tech:</span>{' '}
        {incident.assignedTechName ||
          incident.assignedTechId ||
          'Non assigné'}
      </div>
    </button>
  );
}

export function DispatcherConsole({ user }: DispatcherConsoleProps) {
  const { incidents, loading, error, refresh } = useDispatcherIncidents();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editContext, setEditContext] = useState<{
    incidentId: string;
    form: Partial<any>;
  } | null>(null);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [focusActionsSignal, setFocusActionsSignal] = useState(0);
  const handleOpenCreate = () => {
    setEditContext(null);
    setShowCreateModal(true);
  };
  const handleOpenEditModal = (incident: DispatcherIncident) => {
    setEditContext({ incidentId: incident.id, form: mapIncidentToFormData(incident) });
    setShowCreateModal(true);
  };
  const handleModalClose = () => {
    setShowCreateModal(false);
    setEditContext(null);
  };
  const groupedIncidents = useMemo(() => {
    const groups: Record<'nonAccepted' | 'inProgress' | 'done', DispatcherIncident[]> = {
      nonAccepted: [],
      inProgress: [],
      done: [],
    };
    incidents.forEach((inc) => {
      const status = (inc.status || '').toLowerCase();
      if (
        status === 'created' ||
        status === 'assigned' ||
        status === 'pending' ||
        status === 'pending_acceptance'
      ) {
        groups.nonAccepted.push(inc);
      } else if (status === 'completed' || status === 'cancelled' || status === 'archived') {
        groups.done.push(inc);
      } else {
        groups.inProgress.push(inc);
      }
    });
    return groups;
  }, [incidents]);

  useEffect(() => {
    const firstAvailable =
      groupedIncidents.nonAccepted[0]?.id ||
      groupedIncidents.inProgress[0]?.id ||
      groupedIncidents.done[0]?.id ||
      null;
    if (!selectedId || !incidents.some((inc) => inc.id === selectedId)) {
      setSelectedId(firstAvailable);
    }
  }, [groupedIncidents, incidents, selectedId]);

  const selectedIncident = useMemo(
    () => incidents.find((inc) => inc.id === selectedId) ?? null,
    [incidents, selectedId],
  );

  const handleHeaderEdit = useCallback(() => {
    if (!selectedIncident) return;
    handleOpenEditModal(selectedIncident);
  }, [selectedIncident]);

  const handleRefreshAll = useCallback(() => {
    refresh();
    setRefreshSignal((prev) => prev + 1);
  }, [refresh]);

  const handleOpenAssign = useCallback(() => {
    if (!selectedIncident) return;
    setFocusActionsSignal((prev) => prev + 1);
  }, [selectedIncident]);

  const handleIncidentCreated = async (incidentId: string) => {
    await refresh();
    setSelectedId(incidentId);
    setShowCreateModal(false);
    setEditContext(null);
  };

  const handleIncidentUpdated = async (incidentId: string) => {
    await refresh();
    setSelectedId(incidentId);
    handleModalClose();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wide">
              Dispatch Center
            </p>
            <h1 className="text-2xl font-bold text-slate-900">Console temps reel</h1>
            <p className="text-sm text-slate-600">
              {incidents.length} incident{incidents.length > 1 ? 's' : ''} surveilles
            </p>
          </div>
          <div className="flex flex-col items-end gap-3">
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center justify-center rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                + Nouvelle fiche
              </button>
              <button
                type="button"
                onClick={handleHeaderEdit}
                disabled={!selectedIncident}
                className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Editer
              </button>
              <button
                type="button"
                onClick={handleOpenAssign}
                disabled={!selectedIncident}
                className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Assigner
              </button>
              <button
                type="button"
                onClick={handleRefreshAll}
                className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:text-blue-700"
              >
                Rafraichir tout
              </button>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Link
                href="/dispatcher/clients"
                className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:text-blue-700"
              >
                Gestion clients
              </Link>
              <Link
                href="/dispatcher/equipment"
                className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:text-blue-700"
              >
                Gestion equipements
              </Link>
            </div>
            <div className="flex items-center justify-end gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900">
                  {user.name || 'Dispatcher'}
                </p>
                <p className="text-xs text-slate-500 capitalize">{user.role}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 font-semibold text-white">
                {(user.name || 'D').charAt(0).toUpperCase()}
              </div>
            </div>
          </div>        </div>
      </header>

      <main className="mx-auto flex w-full flex-1 flex-col gap-4 px-4 py-4 lg:max-w-7xl lg:flex-row">
        <section className="lg:w-1/3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Pipeline</p>
                <h2 className="text-lg font-semibold text-slate-900">Incidents</h2>
              </div>
              <button
                onClick={handleRefreshAll}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Rafraichir
              </button>
            </div>

            {/* Stats rapides */}
            <div className="mb-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-2">
                <p className="text-slate-500">Non acceptés</p>
                <p className="text-lg font-semibold text-slate-900">{groupedIncidents.nonAccepted.length}</p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-2">
                <p className="text-slate-500">En cours</p>
                <p className="text-lg font-semibold text-slate-900">{groupedIncidents.inProgress.length}</p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-2">
                <p className="text-slate-500">Terminés</p>
                <p className="text-lg font-semibold text-slate-900">{groupedIncidents.done.length}</p>
              </div>
            </div>

            {error && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            {loading && incidents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                Chargement...
              </div>
            ) : (
              <div className="space-y-5">
                {[
                  { key: 'nonAccepted', title: 'Non acceptés', color: 'text-amber-700' },
                  { key: 'inProgress', title: 'Acceptés / En cours', color: 'text-blue-700' },
                  { key: 'done', title: 'Terminés', color: 'text-slate-700' },
                ].map((section) => {
                  const list = groupedIncidents[section.key as keyof typeof groupedIncidents];
                  return (
                    <div key={section.key} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className={`text-xs font-semibold uppercase tracking-wide ${section.color}`}>
                          {section.title}
                        </p>
                        <span className="text-[11px] text-slate-500">{list.length}</span>
                      </div>
                      {list.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-slate-200 px-3 py-3 text-xs text-slate-500">
                          Aucun incident dans cette section.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {list.map((incident) => (
                            <IncidentListItem
                              key={incident.id}
                              incident={incident}
                              selected={incident.id === selectedId}
                              onSelect={() => setSelectedId(incident.id)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="flex-1">
          {selectedIncident ? (
            <DispatcherIncidentPanel
              incidentId={selectedIncident.id}
              dispatcher={user}
              summary={selectedIncident}
              onRefreshIncidents={refresh}
              externalRefreshKey={refreshSignal}
              focusActionsKey={focusActionsSignal}
              onOpenEditModal={() => handleOpenEditModal(selectedIncident)}
            />
          ) : (
            <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white text-sm text-slate-500">
              Selectionne un incident pour afficher la conversation partagee.
            </div>
          )}
        </section>
      </main>
      <CreateIncidentModal
        isOpen={showCreateModal}
        onClose={handleModalClose}
        onCreated={handleIncidentCreated}
        onUpdated={handleIncidentUpdated}
        mode={editContext ? 'edit' : 'create'}
        editIncidentId={editContext?.incidentId ?? null}
        initialData={editContext?.form ?? null}
        currentUserRole={user.role}
      />
    </div>
  );
}

