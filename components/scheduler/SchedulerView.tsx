'use client';

import { useEffect, useMemo, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import { useBranches } from '@/lib/hooks/useBranches';
import { useStaffShifts, type StaffShiftItem } from '@/lib/hooks/useStaffShifts';
import { useDispatcherTechs } from '@/lib/hooks/useDispatcherTechs';

type ShiftItem = StaffShiftItem;

interface SchedulerViewProps {
  defaultBranchId?: string | null;
  role: 'tech' | 'dispatcher' | 'admin' | 'superadmin';
}

function startOfWeek(base: Date, offsetWeeks = 0) {
  const date = new Date(base);
  date.setHours(0, 0, 0, 0);
  const day = date.getDay();
  const diff = (day + 6) % 7; // Monday as first day
  date.setDate(date.getDate() - diff + offsetWeeks * 7);
  return date;
}

export function SchedulerView({ defaultBranchId, role }: SchedulerViewProps) {
  const { branches, loading: branchesLoading } = useBranches();
  const [branchId, setBranchId] = useState<string | null>(defaultBranchId ?? null);
  const [weekOffset, setWeekOffset] = useState(0);
  const weekRange = useMemo(() => {
    const start = startOfWeek(new Date(), weekOffset);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return { start, end };
  }, [weekOffset]);

  const { shifts, loading, error, refresh } = useStaffShifts({
    branchId,
    from: weekRange.start,
    to: weekRange.end,
  });

  const {
    techs,
  } = useDispatcherTechs();

  useEffect(() => {
    if (!branchId && branches.length > 0) {
      setBranchId(branches[0].id);
    }
  }, [branchId, branches]);

  const filteredTechs = useMemo(() => {
    if (!branchId) return techs;
    return techs.filter((tech) => !tech.branchId || tech.branchId === branchId);
  }, [techs, branchId]);

const calendarEvents = useMemo(() => {
    return shifts.map((shift) => ({
      id: shift.id,
      title: `${shift.userName || shift.userEmail || 'Équipe non assignée'} (${shift.role})`,
      start: shift.startTime,
      end: shift.endTime,
      extendedProps: { shift },
      backgroundColor:
        shift.role === 'dispatcher'
          ? '#f97316'
          : shift.role === 'admin'
          ? '#6366f1'
          : '#0ea5e9',
      borderColor:
        shift.role === 'dispatcher'
          ? '#f97316'
          : shift.role === 'admin'
          ? '#6366f1'
          : '#0ea5e9',
    }));
  }, [shifts]);

  const [createForm, setCreateForm] = useState({
    userId: '',
    role: 'tech',
    shiftType: '',
    startTime: '',
    endTime: '',
    notes: '',
  });
  const [createStatus, setCreateStatus] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedShift, setSelectedShift] = useState<StaffShiftItem | null>(null);
  const [editForm, setEditForm] = useState({
    userId: '',
    role: 'tech',
    shiftType: '',
    startTime: '',
    endTime: '',
    notes: '',
  });
  const [editStatus, setEditStatus] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [splitTime, setSplitTime] = useState('');

  useEffect(() => {
    if (selectedShift) {
      setEditForm({
        userId: selectedShift.userId ?? '',
        role: selectedShift.role,
        shiftType: selectedShift.shiftType ?? '',
        startTime: selectedShift.startTime.slice(0, 16),
        endTime: selectedShift.endTime.slice(0, 16),
        notes: selectedShift.notes ?? '',
      });
      setSplitTime(selectedShift.startTime.slice(0, 16));
    } else {
      setEditForm({ userId: '', role: 'tech', shiftType: '', startTime: '', endTime: '', notes: '' });
      setSplitTime('');
    }
  }, [selectedShift]);

  const handleEventClick = (info: any) => {
    if (!info?.event?.id || !canManage) return;
    const target = shifts.find((shift) => shift.id === info.event.id);
    if (target) {
      setSelectedShift(target);
    }
  };

  const handleCreateShift = async () => {
    if (!branchId) {
      setFormError('Sélectionner une succursale');
      return;
    }
    if (!createForm.startTime || !createForm.endTime) {
      setFormError('Début et fin requis');
      return;
    }
    try {
      setFormError(null);
      setCreateStatus('Création...');
      const response = await fetch('/api/staff-shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branchId,
          userId: createForm.userId || null,
          role: createForm.role,
          shiftType: createForm.shiftType || null,
          startTime: createForm.startTime,
          endTime: createForm.endTime,
          notes: createForm.notes || null,
        }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || 'Création impossible');
      }
      setCreateStatus('Shift créé');
      setCreateForm({ userId: '', role: 'tech', shiftType: '', startTime: '', endTime: '', notes: '' });
      await refresh();
      setTimeout(() => setCreateStatus(null), 2000);
    } catch (err: any) {
      setFormError(err.message ?? 'Erreur création');
      setCreateStatus(null);
    }
  };

  const handleUpdateShift = async () => {
    if (!selectedShift) return;
    if (!editForm.startTime || !editForm.endTime) {
      setEditError('Début/fin requis');
      return;
    }
    try {
      setEditError(null);
      setEditStatus('Sauvegarde...');
      const response = await fetch(`/api/staff-shifts/${selectedShift.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: editForm.userId || null,
          role: editForm.role,
          shiftType: editForm.shiftType || null,
          startTime: editForm.startTime,
          endTime: editForm.endTime,
          notes: editForm.notes || null,
        }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || 'Mise à jour impossible');
      }
      setEditStatus('Sauvegardé');
      await refresh();
      setTimeout(() => setEditStatus(null), 2000);
    } catch (err: any) {
      setEditError(err.message ?? 'Erreur mise à jour');
      setEditStatus(null);
    }
  };

  const handleDeleteShift = async () => {
    if (!selectedShift) return;
    if (typeof window !== 'undefined' && !window.confirm('Supprimer ce shift ?')) {
      return;
    }
    try {
      setEditStatus('Suppression...');
      const response = await fetch(`/api/staff-shifts/${selectedShift.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || 'Suppression impossible');
      }
      setSelectedShift(null);
      setEditStatus(null);
      await refresh();
    } catch (err: any) {
      setEditError(err.message ?? 'Erreur suppression');
      setEditStatus(null);
    }
  };

  const handleSplitShift = async () => {
    if (!selectedShift) return;
    if (!splitTime) {
      setEditError('Indique une heure pour fractionner.');
      return;
    }
    const splitDate = new Date(splitTime);
    const start = new Date(selectedShift.startTime);
    const end = new Date(selectedShift.endTime);
    if (Number.isNaN(splitDate.getTime())) {
      setEditError('Heure invalide.');
      return;
    }
    if (splitDate <= start || splitDate >= end) {
      setEditError('L\'heure doit être comprise entre le début et la fin du shift.');
      return;
    }

    try {
      setEditError(null);
      setEditStatus('Fractionnement...');
      const splitIso = splitDate.toISOString();

      const updateResponse = await fetch(`/api/staff-shifts/${selectedShift.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedShift.userId,
          role: selectedShift.role,
          shiftType: selectedShift.shiftType,
          startTime: selectedShift.startTime,
          endTime: splitIso,
          notes: selectedShift.notes,
        }),
      });
      if (!updateResponse.ok) {
        const payload = await updateResponse.json().catch(() => ({}));
        throw new Error(payload.error || 'Impossible de fractionner (phase 1)');
      }

      const newShiftResponse = await fetch('/api/staff-shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branchId: selectedShift.branchId || branchId,
          userId: selectedShift.userId,
          role: selectedShift.role,
          shiftType: selectedShift.shiftType,
          startTime: splitIso,
          endTime: selectedShift.endTime,
          notes: selectedShift.notes,
        }),
      });
      if (!newShiftResponse.ok) {
        const payload = await newShiftResponse.json().catch(() => ({}));
        throw new Error(payload.error || 'Impossible de fractionner (phase 2)');
      }

      setEditStatus('Shift fractionné');
      await refresh();
      setTimeout(() => setEditStatus(null), 2000);
    } catch (err: any) {
      setEditError(err.message ?? 'Erreur lors du fractionnement');
      setEditStatus(null);
    }
  };

  const branchInfo = useMemo(() => branches.find((b) => b.id === branchId), [branches, branchId]);
  const canManage = role === 'admin' || role === 'superadmin';
  useEffect(() => {
    const existing = document.querySelector('link[data-fc-styles]');
    if (existing) {
      return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://cdn.jsdelivr.net/npm/fullcalendar@6.1.9/index.global.min.css';
    link.setAttribute('data-fc-styles', 'true');
    document.head.appendChild(link);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Succursale</p>
          <select
            value={branchId ?? ''}
            onChange={(event) => setBranchId(event.target.value || null)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
            {branches.length === 0 && <option value="">Aucune succursale</option>}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWeekOffset((prev) => prev - 1)}
            className="rounded-md border border-slate-300 px-3 py-1 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ← Semaine précédente
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((prev) => prev + 1)}
            className="rounded-md border border-slate-300 px-3 py-1 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Semaine suivante →
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Semaine</p>
            <p className="text-sm font-semibold text-slate-900">
              {weekRange.start.toLocaleDateString('fr-CA')} – {weekRange.end.toLocaleDateString('fr-CA')}
            </p>
          </div>
          {branchId && (
            <p className="text-xs text-slate-500">
              Fuseau: {branchInfo?.timezone || 'America/Montreal'}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setWeekOffset(0)}
              className="rounded-md border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cette semaine
            </button>
            <button
              type="button"
              className="rounded-md border border-blue-200 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50"
              onClick={() => refresh()}
            >
              Rafraîchir
            </button>
          </div>
        </div>
      </div>

      {canManage ? (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Créer un shift</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Technicien / rôle</label>
              <select
                value={createForm.userId}
                onChange={(event) => setCreateForm((prev) => ({ ...prev, userId: event.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Équipe non assignée</option>
                {filteredTechs.map((tech) => (
                  <option key={tech.id} value={tech.id}>
                    {tech.name || tech.email} {tech.role === 'superadmin' ? '(super admin)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">Début</label>
                <input
                  type="datetime-local"
                  value={createForm.startTime}
                  onChange={(event) => setCreateForm((prev) => ({ ...prev, startTime: event.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Fin</label>
                <input
                  type="datetime-local"
                  value={createForm.endTime}
                  onChange={(event) => setCreateForm((prev) => ({ ...prev, endTime: event.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">Rôle</label>
                <select
                  value={createForm.role}
                  onChange={(event) => setCreateForm((prev) => ({ ...prev, role: event.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="tech">Tech</option>
                  <option value="dispatcher">Dispatcher</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Type (optionnel)</label>
                <input
                  type="text"
                  value={createForm.shiftType}
                  onChange={(event) => setCreateForm((prev) => ({ ...prev, shiftType: event.target.value }))}
                  placeholder="De garde, Nuit..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Notes</label>
              <textarea
                value={createForm.notes}
                onChange={(event) => setCreateForm((prev) => ({ ...prev, notes: event.target.value }))}
                rows={2}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            {formError && (
              <p className="text-xs text-red-600">{formError}</p>
            )}
            {createStatus && (
              <p className="text-xs text-green-600">{createStatus}</p>
            )}
            <button
              type="button"
              onClick={handleCreateShift}
              className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Ajouter le shift
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Shift sélectionné</h3>
            {selectedShift && (
              <button
                type="button"
                onClick={() => setSelectedShift(null)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Effacer
              </button>
            )}
          </div>
          {selectedShift ? (
            <div className="mt-3 space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Technicien</label>
                <select
                  value={editForm.userId}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, userId: event.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Équipe non assignée</option>
                  {filteredTechs.map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.name || tech.email} {tech.role === 'superadmin' ? '(super admin)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Début</label>
                  <input
                    type="datetime-local"
                    value={editForm.startTime}
                    onChange={(event) => setEditForm((prev) => ({ ...prev, startTime: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Fin</label>
                  <input
                    type="datetime-local"
                    value={editForm.endTime}
                    onChange={(event) => setEditForm((prev) => ({ ...prev, endTime: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Rôle</label>
                  <select
                    value={editForm.role}
                    onChange={(event) => setEditForm((prev) => ({ ...prev, role: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="tech">Tech</option>
                    <option value="dispatcher">Dispatcher</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Type</label>
                  <input
                    type="text"
                    value={editForm.shiftType}
                    onChange={(event) => setEditForm((prev) => ({ ...prev, shiftType: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Notes</label>
                <textarea
                  value={editForm.notes}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, notes: event.target.value }))}
                  rows={2}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              {editError && (
                <p className="text-xs text-red-600">{editError}</p>
              )}
              {editStatus && (
                <p className="text-xs text-green-600">{editStatus}</p>
              )}
              {canManage && (
                <>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Fractionner à</label>
                    <input
                      type="datetime-local"
                      value={splitTime}
                      onChange={(event) => setSplitTime(event.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Le shift sera découpé en deux segments au moment choisi.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleUpdateShift}
                      className="flex-1 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                    >
                      Sauvegarder
                    </button>
                    <button
                      type="button"
                      onClick={handleSplitShift}
                      className="rounded-lg bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-100"
                    >
                      Fractionner
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteShift}
                      className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                    >
                      Supprimer
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Cliquer sur un shift pour le modifier.</p>
          )}
        </div>
      </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm text-sm text-slate-600">
          Les dispatchers disposent d'une vue de lecture seule. Seuls les administrateurs peuvent créer ou modifier des shifts.
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {!branchId ? (
          <div className="text-center text-sm text-slate-500">
            Choisis une succursale pour afficher le calendrier.
          </div>
        ) : (
          <div>
            {loading && (
              <p className="mb-2 text-xs text-slate-500">Mise à jour du calendrier...</p>
            )}
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
              initialView="dayGridMonth"
              height="auto"
              locale="fr-ca"
              events={calendarEvents}
              eventClick={handleEventClick}
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek,listYear',
              }}
              buttonText={{
                today: 'Aujourd\'hui',
                month: 'Mois',
                week: 'Semaine',
                day: 'Jour',
                list: 'Liste',
              }}
              eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
              slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
              eventDisplay="block"
              dayMaxEvents={3}
              selectable={false}
              rerenderDelay={0}
            />
          </div>
        )}
      </div>
    </div>
  );
}
