'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ChevronDown, PencilLine, RefreshCw } from 'lucide-react';
import { IncidentConversationCard } from '@/components/intervention/IncidentConversationCard';
import { IncidentFeedComposer } from '@/components/intervention/IncidentFeedComposer';
import { useIncidentFeed } from '@/lib/hooks/useIncidentFeed';
import type { DispatcherIncident } from '@/lib/hooks/useDispatcherIncidents';
import { useDispatcherTechs, type DispatcherTech } from '@/lib/hooks/useDispatcherTechs';
import { useClientEquipment, type ClientEquipment } from '@/lib/hooks/useClientEquipment';
import { getStatusMeta } from './statusMeta';
import { useShowDebugTools } from '@/lib/contexts/DevModeContext';

interface DispatcherIncidentPanelProps {
  incidentId: string;
  dispatcher: {
    id: string;
    name?: string | null;
    role: 'dispatcher' | 'admin' | 'superadmin';
  };
  summary: DispatcherIncident | null;
  onRefreshIncidents?: () => void;
  onOpenEditModal?: () => void;
  externalRefreshKey?: number;
  focusActionsKey?: number;
}

interface CollapsibleSectionProps {
  title: string;
  description?: string;
  defaultOpen?: boolean;
  actions?: ReactNode;
  open?: boolean;
  onToggle?: (next: boolean) => void;
  children: ReactNode;
}

type ViewportTier = 'xs' | 'md' | 'lg';

interface IncidentProblemRecord {
  id: string;
  incidentId: string;
  equipmentId: string | null;
  typeBris: string | null;
  description: string | null;
  createdAt: Date | null;
}

interface IncidentPartRecord {
  id: string;
  incidentId: string;
  equipmentId: string | null;
  partName: string;
  quantity: number;
  odometerKm: number | null;
  engineHours: number | null;
  usedAt: Date | null;
}

interface InstalledPartRecord {
  id: string;
  equipmentId: string;
  equipmentLabel: string;
  partName: string;
  quantity: number;
  odometerKm: number | null;
  engineHours: number | null;
  incidentId: string | null;
  installedAt: Date | null;
}

function formatDurationSince(date?: Date | null) {
  if (!date) return '--';
  const deltaMs = Date.now() - date.getTime();
  if (deltaMs < 60_000) return '< 1 min';
  const minutes = Math.round(deltaMs / 60_000);
  if (minutes < 90) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h`;
  const days = Math.round(hours / 24);
  return `${days} j`;
}

function formatPhone(value?: string | null) {
  if (!value) return null;
  return value.replace(/[^0-9+]/g, '').length >= 10 ? value : value;
}

function formatTechLabel(tech: DispatcherTech) {
  const base = tech.name || tech.email || tech.id;
  const badges: string[] = [];
  if (tech.role === 'superadmin') {
    badges.push('super admin');
  }
  if (tech.active === false) {
    badges.push('inactif');
  }
  return badges.length ? `${base} (${badges.join(', ')})` : base;
}

const roleMap: Record<'dispatcher' | 'admin' | 'superadmin', 'dispatcher' | 'admin'> = {
  dispatcher: 'dispatcher',
  admin: 'admin',
  superadmin: 'admin',
};

function CollapsibleSection({
  title,
  description,
  defaultOpen = true,
  actions,
  open,
  onToggle,
  children,
}: CollapsibleSectionProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);

  useEffect(() => {
    setInternalOpen(defaultOpen);
  }, [defaultOpen]);

  const isControlled = typeof open === 'boolean';
  const isOpen = isControlled ? (open as boolean) : internalOpen;

  const handleToggle = () => {
    const next = !isOpen;
    if (onToggle) {
      onToggle(next);
    }
    if (!isControlled) {
      setInternalOpen(next);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex w-full items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={handleToggle}
          className="flex flex-1 items-center justify-between gap-3 text-left"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900">{title}</p>
            {description && <p className="text-xs text-slate-500">{description}</p>}
          </div>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      {isOpen && <div className="border-t border-slate-100 px-4 py-4">{children}</div>}
    </div>
  );
}

function getViewportTier(): ViewportTier {
  if (typeof window === 'undefined') {
    return 'lg';
  }
  if (window.innerWidth < 640) return 'xs';
  if (window.innerWidth < 1024) return 'md';
  return 'lg';
}

function useViewportTier() {
  const [tier, setTier] = useState<ViewportTier>(() => getViewportTier());

  useEffect(() => {
    const handleResize = () => {
      setTier(getViewportTier());
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return tier;
}

function parseDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === 'number') {
    const asMs = value > 1e12 ? value : value * 1000;
    const date = new Date(asMs);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value === 'string') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}
export function DispatcherIncidentPanel({
  incidentId,
  dispatcher,
  summary,
  onRefreshIncidents,
  onOpenEditModal,
  externalRefreshKey,
  focusActionsKey,
}: DispatcherIncidentPanelProps) {
  const {
    entries,
    loading: feedLoading,
    error: feedError,
    refresh: refreshFeed,
  } = useIncidentFeed(incidentId);
  const {
    techs,
    loading: techLoading,
    error: techError,
    refresh: refreshTechs,
  } = useDispatcherTechs();
  const {
    equipment: clientEquipment,
    loading: equipmentLoading,
    error: equipmentLoadError,
    refresh: refreshEquipment,
  } = useClientEquipment(summary?.clientId ?? null, incidentId);
  const viewportTier = useViewportTier();
  const sectionDefaults = useCallback(
    (tier: ViewportTier) => ({
      conversation: true,
      equipment: tier !== 'xs',
      actions: tier === 'lg',
    }),
    [],
  );
  const [sectionOpen, setSectionOpen] = useState(() => sectionDefaults(viewportTier));
  const defaultSections = useMemo(() => sectionDefaults(viewportTier), [sectionDefaults, viewportTier]);
  const conversationRef = useRef<HTMLDivElement | null>(null);
  const actionsRef = useRef<HTMLDivElement | null>(null);
  const [problems, setProblems] = useState<IncidentProblemRecord[]>([]);
  const [incidentParts, setIncidentParts] = useState<IncidentPartRecord[]>([]);
  const [installedParts, setInstalledParts] = useState<InstalledPartRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [selectedTechId, setSelectedTechId] = useState<string>(summary?.assignedTechId || '');
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [assignMessage, setAssignMessage] = useState<string | null>(null);
  const [creatingEquipment, setCreatingEquipment] = useState(false);
  const [equipmentForm, setEquipmentForm] = useState({
    unitNumber: '',
    vin: '',
    type: '',
    make: '',
    model: '',
    year: '',
    color: '',
    notes: '',
  });
  const [selectedEquipmentId, setSelectedEquipmentId] = useState('');
  const [linkingEquipment, setLinkingEquipment] = useState(false);
  const [equipmentActionError, setEquipmentActionError] = useState<string | null>(null);
  const [equipmentActionMessage, setEquipmentActionMessage] = useState<string | null>(null);
  const showDebugTools = useShowDebugTools();

  const formatEquipmentLabel = useCallback((item: ClientEquipment) => {
    const parts = [item.unitNumber, item.vin, item.make, item.model]
      .map((value) => (value ? String(value).trim() : ''))
      .filter(Boolean);
    if (parts.length) return parts.join(' / ');
    return item.equipmentType || item.type || 'Equipement';
  }, []);
  const formatEquipmentDescriptor = useCallback((item: ClientEquipment) => {
    const typeLabel = item.equipmentType || item.type;
    const mobilityLabel = item.mobility ? item.mobility : null;
    const descriptor = [typeLabel, mobilityLabel].filter(Boolean).join(' / ');
    return descriptor || null;
  }, []);

  const attachedEquipment = useMemo(
    () => clientEquipment.filter((item) => item.attached),
    [clientEquipment],
  );

  const equipmentLabels = useMemo(() => {
    const map = new Map<
      string,
      {
        label: string;
        descriptor: string | null;
        status: string | null | undefined;
      }
    >();
    clientEquipment.forEach((eq) => {
      map.set(eq.id, {
        label: formatEquipmentLabel(eq),
        descriptor: formatEquipmentDescriptor(eq),
        status: eq.status,
      });
    });
    return map;
  }, [clientEquipment, formatEquipmentDescriptor, formatEquipmentLabel]);

  const refreshProblemsAndParts = useCallback(async () => {
    if (!incidentId) {
      setProblems([]);
      setIncidentParts([]);
      return;
    }
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const [problemsRes, partsRes] = await Promise.all([
        fetch(`/api/dispatcher/incidents/${incidentId}/problems`, { cache: 'no-store' }),
        fetch(`/api/dispatcher/incidents/${incidentId}/parts`, { cache: 'no-store' }),
      ]);
      const problemsJson = await problemsRes.json().catch(() => ({}));
      const partsJson = await partsRes.json().catch(() => ({}));
      if (!problemsRes.ok) {
        throw new Error(problemsJson.error || 'Chargement des bris impossible.');
      }
      if (!partsRes.ok) {
        throw new Error(partsJson.error || 'Chargement des pieces impossible.');
      }
      const normalizedProblems: IncidentProblemRecord[] = Array.isArray(problemsJson.problems)
        ? problemsJson.problems.map((item: any) => ({
            id: item.id,
            incidentId: item.incidentId || item.incident_id || incidentId,
            equipmentId: item.equipmentId || item.equipment_id || null,
            typeBris: item.typeBris || item.type_bris || null,
            description: item.description || null,
            createdAt: parseDate(item.createdAt ?? item.created_at),
          }))
        : [];
      const normalizedParts: IncidentPartRecord[] = Array.isArray(partsJson.parts)
        ? partsJson.parts.map((item: any) => ({
            id: item.id,
            incidentId: item.incidentId || item.incident_id || incidentId,
            equipmentId: item.equipmentId || item.equipment_id || null,
            partName: item.partName || item.part_name || 'Piece',
            quantity:
              typeof item.quantity === 'number'
                ? item.quantity
                : item.quantity
                ? Number(item.quantity)
                : 1,
            odometerKm:
              typeof item.odometerKm === 'number'
                ? item.odometerKm
                : item.odometerKm
                ? Number(item.odometerKm)
                : null,
            engineHours:
              typeof item.engineHours === 'number'
                ? item.engineHours
                : item.engineHours
                ? Number(item.engineHours)
                : null,
            usedAt: parseDate(item.usedAt ?? item.used_at),
          }))
        : [];

      setProblems(normalizedProblems);
      setIncidentParts(normalizedParts);
    } catch (err: any) {
      setHistoryError(err?.message || 'Chargement bris/pieces impossible');
    } finally {
      setHistoryLoading(false);
    }
  }, [incidentId]);

  const refreshInstalledParts = useCallback(async () => {
    if (!incidentId) {
      setInstalledParts([]);
      return;
    }
    if (!attachedEquipment.length) {
      setInstalledParts([]);
      return;
    }
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const parts: InstalledPartRecord[] = [];
      for (const eq of attachedEquipment) {
        const res = await fetch(`/api/dispatcher/equipment/${eq.id}`, { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Chargement detail equipement impossible.');
        }
        const labelEntry = equipmentLabels.get(eq.id);
        const eqLabel = labelEntry?.label || formatEquipmentLabel(eq);
        const eqParts = Array.isArray(data.installedParts) ? data.installedParts : [];
        eqParts.forEach((item: any) => {
          parts.push({
            id: item.id,
            equipmentId: eq.id,
            equipmentLabel: eqLabel,
            partName: item.partName || item.part_name || 'Piece',
            quantity:
              typeof item.quantity === 'number'
                ? item.quantity
                : item.quantity
                ? Number(item.quantity)
                : 1,
            odometerKm:
              typeof item.odometerKm === 'number'
                ? item.odometerKm
                : item.odometerKm
                ? Number(item.odometerKm)
                : null,
            engineHours:
              typeof item.engineHours === 'number'
                ? item.engineHours
                : item.engineHours
                ? Number(item.engineHours)
                : null,
            incidentId: item.incidentId || item.incident_id || null,
            installedAt: parseDate(item.installedAt ?? item.installed_at),
          });
        });
      }
      setInstalledParts(parts);
    } catch (err: any) {
      setHistoryError(err?.message || 'Chargement des pieces installees impossible');
    } finally {
      setHistoryLoading(false);
    }
  }, [attachedEquipment, equipmentLabels, formatEquipmentLabel, incidentId]);

  const refreshIncidentResources = useCallback(async () => {
    await refreshProblemsAndParts();
    await refreshInstalledParts();
  }, [refreshInstalledParts, refreshProblemsAndParts]);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      refreshFeed(),
      refreshTechs(),
      refreshEquipment(),
      onRefreshIncidents?.(),
    ]);
    await refreshIncidentResources();
  }, [onRefreshIncidents, refreshEquipment, refreshFeed, refreshIncidentResources, refreshTechs]);

  useEffect(() => {
    setSectionOpen(defaultSections);
  }, [defaultSections, incidentId]);

  useEffect(() => {
    setSelectedTechId(summary?.assignedTechId || '');
  }, [summary?.assignedTechId, incidentId]);

  useEffect(() => {
    setEquipmentActionError(null);
    setEquipmentActionMessage(null);
  }, [incidentId, summary?.clientId]);

  useEffect(() => {
    if (!clientEquipment.length) {
      setSelectedEquipmentId('');
      return;
    }
    if (clientEquipment.some((eq) => eq.id === selectedEquipmentId)) {
      return;
    }
    const fallbackId =
      clientEquipment.find((eq) => !eq.attached)?.id || clientEquipment[0].id;
    setSelectedEquipmentId(fallbackId);
  }, [clientEquipment, incidentId, summary?.clientId, selectedEquipmentId]);

  useEffect(() => {
    refreshProblemsAndParts();
  }, [incidentId, refreshProblemsAndParts]);

  useEffect(() => {
    refreshInstalledParts();
  }, [attachedEquipment, incidentId, refreshInstalledParts]);

  useEffect(() => {
    if (!externalRefreshKey) return;
    refreshAll();
  }, [externalRefreshKey, refreshAll]);

  useEffect(() => {
    if (!focusActionsKey) return;
    setSectionOpen((prev) => ({ ...prev, actions: true }));
    if (actionsRef.current) {
      actionsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusActionsKey]);

  const selectedTechName = useMemo(() => {
    const selectedTech = techs.find((tech) => tech.id === selectedTechId);
    if (selectedTech) {
      return formatTechLabel(selectedTech);
    }
    return summary?.assignedTechName || null;
  }, [techs, selectedTechId, summary?.assignedTechName]);

  const handleReassign = async () => {
    if (!selectedTechId) {
      setAssignError('Selectionne un technicien.');
      setAssignMessage(null);
      return;
    }
    setAssigning(true);
    setAssignError(null);
    setAssignMessage(null);
    try {
      const response = await fetch(`/api/dispatcher/incidents/${incidentId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ techId: selectedTechId }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Action impossible.');
      }

      setAssignMessage('Proposition envoyee au technicien.');
      await Promise.all([
        refreshFeed(),
        onRefreshIncidents?.(),
        refreshTechs(),
      ]);
    } catch (err: any) {
      setAssignError(err.message ?? 'Erreur lors de la proposition.');
    } finally {
      setAssigning(false);
    }
  };

  const handleCreateEquipment = useCallback(async () => {
    if (!summary?.clientId) {
      alert('Client manquant pour creer un equipement.');
      return;
    }
    if (!equipmentForm.unitNumber && !equipmentForm.vin && !equipmentForm.type) {
      alert('Fournis au moins un identifiant (unite, VIN ou type).');
      return;
    }
    setCreatingEquipment(true);
    setEquipmentActionError(null);
    setEquipmentActionMessage(null);
    try {
      const response = await fetch('/api/dispatcher/equipment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: summary.clientId,
          incidentId,
          ...equipmentForm,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Creation equipement impossible');
      }
      setEquipmentForm({
        unitNumber: '',
        vin: '',
        type: '',
        make: '',
        model: '',
        year: '',
        color: '',
        notes: '',
      });
      if (data.equipmentId) {
        setSelectedEquipmentId(data.equipmentId);
      }
      setEquipmentActionMessage(
        incidentId
          ? 'Equipement cree et associe a cet incident.'
          : 'Equipement cree pour le client.',
      );
      await Promise.all([
        refreshEquipment(),
        onRefreshIncidents?.(),
      ]);
    } catch (err: any) {
      setEquipmentActionError(err?.message || 'Erreur creation equipement');
    } finally {
      setCreatingEquipment(false);
    }
  }, [equipmentForm, incidentId, onRefreshIncidents, refreshEquipment, summary?.clientId]);

  const handleAttachEquipment = useCallback(async () => {
    if (!summary?.clientId) {
      setEquipmentActionError('Client requis pour lier un equipement.');
      return;
    }
    if (!selectedEquipmentId) {
      setEquipmentActionError('Selectionne un equipement existant.');
      return;
    }
    const alreadyAttached = clientEquipment.find((eq) => eq.id === selectedEquipmentId)?.attached;
    if (alreadyAttached) {
      setEquipmentActionMessage('Equipement deja associe a cet incident.');
      return;
    }
    setLinkingEquipment(true);
    setEquipmentActionError(null);
    setEquipmentActionMessage(null);
    try {
      const response = await fetch(`/api/dispatcher/incidents/${incidentId}/equipment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ equipmentId: selectedEquipmentId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Association impossible.');
      }
      setEquipmentActionMessage('Equipement associe a cet incident.');
      await Promise.all([
        refreshEquipment(),
        onRefreshIncidents?.(),
      ]);
    } catch (err: any) {
      setEquipmentActionError(err?.message || 'Association impossible.');
    } finally {
      setLinkingEquipment(false);
    }
  }, [
    clientEquipment,
    incidentId,
    onRefreshIncidents,
    refreshEquipment,
    selectedEquipmentId,
    summary?.clientId,
  ]);

  const statusMeta = getStatusMeta(summary?.status || '');

  return (
    <div key={incidentId} className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              Incident #{incidentId.slice(-6)}
            </p>
            <h2 className="text-xl font-semibold text-slate-900">
              {summary?.clientCompany || 'Client inconnu'}
            </h2>
            <p className="text-sm text-slate-600">
              {summary?.problemNature || 'Probleme non precise'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ${statusMeta.bgClass} ${statusMeta.textClass}`}
            >
              {statusMeta.label}
            </span>
            {typeof onOpenEditModal === 'function' && (
              <button
                type="button"
                onClick={onOpenEditModal}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:text-blue-700"
              >
                <PencilLine className="h-3.5 w-3.5" />
                Modifier (modal)
              </button>
            )}
            <button
              type="button"
              onClick={refreshAll}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:text-blue-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Rafraichir tout
            </button>
          </div>
        </div>

        {attachedEquipment.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-700">
            {attachedEquipment.map((item) => (
              <span
                key={item.id}
                className="rounded-full bg-slate-100 px-2 py-1 font-semibold"
              >
                Unit: {formatEquipmentLabel(item)}
                {formatEquipmentDescriptor(item) && (
                  <span className="ml-1 text-[10px] font-normal text-slate-500">
                    ({formatEquipmentDescriptor(item)})
                  </span>
                )}
                {item.status === 'out_of_service' && (
                  <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                    HS
                  </span>
                )}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-3 text-sm">
          <div className="rounded-lg border border-slate-100 p-3">
            <p className="text-xs text-slate-500">Assignation</p>
            <p className="font-medium text-slate-900">
              {summary?.assignedTechName ||
                summary?.assignedTechId ||
                'Aucun technicien'}
            </p>
            {summary?.assignedTechPhone && (
              <p className="text-xs text-slate-500">
                {formatPhone(summary.assignedTechPhone)}
              </p>
            )}
            <p className="text-xs text-slate-500 mt-1">
              Derniere mise a jour {formatDurationSince(summary?.updatedAt)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 p-3">
            <p className="text-xs text-slate-500">Adresse</p>
            <p className="font-medium text-slate-900">
              {summary?.locationAddress || 'Adresse a confirmer'}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 p-3">
            <p className="text-xs text-slate-500">Ouvert depuis</p>
            <p className="font-medium text-slate-900">
              {summary ? formatDurationSince(summary.createdAt) : '-'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Cree le {summary?.createdAt.toLocaleString('fr-CA') || '--'}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">Carte incident</p>
              <p className="text-xs text-slate-500">Infos clés en lecture. Utilise "Éditer" (wizard) pour modifier.</p>
            </div>
            {typeof onOpenEditModal === 'function' && (
              <button
                type="button"
                onClick={onOpenEditModal}
                className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
              >
                <PencilLine className="h-4 w-4" />
                Éditer
              </button>
            )}
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3 text-sm">
            <div className="rounded-lg border border-slate-100 bg-white p-3">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">Client</p>
              <p className="font-semibold text-slate-900">{summary?.clientCompany}</p>
              <p className="text-xs text-slate-600">
                {summary?.clientPhone || '---'} / {summary?.clientEmail || '---'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-white p-3">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">Contact site</p>
              <p className="font-semibold text-slate-900">{summary?.onsiteContactName || 'Non fourni'}</p>
              <p className="text-xs text-slate-600">{formatPhone(summary?.onsiteContactPhone) || '---'}</p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-white p-3">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">Responsable / Facturation</p>
              <p className="font-semibold text-slate-900">{summary?.responsibleName || 'Non fourni'}</p>
              <p className="text-xs text-slate-600">{formatPhone(summary?.responsiblePhone) || '---'}</p>
            </div>
          </div>
        </div>
      </div>

      <CollapsibleSection
        title="Conversation"
        description="Flux + notes partagees"
        defaultOpen={defaultSections.conversation}
        open={sectionOpen.conversation}
        onToggle={(next) => setSectionOpen((prev) => ({ ...prev, conversation: next }))}
      >
        <div ref={conversationRef} className="space-y-3">
          <IncidentConversationCard
            entries={entries}
            loading={feedLoading}
            error={feedError}
            onRefresh={refreshFeed}
            currentUserId={dispatcher.id}
            viewerRole={roleMap[dispatcher.role]}
            incidentInfo={
              summary
                ? {
                    clientCompany: summary.clientCompany ?? 'Client inconnu',
                    locationAddress: summary.locationAddress ?? 'Adresse inconnue',
                    createdAt: summary.createdAt,
                  }
                : undefined
            }
          />
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <IncidentFeedComposer
              incidentId={incidentId}
              authorId={dispatcher.id}
              authorRole={roleMap[dispatcher.role]}
              title="Note dispatcher"
              placeholder="Documenter une decision, une instruction ou un suivi client..."
              onPosted={refreshFeed}
              defaultVisibility={['tech', 'dispatcher', 'admin']}
            />
          </div>
        </div>
      </CollapsibleSection>
      <CollapsibleSection
        title="Parc & equipement"
        description="Associer ou creer une unite pour cet incident"
        defaultOpen={defaultSections.equipment}
        open={sectionOpen.equipment}
        onToggle={(next) => setSectionOpen((prev) => ({ ...prev, equipment: next }))}
        actions={
          attachedEquipment.length > 0
            ? (
              <Link
                href="/dispatcher/equipment"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Details equipement
              </Link>
            )
            : undefined
        }
      >
        <div className="grid gap-3 md:grid-cols-3 text-sm">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-500 font-semibold">Client</p>
            <p className="text-sm font-semibold text-slate-900">{summary?.clientCompany}</p>
            <p className="text-xs text-slate-600">
              {summary?.clientEmail || '-'} / {summary?.clientPhone || '-'}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white space-y-3 p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-700">Equipements client</p>
            </div>
            <select
              value={selectedEquipmentId}
              onChange={(e) => setSelectedEquipmentId(e.target.value)}
              disabled={equipmentLoading || !clientEquipment.length}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50"
            >
              <option value="">
                {equipmentLoading ? 'Chargement...' : 'Choisir un equipement'}
              </option>
              {clientEquipment.map((item) => (
                <option key={item.id} value={item.id}>
                  {formatEquipmentLabel(item)}
                  {formatEquipmentDescriptor(item) ? ` - ${formatEquipmentDescriptor(item)}` : ''}
                  {item.status === 'out_of_service' ? ' - hors service' : ''}
                  {item.attached ? ' (deja associe)' : ''}
                </option>
              ))}
            </select>
            {equipmentLoadError && (
              <p className="text-xs text-red-600">{equipmentLoadError}</p>
            )}
            <div className="flex items-center gap-2">
              <button
                onClick={handleAttachEquipment}
                disabled={equipmentLoading || linkingEquipment || !selectedEquipmentId}
                className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {linkingEquipment ? 'Association...' : "Associer a l'incident"}
              </button>
            </div>
            {equipmentActionMessage && (
              <p className="text-xs text-green-600">{equipmentActionMessage}</p>
            )}
            {equipmentActionError && (
              <p className="text-xs text-red-600">{equipmentActionError}</p>
            )}
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-slate-700">Deja associes</p>
              {attachedEquipment.length ? (
                <div className="flex flex-wrap gap-2">
                  {attachedEquipment.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-700"
                    >
                      {formatEquipmentLabel(item)}
                      {formatEquipmentDescriptor(item) && (
                        <span className="text-[10px] text-slate-500">
                          ({formatEquipmentDescriptor(item)})
                        </span>
                      )}
                      {item.status === 'out_of_service' && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          Hors service
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500">Aucun equipement associe.</p>
              )}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white space-y-2 p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-700">Creer un equipement</p>
              {showDebugTools && <span className="text-[11px] text-purple-600">DevMode</span>}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input
                className="rounded border border-slate-300 px-2 py-1"
                placeholder="No unite"
                value={equipmentForm.unitNumber}
                onChange={(e) => setEquipmentForm((p) => ({ ...p, unitNumber: e.target.value }))}
              />
              <input
                className="rounded border border-slate-300 px-2 py-1"
                placeholder="VIN"
                value={equipmentForm.vin}
                onChange={(e) => setEquipmentForm((p) => ({ ...p, vin: e.target.value }))}
              />
              <input
                className="rounded border border-slate-300 px-2 py-1"
                placeholder="Type (camion, remorque...)"
                value={equipmentForm.type}
                onChange={(e) => setEquipmentForm((p) => ({ ...p, type: e.target.value }))}
              />
              <input
                className="rounded border border-slate-300 px-2 py-1"
                placeholder="Couleur"
                value={equipmentForm.color}
                onChange={(e) => setEquipmentForm((p) => ({ ...p, color: e.target.value }))}
              />
              <input
                className="rounded border border-slate-300 px-2 py-1"
                placeholder="Marque"
                value={equipmentForm.make}
                onChange={(e) => setEquipmentForm((p) => ({ ...p, make: e.target.value }))}
              />
              <input
                className="rounded border border-slate-300 px-2 py-1"
                placeholder="Modele"
                value={equipmentForm.model}
                onChange={(e) => setEquipmentForm((p) => ({ ...p, model: e.target.value }))}
              />
              <input
                className="rounded border border-slate-300 px-2 py-1"
                placeholder="Annee"
                value={equipmentForm.year}
                onChange={(e) => setEquipmentForm((p) => ({ ...p, year: e.target.value }))}
              />
              <input
                className="rounded border border-slate-300 px-2 py-1 col-span-2"
                placeholder="Notes"
                value={equipmentForm.notes}
                onChange={(e) => setEquipmentForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
            <div className="flex justify-end">
              <button
                onClick={handleCreateEquipment}
                disabled={creatingEquipment}
                className="px-3 py-1.5 text-xs rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {creatingEquipment ? 'Creation...' : 'Creer equipement'}
              </button>
            </div>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          {historyError && <p className="text-xs text-red-600">{historyError}</p>}
          <div className="grid gap-3 md:grid-cols-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-700">Bris lies</p>
                {historyLoading && <span className="text-[10px] text-slate-500">Maj...</span>}
              </div>
              {problems.length === 0 ? (
                <p className="text-[11px] text-slate-500">Aucun bris consigne.</p>
              ) : (
                <div className="space-y-1.5">
                  {problems.map((p) => (
                    <div key={p.id} className="rounded border border-slate-100 bg-slate-50 px-2 py-1.5">
                      <p className="text-[12px] font-semibold text-slate-900">{p.typeBris || 'Bris'}</p>
                      {p.description && <p className="text-[11px] text-slate-600">{p.description}</p>}
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                        {p.equipmentId && equipmentLabels.get(p.equipmentId)?.label && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5">
                            {equipmentLabels.get(p.equipmentId)?.label}
                          </span>
                        )}
                        {p.createdAt && <span>{formatDurationSince(p.createdAt)}.</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-700">Pieces consommees</p>
                {historyLoading && <span className="text-[10px] text-slate-500">Maj...</span>}
              </div>
              {incidentParts.length === 0 ? (
                <p className="text-[11px] text-slate-500">Aucune piece consommee.</p>
              ) : (
                <div className="space-y-1.5">
                  {incidentParts.map((part) => (
                    <div key={part.id} className="rounded border border-slate-100 bg-slate-50 px-2 py-1.5">
                      <p className="text-[12px] font-semibold text-slate-900">
                        {part.partName} <span className="font-normal text-slate-600">x{part.quantity}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                        {part.equipmentId && equipmentLabels.get(part.equipmentId)?.label && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5">
                            {equipmentLabels.get(part.equipmentId)?.label}
                          </span>
                        )}
                        {part.usedAt && <span>{formatDurationSince(part.usedAt)}.</span>}
                        {(part.odometerKm || part.engineHours) && (
                          <span>
                            {part.odometerKm ? `km ${part.odometerKm}` : ''}
                            {part.odometerKm && part.engineHours ? ' / ' : ''}
                            {part.engineHours ? `h ${part.engineHours}` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-700">Pieces installees</p>
                {historyLoading && <span className="text-[10px] text-slate-500">Maj...</span>}
              </div>
              {installedParts.length === 0 ? (
                <p className="text-[11px] text-slate-500">Aucune piece installee.</p>
              ) : (
                <div className="space-y-1.5">
                  {installedParts.map((part) => (
                    <div key={part.id} className="rounded border border-slate-100 bg-slate-50 px-2 py-1.5">
                      <p className="text-[12px] font-semibold text-slate-900">
                        {part.partName} <span className="font-normal text-slate-600">x{part.quantity}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">{part.equipmentLabel}</span>
                        {part.installedAt && <span>{formatDurationSince(part.installedAt)}.</span>}
                        {(part.odometerKm || part.engineHours) && (
                          <span>
                            {part.odometerKm ? `km ${part.odometerKm}` : ''}
                            {part.odometerKm && part.engineHours ? ' / ' : ''}
                            {part.engineHours ? `h ${part.engineHours}` : ''}
                          </span>
                        )}
                        {part.incidentId && (
                          <span className="text-slate-600">Incident {part.incidentId.slice(-6)}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </CollapsibleSection>
      <CollapsibleSection
        title="Actions dispatcher"
        description="Affecter un tech ou fermer la fiche en une seule zone"
        defaultOpen={defaultSections.actions}
        open={sectionOpen.actions}
        onToggle={(next) => setSectionOpen((prev) => ({ ...prev, actions: next }))}
        actions={
          <button
            onClick={refreshTechs}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            type="button"
          >
            Actualiser les techs
          </button>
        }
      >
        <div ref={actionsRef} className="grid gap-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">Assignation technicien</p>
              <p className="text-xs text-slate-500">
                Selectionne un tech actif puis confirme pour mettre a jour l'incident.
              </p>
            </div>
            <select
              value={selectedTechId}
              onChange={(event) => setSelectedTechId(event.target.value)}
              disabled={techLoading}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50"
            >
              <option value="">Choisir un technicien</option>
              {techs.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {formatTechLabel(tech)}
                </option>
              ))}
            </select>
            {techError && (
              <p className="text-xs text-red-600">
                {techError}
              </p>
            )}
            {selectedTechName && (
              <p className="text-xs text-slate-500">
                Selection actuelle:{' '}
                <span className="font-semibold text-slate-900">{selectedTechName}</span>
              </p>
            )}
            {assignError && (
              <p className="text-xs text-red-600">
                {assignError}
              </p>
            )}
            {assignMessage && (
              <p className="text-xs text-green-600">
                {assignMessage}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleReassign}
                disabled={assigning || !selectedTechId}
                className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {assigning ? 'Reassignation...' : 'Confirmer la reassignation'}
              </button>
            </div>
          </div>
        </div>
      </CollapsibleSection>
    </div>
  );
}
