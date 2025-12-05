'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Map, { Marker, Popup, NavigationControl, type ViewState } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useBranches } from '@/lib/hooks/useBranches';
import { useLiveTechLocations, type LiveTechLocation } from '@/lib/hooks/useLiveTechLocations';

type Role = 'tech' | 'dispatcher' | 'admin' | 'superadmin';

interface LiveMapProps {
  branchId?: string | null;
  role: Role;
}

interface IncidentItem {
  id: string;
  clientCompany: string;
  problemNature: string;
  status: string;
  branchId: string | null;
  branchName?: string | null;
  lat: number | null;
  lng: number | null;
  address?: string | null;
}

interface ServicePointItem {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  branchId: string | null;
  branchName?: string | null;
  radius: number | null;
}

const DEFAULT_CENTER = { lat: 48.071634, lng: -77.382723 };
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

function buildUrl(path: string, params: URLSearchParams) {
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function LiveMap({ branchId, role }: LiveMapProps) {
  const { branches, loading: branchesLoading, error: branchesError } = useBranches();
  const canChangeBranch = role === 'admin' || role === 'superadmin';
  const [focusedBranchId, setFocusedBranchId] = useState<string | null>(branchId ?? null);
  const { locations, loading: techLoading, error: techError } = useLiveTechLocations({ branchId: focusedBranchId });
  const [incidents, setIncidents] = useState<IncidentItem[]>([]);
  const [servicePoints, setServicePoints] = useState<ServicePointItem[]>([]);
  const [incidentError, setIncidentError] = useState<string | null>(null);
  const [servicePointError, setServicePointError] = useState<string | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<IncidentItem | null>(null);
  const [selectedTech, setSelectedTech] = useState<LiveTechLocation | null>(null);
  const [viewState, setViewState] = useState<ViewState>({
    latitude: DEFAULT_CENTER.lat,
    longitude: DEFAULT_CENTER.lng,
    zoom: 5.5,
    bearing: 0,
    pitch: 0,
    padding: { top: 0, bottom: 0, left: 0, right: 0 },
  });
  const lastBranchApplied = useRef<string | null>(null);

  useEffect(() => {
    if (branchId && branchId !== focusedBranchId) {
      setFocusedBranchId(branchId);
    }
  }, [branchId, focusedBranchId]);

  useEffect(() => {
    if (!focusedBranchId && branches.length > 0) {
      setFocusedBranchId(branches[0].id);
    }
  }, [branches, focusedBranchId]);

  useEffect(() => {
    setSelectedIncident(null);
    setSelectedTech(null);
  }, [focusedBranchId]);

  const availableBranches = useMemo(() => {
    if (canChangeBranch) {
      return branches;
    }
    if (branchId) {
      return branches.filter((b) => b.id === branchId);
    }
    if (focusedBranchId) {
      return branches.filter((b) => b.id === focusedBranchId);
    }
    return branches;
  }, [branches, branchId, canChangeBranch, focusedBranchId]);

  useEffect(() => {
    let cancelled = false;

    async function fetchIncidents() {
      try {
        setIncidentError(null);
        const params = new URLSearchParams();
        if (focusedBranchId) {
          params.set('branchId', focusedBranchId);
        }
        const response = await fetch(buildUrl('/api/map/live-incidents', params), {
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!response.ok) {
          throw new Error('Impossible de charger les incidents actifs');
        }
        const data = await response.json();
        if (cancelled) return;
        const sanitized: IncidentItem[] = (data.incidents || []).filter(
          (incident: IncidentItem) =>
            typeof incident.lat === 'number' &&
            typeof incident.lng === 'number' &&
            Number.isFinite(incident.lat) &&
            Number.isFinite(incident.lng),
        );
        setIncidents(sanitized);
      } catch (error: any) {
        if (!cancelled) {
          setIncidents([]);
          setIncidentError(error?.message ?? "Erreur lors du chargement des incidents");
        }
      }
    }

    async function fetchServicePoints() {
      try {
        setServicePointError(null);
        const params = new URLSearchParams();
        if (focusedBranchId) {
          params.set('branchId', focusedBranchId);
        }
        const response = await fetch(buildUrl('/api/map/service-points', params), {
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!response.ok) {
          throw new Error('Impossible de charger les points de service');
        }
        const data = await response.json();
        if (cancelled) return;
        const sanitized: ServicePointItem[] = (data.servicePoints || []).filter(
          (point: ServicePointItem) =>
            typeof point.lat === 'number' &&
            typeof point.lng === 'number' &&
            Number.isFinite(point.lat) &&
            Number.isFinite(point.lng),
        );
        setServicePoints(sanitized);
      } catch (error: any) {
        if (!cancelled) {
          setServicePoints([]);
          setServicePointError(error?.message ?? 'Erreur lors du chargement des points de service');
        }
      }
    }

    fetchIncidents();
    fetchServicePoints();

    return () => {
      cancelled = true;
    };
  }, [focusedBranchId]);

  const branchCenter = useMemo(() => {
    if (servicePoints.length > 0) {
      return { lat: servicePoints[0].lat, lng: servicePoints[0].lng };
    }
    return DEFAULT_CENTER;
  }, [servicePoints]);

  useEffect(() => {
    const branchKey = focusedBranchId ?? '__all__';
    if (lastBranchApplied.current !== branchKey) {
      setViewState((prev) => ({
        ...prev,
        latitude: branchCenter.lat,
        longitude: branchCenter.lng,
      }));
      lastBranchApplied.current = branchKey;
    }
  }, [branchCenter.lat, branchCenter.lng, focusedBranchId]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-red-600">
        Configurez <code>NEXT_PUBLIC_MAPBOX_TOKEN</code> pour activer la carte temps réel.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Succursale</label>
          <select
            value={focusedBranchId ?? ''}
            onChange={(event) => setFocusedBranchId(event.target.value || null)}
            disabled={!canChangeBranch || availableBranches.length <= 1}
            className="mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500"
          >
            {branchesLoading && availableBranches.length === 0 && (
              <option value="">Chargement...</option>
            )}
            {availableBranches.map((branchOption) => (
              <option key={branchOption.id} value={branchOption.id}>
                {branchOption.name}
              </option>
            ))}
          </select>
          {!branchesLoading && availableBranches.length === 0 && (
            <p className="mt-1 text-xs text-amber-600">Aucune succursale accessible.</p>
          )}
          {branchesError && (
            <p className="mt-1 text-xs text-red-600">
              Erreur chargement succursales&nbsp;: {branchesError}
            </p>
          )}
        </div>
        <div className="flex flex-col text-xs text-slate-500">
          <span>{techLoading ? 'Chargement positions…' : `${locations.length} tech(s) en service`}</span>
          {techError && <span className="text-red-600">{techError}</span>}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <div className="flex flex-wrap gap-6">
          <div>
            <span className="font-semibold text-slate-800">Incidents actifs</span>
            <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
              {incidents.length}
            </span>
          </div>
          <div>
            <span className="font-semibold text-slate-800">Points de service</span>
            <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
              {servicePoints.length}
            </span>
          </div>
        </div>
      </div>

      <div className="relative h-[600px] overflow-hidden rounded-xl border border-slate-200">
        <Map
          mapboxAccessToken={MAPBOX_TOKEN}
          {...viewState}
          onMove={(event) => setViewState(event.viewState)}
          mapStyle="mapbox://styles/mapbox/streets-v12"
          style={{ width: '100%', height: '100%' }}
        >
          <NavigationControl position="top-left" />

          <div className="absolute left-3 top-3 z-10 rounded-lg bg-white/90 px-3 py-2 text-xs text-slate-600 shadow">
            <div className="flex items-center gap-2">
              <span role="img" aria-label="Technicien">
                👷
              </span>
              Tech en service
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span role="img" aria-label="Incident">
                📍
              </span>
              Incident actif
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span role="img" aria-label="Point de service">
                🏢
              </span>
              Point de service MAD
            </div>
          </div>

          {servicePoints.map((point) => (
            <Marker key={point.id} latitude={point.lat} longitude={point.lng} anchor="bottom">
              <div className="text-xl" title={`${point.name}\n${point.address}`}>
                🏢
              </div>
            </Marker>
          ))}

          {incidents.map((incident) => (
            <Marker
              key={incident.id}
              latitude={incident.lat!}
              longitude={incident.lng!}
              anchor="bottom"
            >
              <button
                type="button"
                className="text-2xl leading-none text-red-600 drop-shadow"
                onClick={() => {
                  setSelectedIncident(incident);
                  setSelectedTech(null);
                }}
              >
                📍
              </button>
            </Marker>
          ))}

          {locations
            .filter((loc) => typeof loc.lat === 'number' && typeof loc.lng === 'number')
            .map((loc, index) => (
              <Marker 
                key={`tech-${loc.techId}-${index}-${loc.lastUpdate}`} 
                latitude={loc.lat} 
                longitude={loc.lng} 
                anchor="bottom"
              >
                <button
                  type="button"
                  className="text-2xl leading-none text-blue-600 drop-shadow"
                  onClick={() => {
                    setSelectedTech(loc);
                    setSelectedIncident(null);
                  }}
                >
                  👷
                </button>
              </Marker>
            ))}

          {selectedIncident && selectedIncident.lat && selectedIncident.lng && (
            <Popup
              latitude={selectedIncident.lat}
              longitude={selectedIncident.lng}
              onClose={() => setSelectedIncident(null)}
              closeOnClick={false}
              anchor="top"
            >
              <div className="space-y-1 text-sm">
                <h4 className="font-semibold text-slate-900">{selectedIncident.clientCompany}</h4>
                <p className="text-slate-600">{selectedIncident.problemNature}</p>
                {selectedIncident.address && (
                  <p className="text-xs text-slate-500">{selectedIncident.address}</p>
                )}
                <div className="text-xs uppercase text-slate-500">
                  {selectedIncident.status}
                  {selectedIncident.branchName && ` · ${selectedIncident.branchName}`}
                </div>
              </div>
            </Popup>
          )}

          {selectedTech && selectedTech.lat && selectedTech.lng && (
            <Popup
              latitude={selectedTech.lat}
              longitude={selectedTech.lng}
              onClose={() => setSelectedTech(null)}
              closeOnClick={false}
              anchor="top"
            >
              <div className="space-y-1 text-sm">
                <h4 className="font-semibold text-slate-900">{selectedTech.name}</h4>
                <p className="text-xs text-slate-500 capitalize">{selectedTech.role}</p>
                {selectedTech.branchName && (
                  <p className="text-xs text-slate-500">{selectedTech.branchName}</p>
                )}
                {selectedTech.lastUpdate && (
                  <p className="text-xs text-slate-500">
                    Maj&nbsp;: {new Date(selectedTech.lastUpdate).toLocaleString('fr-CA')}
                  </p>
                )}
                {selectedTech.shiftStart && selectedTech.shiftEnd && (
                  <div className="text-xs text-slate-600">
                    Quart:{' '}
                    {new Date(selectedTech.shiftStart).toLocaleTimeString('fr-CA', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {' — '}
                    {new Date(selectedTech.shiftEnd).toLocaleTimeString('fr-CA', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                )}
              </div>
            </Popup>
          )}
        </Map>
      </div>

      {(incidentError || servicePointError) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {incidentError && <p>Incidents&nbsp;: {incidentError}</p>}
          {servicePointError && <p>Points de service&nbsp;: {servicePointError}</p>}
        </div>
      )}
    </div>
  );
}
