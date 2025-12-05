/**
 * CreateIncidentModal v2
 * 
 * Refonte 2025-11-20:
 * - Aucun champ required pendant saisie
 * - Breadcrumb 100% cliquable
 * - Types multiples de bris
 * - Mapbox auto-geocoding
 * - GPS smart link pour chauffeur
 * - Validation intelligente au publish seulement
 */

'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { nanoid } from 'nanoid';
import { useShowDebugTools } from '@/lib/contexts/DevModeContext';
import { AddressAutocomplete } from './AddressAutocomplete';
import { DEFAULT_BILLING_RATES } from '@/lib/types/billing';
import { useDispatcherTechs } from '@/lib/hooks/useDispatcherTechs';
import { useRouter } from 'next/navigation';

type StepKey =
  | 'client'
  | 'contacts'
  | 'location'
  | 'equipment'
  | 'problems'
  | 'attribution'
  | 'deposit'
  | 'billing';

const STEP_ORDER: Array<{ id: StepKey; label: string; description: string }> = [
  { id: 'client', label: 'Entreprise', description: 'Identit� du client' },
  { id: 'contacts', label: 'Contacts', description: 'Qui joindre' },
  { id: 'location', label: 'Localisation', description: 'Adresse ou GPS' },
  { id: 'equipment', label: 'Equipement', description: 'Unit� / VIN / Type' },
  { id: 'problems', label: 'Types de Bris', description: 'Nature du probl�me' },
  { id: 'attribution', label: 'Attribution', description: 'Choix du technicien' },
  { id: 'deposit', label: 'D�p�t', description: 'D�p�t requis' },
  { id: 'billing', label: 'Facturation', description: 'Validation et envoi' },
];

const HIGH_DEPOSIT_THRESHOLD_CENTS = 250000;

interface CreateIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (incidentId: string) => void;
  onUpdated?: (incidentId: string) => void;
  mode?: 'create' | 'edit';
  editIncidentId?: string | null;
  initialData?: Partial<IncidentForm> | null;
  currentUserRole?: 'tech' | 'dispatcher' | 'admin' | 'superadmin' | 'accounting';
  techMode?: {
    enabled: boolean;
    techId: string;
    techName: string;
  };
}

interface GPSData {
  lat: number;
  lng: number;
  source: 'mapbox' | 'manual' | 'driver-link';
  confidence?: number;
}

interface IncidentForm {
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  callerName: string;
  callerPhone: string;
  onsiteName: string;
  onsitePhone: string;
  onsiteSameAsCaller: boolean;
  responsibleName: string;
  responsiblePhone: string;
  responsibleSameAsCaller: boolean;
  equipmentUnitNumber: string;
  equipmentVin: string;
  equipmentType: string;
  equipmentTypeId: string;
  equipmentMobility: 'mobile' | 'fixed';
  equipmentMake: string;
  equipmentModel: string;
  equipmentYear: string;
  equipmentColor: string;
  equipmentNotes: string;
  locationAddress: string;
  locationGPS: GPSData | null;
  problemTypes: string[];
  problemDescription: string;
  billingMethod: 'email' | 'sms' | 'portal' | 'other' | 'both' | '';
  billingEmail: string;
  billingSMS: string;
  assignedTechId: string;
  depositRequired: boolean;
  depositStatus: 'pending' | 'received' | 'waived';
  requiresAdminApproval: boolean;
  estimatedDepositCents: number;
  nearestServicePointId: string | null;
}

interface ProblemCatalogItem {
  id: string;
  type_bris: string;
  description: string;
  temps_h: number;
  bom: string[];
  priorite: number | null;
}

// Helpers for fuzzy, accent-insensitive search in the catalogue
function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = new Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] = Math.min(
        dp[j] + 1, // deletion
        dp[j - 1] + 1, // insertion
        prev + (a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1), // substitution
      );
      prev = temp;
    }
  }
  return dp[n];
}

function scoreProblemMatch(item: ProblemCatalogItem, query: string): number | null {
  const q = normalizeText(query);
  if (!q) return 0;
  const candidates = [item.type_bris, item.description].map(normalizeText);

  // Exact or contains -> best score
  if (candidates.some((c) => c.includes(q))) {
    return 0;
  }

  const distance = Math.min(...candidates.map((c) => levenshteinDistance(c, q)));
  const threshold = Math.max(1, Math.ceil(q.length * 0.35)); // tolerate ~35% typos
  return distance <= threshold ? distance : null;
}

function ProblemCatalogList({
  items,
  query,
  onSelect,
}: {
  items: ProblemCatalogItem[];
  query: string;
  onSelect: (typeBris: string) => void;
}) {
  const scored = useMemo(() => {
    return items
      .map((item) => {
        const score = scoreProblemMatch(item, query);
        return { item, score };
      })
      .filter((entry) => entry.score !== null)
      .sort((a, b) => {
        const scoreA = a.score ?? 0;
        const scoreB = b.score ?? 0;
        if (scoreA !== scoreB) return scoreA - scoreB;
        return a.item.type_bris.localeCompare(b.item.type_bris);
      });
  }, [items, query]);

  const hasQuery = normalizeText(query).length > 0;

  return (
    <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-200">
      {scored.length === 0 && hasQuery && (
        <div className="px-3 py-2 text-sm text-slate-500">
          Aucun bris ne correspond. Essayez une autre orthographe.
        </div>
      )}
      {(hasQuery ? scored : items.map((item) => ({ item, score: 0 }))).map(({ item }) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelect(item.type_bris)}
          className="w-full text-left px-3 py-2 hover:bg-slate-50"
        >
          <div className="text-sm font-semibold text-slate-900">{item.type_bris}</div>
          <div className="text-xs text-slate-600">{item.description}</div>
          <div className="text-[11px] text-slate-500">Temps moyen: {item.temps_h} h</div>
        </button>
      ))}
    </div>
  );
}

const initialForm: IncidentForm = {
  companyName: '',
  companyPhone: '',
  companyEmail: '',
  callerName: '',
  callerPhone: '',
  onsiteName: '',
  onsitePhone: '',
  onsiteSameAsCaller: true,
  responsibleName: '',
  responsiblePhone: '',
  responsibleSameAsCaller: true,
  equipmentUnitNumber: '',
  equipmentVin: '',
  equipmentType: '',
  equipmentTypeId: '',
  equipmentMobility: 'mobile',
  equipmentMake: '',
  equipmentModel: '',
  equipmentYear: '',
  equipmentColor: '',
  equipmentNotes: '',
  locationAddress: '',
  locationGPS: null,
  problemTypes: [''],
  problemDescription: '',
  billingMethod: '',
  billingEmail: '',
  billingSMS: '',
  assignedTechId: '',
  depositRequired: true,
  depositStatus: 'pending',
  requiresAdminApproval: false,
  estimatedDepositCents: 2500,
  nearestServicePointId: null,
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForPublish(form: IncidentForm): { critical: string[]; optional: string[] } {
  const critical: string[] = [];
  const optional: string[] = [];

  if (!form.companyName.trim()) critical.push('Nom de l\'entreprise (ou particulier)');
  if (!form.callerName.trim()) critical.push('Nom de l\'appelant');
  if (!form.callerPhone.trim()) critical.push('Téléphone de l\'appelant');

  const hasAddress = form.locationAddress.trim().length > 0;
  const hasGPS = form.locationGPS !== null;
  if (!hasAddress && !hasGPS) critical.push('Localisation (adresse ou GPS)');

  const validTypes = form.problemTypes.filter(t => t.trim().length > 0);
  if (validTypes.length === 0) critical.push('Au moins un type de bris');

  if (!form.billingMethod) {
    critical.push('Moyen de facturation');
  } else if (form.billingMethod === 'email' && !form.billingEmail.trim()) {
    critical.push('Email pour facturation');
  } else if (form.billingMethod === 'sms' && !form.billingSMS.trim()) {
    critical.push('SMS pour facturation');
  } else if (form.billingMethod === 'both' && (!form.billingEmail.trim() || !form.billingSMS.trim())) {
    critical.push('Email et SMS pour facturation');
  }

  if (!form.companyEmail.trim()) optional.push('Email entreprise');
  if (!form.onsiteSameAsCaller && !form.onsiteName.trim()) optional.push('Contact sur place');
  if (form.estimatedDepositCents > HIGH_DEPOSIT_THRESHOLD_CENTS && form.depositStatus !== 'received') {
    optional.push('Depot > 2500$ non encaisse : approbation admin requise');
  }

  return { critical, optional };
}

// Debounce helper
function debounce<T extends (...args: any[]) => any>(func: T, wait: number): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

  // Format téléphone automatiquement (XXX-XXX-XXXX)
  function formatPhoneNumber(value: string): string {
    // Retirer tout sauf les chiffres
    const numbers = value.replace(/\D/g, '');
    
    // Limiter à 10 chiffres
    const limited = numbers.slice(0, 10);
    
    // Formatter XXX-XXX-XXXX
    if (limited.length <= 3) {
      return limited;
    } else if (limited.length <= 6) {
      return `${limited.slice(0, 3)}-${limited.slice(3)}`;
    } else {
      return `${limited.slice(0, 3)}-${limited.slice(3, 6)}-${limited.slice(6)}`;
    }
  }

  function normalizeBillingMethodValue(
    value: IncidentForm['billingMethod'],
  ): 'email' | 'sms' | 'portal' | 'other' | '' {
    if (value === 'email' || value === 'sms' || value === 'portal' || value === 'other') {
      return value;
    }
    if (value === 'both') {
      return 'email';
    }
    return '';
  }

interface ServicePoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  branchId?: string | null;
}

function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatCurrency(cents: number): string {
  const dollars = cents / 100;
  return `$${dollars.toFixed(2)}`;
}

function estimateDepositCents(distanceKm?: number | null, estimatedHours?: number | null): number {
  const km = distanceKm ?? 10;
  const laborHours = estimatedHours && estimatedHours > 0 ? estimatedHours : 1.5;
  const rates = DEFAULT_BILLING_RATES;
  const travelCents = Math.round(km * rates.kmRate);
  const laborCents = Math.round(laborHours * rates.laborRatePerHour);
  const shopCents = Math.round((laborCents + travelCents) * 0.03);
  const taxable = laborCents + travelCents + shopCents;
  const tps = Math.round((taxable * rates.tpsPercent) / 100);
  const tvq = Math.round((taxable * rates.tvqPercent) / 100);
  const totalCents = taxable + tps + tvq;
  const buffered = Math.round(totalCents * 1.2);
  const rounded = Math.ceil(buffered / 2500) * 2500; // round up to $25 increments
  return Math.max(rounded, 2500);
}

export function CreateIncidentModal({
  isOpen,
  onClose,
  onCreated,
  onUpdated,
  mode = 'create',
  editIncidentId = null,
  initialData = null,
  currentUserRole = 'dispatcher',
  techMode,
}: CreateIncidentModalProps) {
  const showDebugTools = useShowDebugTools();
  const isEdit = mode === 'edit' && !!editIncidentId;
  const canEditDeposit =
    currentUserRole === 'admin' || currentUserRole === 'superadmin' || currentUserRole === 'accounting';
  const [stepIndex, setStepIndex] = useState(0);
  const [form, setForm] = useState<IncidentForm>(initialForm);
  const [editBaseline, setEditBaseline] = useState<IncidentForm | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [gpsLinkSent, setGpsLinkSent] = useState(false);
  const [gpsLinkToken, setGpsLinkToken] = useState<string | null>(null);
  
  // Tech mode: auto-attribution
  const [autoAssign, setAutoAssign] = useState(techMode?.enabled ?? false);
  const [availableTechs, setAvailableTechs] = useState<Array<{id: string; name: string; branchId?: string | null}>>([]);
  const [servicePoints, setServicePoints] = useState<ServicePoint[]>([]);
  const [servicePointError, setServicePointError] = useState<string | null>(null);
  const [nearestServicePoint, setNearestServicePoint] = useState<ServicePoint | null>(null);
  const [equipmentTypes, setEquipmentTypes] = useState<Array<{ id: string; name: string; mobility: 'mobile' | 'fixed'; active?: boolean }>>([]);
  const [equipmentTypesLoading, setEquipmentTypesLoading] = useState(false);
  const [equipmentTypesError, setEquipmentTypesError] = useState<string | null>(null);
  const [problemCatalogItems, setProblemCatalogItems] = useState<ProblemCatalogItem[]>([]);
  const [problemSearch, setProblemSearch] = useState('');
  const [addingProblem, setAddingProblem] = useState(false);
  const [newProblem, setNewProblem] = useState<{ type_bris: string; description: string; temps_h: number }>({
    type_bris: '',
    description: '',
    temps_h: 1,
  });
  const router = useRouter();
  const {
    techs: dispatcherTechs,
    loading: techsLoading,
    error: techsError,
    refresh: refreshDispatcherTechs,
  } = useDispatcherTechs();

  const activeStep = STEP_ORDER[stepIndex]?.id ?? 'client';
  const selectedEquipmentType = useMemo(
    () => equipmentTypes.find((type) => type.id === form.equipmentTypeId) || null,
    [equipmentTypes, form.equipmentTypeId],
  );

  // Reset on close / prefill on edit
  useEffect(() => {
    if (!isOpen) {
      setForm(techMode?.enabled ? { ...initialForm, assignedTechId: techMode.techId } : initialForm);
      setEditBaseline(null);
      setStepIndex(0);
      setServerError(null);
      setGeoStatus(null);
      setGeoLoading(false);
      setGpsLinkSent(false);
      setGpsLinkToken(null);
      setAutoAssign(techMode?.enabled ?? false);
      setAvailableTechs([]);
      setServicePoints([]);
      setServicePointError(null);
      setNearestServicePoint(null);
      setProblemSearch('');
      setAddingProblem(false);
      setNewProblem({ type_bris: '', description: '', temps_h: 1 });
      setCancelReason('');
      setCancelError(null);
      setCancelling(false);
      return;
    }

    if (isEdit && initialData) {
      const merged = { ...initialForm, ...initialData };
      setForm(merged as IncidentForm);
      setEditBaseline(merged as IncidentForm);
      setStepIndex(0);
      setServerError(null);
      setCancelReason('');
      setCancelError(null);
      setCancelling(false);
      return;
    }

    setForm(techMode?.enabled ? { ...initialForm, assignedTechId: techMode.techId } : initialForm);
    setEditBaseline(null);
    setStepIndex(0);
    setServerError(null);
  }, [isEdit, initialData, isOpen, techMode]);

  // Sync available techs from dispatcher API (shows real DB techs)
  useEffect(() => {
    if (!isOpen) return;
    const normalized = (dispatcherTechs || [])
      .filter((tech) => tech.active !== false) // hide inactive
      .map((tech) => ({
        id: tech.id,
        name: tech.name || tech.email || tech.id,
        branchId: tech.branchId ?? null,
      }));
    setAvailableTechs(normalized);
  }, [dispatcherTechs, isOpen]);

  // Fetch service points for distance/depot estimation
  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/dispatcher/service-points')
      .then((res) => res.json())
      .then((data) => {
        const points = (data.servicePoints || []).map((point: any) => ({
          id: point.id,
          name: point.name,
          lat: Number(point.lat),
          lng: Number(point.lng),
          branchId: point.branchId ?? point.branch_id ?? null,
        }));
        setServicePoints(points);
        setServicePointError(null);
      })
      .catch((err) => {
        console.error(err);
        setServicePointError('Impossible de charger les points de service');
    });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const loadTypes = async () => {
      setEquipmentTypesLoading(true);
      setEquipmentTypesError(null);
      try {
        const res = await fetch('/api/dispatcher/equipment-types', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        setEquipmentTypes(Array.isArray(data.types) ? data.types : []);
      } catch (err: any) {
        setEquipmentTypes([]);
        setEquipmentTypesError(err?.message || 'Impossible de charger les types');
      } finally {
        setEquipmentTypesLoading(false);
      }
    };
    loadTypes();
  }, [isOpen]);

  // Fetch problem catalog
  useEffect(() => {
    if (!isOpen) return;
    const loadCatalog = async () => {
      try {
        const res = await fetch('/api/problem-catalog');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        const data = text ? JSON.parse(text) : { problems: [] };
        setProblemCatalogItems(data.problems || []);
      } catch (err) {
        console.error('Problem catalog fetch failed', err);
        setProblemCatalogItems([]);
      }
    };
    loadCatalog();
  }, [isOpen]);

  // Determine nearest service point based on GPS
  useEffect(() => {
    if (form.locationGPS && servicePoints.length > 0) {
      let nearest: ServicePoint | null = null;
      let minDistance = Number.MAX_VALUE;
      for (const point of servicePoints) {
        const distance = haversineDistanceKm(
          form.locationGPS.lat,
          form.locationGPS.lng,
          point.lat,
          point.lng
        );
        if (distance < minDistance) {
          minDistance = distance;
          nearest = point;
        }
      }
      setNearestServicePoint(nearest);
      setForm((prev) => ({ ...prev, nearestServicePointId: nearest?.id || null }));
    } else {
      setNearestServicePoint(null);
      setForm((prev) => ({ ...prev, nearestServicePointId: null }));
    }
  }, [form.locationGPS, servicePoints]);

  // Auto-select tech based on GPS / service point if none chosen
  useEffect(() => {
    if (autoAssign && techMode?.enabled) {
      setForm((prev) => ({ ...prev, assignedTechId: techMode.techId }));
      return;
    }
    if (form.assignedTechId) return;
    if (nearestServicePoint) {
      const candidate = availableTechs.find(
        (tech) => tech.branchId && tech.branchId === nearestServicePoint.branchId
      );
      if (candidate) {
        setForm((prev) => ({ ...prev, assignedTechId: candidate.id }));
        return;
      }
    }
    if (availableTechs.length > 0) {
      setForm((prev) => ({ ...prev, assignedTechId: availableTechs[0].id }));
    }
  }, [autoAssign, techMode, availableTechs, form.assignedTechId, nearestServicePoint]);

  // Estimate deposit based on distance
  useEffect(() => {
    // Heures estimées basées sur les bris sélectionnés (somme temps_h)
    const selectedHours = form.problemTypes
      .map((type) => problemCatalogItems.find((item) => item.type_bris === type)?.temps_h || 0)
      .reduce((a, b) => a + b, 0);
    const laborHours = selectedHours > 0 ? selectedHours : 1.5;

    const distanceKm =
      form.locationGPS && nearestServicePoint
        ? haversineDistanceKm(
            form.locationGPS.lat,
            form.locationGPS.lng,
            nearestServicePoint.lat,
            nearestServicePoint.lng
          )
        : null;
    const estimate = estimateDepositCents(distanceKm, laborHours);
    setForm((prev) => ({ ...prev, estimatedDepositCents: estimate }));
  }, [form.locationGPS, nearestServicePoint, form.problemTypes, problemCatalogItems]);

  // High deposit guard: flag admin approval when estimate > $2,500 and deposit non reçu
  useEffect(() => {
    const shouldFlagAdmin =
      form.estimatedDepositCents > HIGH_DEPOSIT_THRESHOLD_CENTS && form.depositStatus !== 'received';

    setForm((prev) => {
      if (
        prev.requiresAdminApproval === shouldFlagAdmin &&
        (!shouldFlagAdmin || prev.depositRequired)
      ) {
        return prev;
      }
      return {
        ...prev,
        requiresAdminApproval: shouldFlagAdmin,
        depositRequired: shouldFlagAdmin ? true : prev.depositRequired,
      };
    });
  }, [form.depositStatus, form.estimatedDepositCents]);

  // Auto-copy caller to onsite if checkbox
  useEffect(() => {
    if (form.onsiteSameAsCaller) {
      setForm(prev => ({
        ...prev,
        onsiteName: form.callerName,
        onsitePhone: form.callerPhone,
      }));
    }
  }, [form.onsiteSameAsCaller, form.callerName, form.callerPhone]);

  // Auto-copy caller to responsible if checkbox
  useEffect(() => {
    if (form.responsibleSameAsCaller) {
      setForm(prev => ({
        ...prev,
        responsibleName: form.callerName,
        responsiblePhone: form.callerPhone,
      }));
    }
  }, [form.responsibleSameAsCaller, form.callerName, form.callerPhone]);

  // Mapbox Geocoding Auto
  const geocodeAddress = useCallback(
    debounce(async (address: string) => {
      if (!address || address.length < 5) {
        setGeoStatus(null);
        return;
      }

      setGeoLoading(true);
      setGeoStatus('🔍 Recherche GPS...');

      try {
        const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
        if (!token) {
          console.warn('Mapbox token missing; skipping geocoding');
          setGeoStatus('Geocoding indisponible (token manquant)');
          setGeoLoading(false);
          return;
        }
        
        // Détecter les codes d'état USA dans l'adresse
        // Note: Exclure "QC" (Québec) qui pourrait être confondu avec d'autres codes
        const canadianProvinceCodes = /\b(QC|ON|BC|AB|MB|SK|NS|NB|NL|PE|NT|YT|NU)\b/i;
        const usaStateCodes = /\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\b/i;
        
        // USA seulement si code USA présent ET pas de code province canadienne
        const hasCanadianCode = canadianProvinceCodes.test(address);
        const hasUSACode = usaStateCodes.test(address);
        const isUSA = hasUSACode && !hasCanadianCode;
        
        // Construire URL avec ou sans restriction de pays
        // Si adresse USA détectée, ne pas restreindre au Canada
        const params = new URLSearchParams({
          access_token: token,
          proximity: '-79.0219,48.2426', // Priorise Abitibi
          types: 'address,place',
        });
        
        // Restreindre au Canada seulement si pas d'indicateur USA
        if (!isUSA) {
          params.set('country', 'CA');
        }
        
        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?${params}`
        );

        const data = await response.json();

        if (data.features && data.features.length > 0) {
          const [lng, lat] = data.features[0].center;
          
          console.log('🗺️ Mapbox Geocoding:', {
            address,
            result: data.features[0],
            coordinates: { lat, lng },
          });

          // Mettre à jour les coordonnées GPS
          setForm(prev => ({
            ...prev,
            locationGPS: { lat, lng, source: 'mapbox' }
          }));
          setGeoStatus('✓ GPS trouvé automatiquement');
        } else {
          console.warn('⚠️ Aucun résultat Mapbox pour:', address);
          setGeoStatus('⚠️ Adresse non trouvée, GPS manuel requis');
        }
      } catch (error) {
        console.error('Geocoding error:', error);
        setGeoStatus('❌ Erreur geocoding');
      } finally {
        setGeoLoading(false);
      }
    }, 800),
    []
  );

  // Trigger geocoding when address changes
  useEffect(() => {
    geocodeAddress(form.locationAddress);
  }, [form.locationAddress, geocodeAddress]);

  const handleChange = <K extends keyof IncidentForm>(
    field: K,
    value: IncidentForm[K],
  ) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setServerError(null);
  };

  // Handler spécial pour téléphones avec formatage automatique
  const handlePhoneChange = (field: keyof IncidentForm, value: string) => {
    const formatted = formatPhoneNumber(value);
    setForm(prev => ({ ...prev, [field]: formatted }));
    setServerError(null);
  };

  // Breadcrumb navigation (libre)
  const handleStepClick = (index: number) => {
    setStepIndex(index);
  };

  const handleNext = () => {
    setStepIndex(prev => Math.min(prev + 1, STEP_ORDER.length - 1));
  };

  const handlePrev = () => {
    setStepIndex(prev => Math.max(prev - 1, 0));
  };

  // Problem types management
  const addProblemType = () => {
    setForm(prev => ({
      ...prev,
      problemTypes: [...prev.problemTypes, '']
    }));
  };

  const updateProblemType = (index: number, value: string) => {
    setForm(prev => ({
      ...prev,
      problemTypes: prev.problemTypes.map((t, i) => i === index ? value : t)
    }));
  };

  const removeProblemType = (index: number) => {
    if (form.problemTypes.length <= 1) return;
    setForm(prev => ({
      ...prev,
      problemTypes: prev.problemTypes.filter((_, i) => i !== index)
    }));
  };

  // GPS Link
  const sendGPSLink = async () => {
    const phone = form.callerPhone || form.onsitePhone;
    if (!phone) {
      alert('Entrez un numéro de téléphone d\'abord');
      return;
    }

    const token = nanoid();
    const link = `${window.location.origin}/gps/${token}`;

    setGpsLinkToken(token);
    
    // TODO: Envoyer SMS (Twilio)
    // Pour l'instant: copier lien
    await navigator.clipboard.writeText(link);
    alert(`📋 Lien copié!\n\nEnvoyez ce lien au chauffeur:\n${link}`);
    setGpsLinkSent(true);

    // Poll for GPS update
    // TODO: WebSocket ou polling pour détecter quand chauffeur partage position
  };

  // Validation au publish
  const validation = useMemo(() => validateForPublish(form), [form]);
  const canPublish = validation.critical.length === 0;

  const handleDebugPrefill = () => {
    const catalogTypes = problemCatalogItems.slice(0, 2).map((p) => p.type_bris);
    const fallbackTypes = ['Alternateur', 'Batterie'];
    const prefilledProblems = catalogTypes.length ? catalogTypes : fallbackTypes;

    setForm({
      companyName: 'Transport Demo Inc.',
      companyPhone: '514-555-1234',
      companyEmail: 'ops@demo.inc',
      callerName: 'Jean Tremblay',
      callerPhone: '418-555-9876',
      onsiteName: 'Claude Lemieux',
      onsitePhone: '418-555-1111',
      onsiteSameAsCaller: false,
      responsibleName: 'Sophie Mercier',
      responsiblePhone: '418-555-2222',
      responsibleSameAsCaller: false,
      equipmentUnitNumber: 'Unit-401',
      equipmentVin: '1FT8W3BT1LED12345',
      equipmentType: 'Camion classe 8',
      equipmentTypeId: '',
      equipmentMobility: 'mobile',
      equipmentMake: 'Ford',
      equipmentModel: 'F-350',
      equipmentYear: '2022',
      equipmentColor: 'Blanc',
      equipmentNotes: 'Flotte nordique',
      locationAddress: '1000 Boul Rene-Levesque O, Montreal, QC H3B 4W5',
      locationGPS: {
        lat: 45.5017,
        lng: -73.5673,
        source: 'manual',
      },
      problemTypes: prefilledProblems,
      problemDescription: 'Camion ne démarre pas, alternateur suspect, batterie faible',
      billingMethod: 'email',
      billingEmail: 'factures@demo.inc',
      billingSMS: '',
      assignedTechId: availableTechs[0]?.id || '',
      depositRequired: true,
      depositStatus: 'received',
      requiresAdminApproval: false,
      estimatedDepositCents: form.estimatedDepositCents || 2500,
      nearestServicePointId: nearestServicePoint?.id || null,
    });
    setStepIndex(STEP_ORDER.length - 1);
  };

  const handleCancelIncident = async () => {
    if (!isEdit || !editIncidentId) return;
    if (typeof window !== 'undefined') {
      const ok = window.confirm("Confirmer l'annulation de cette fiche incident ?");
      if (!ok) return;
    }
    setCancelling(true);
    setCancelError(null);
    try {
      const trimmed = cancelReason.trim();
      const response = await fetch(`/api/dispatcher/incidents/${editIncidentId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trimmed ? { reason: trimmed } : {}),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Annulation impossible.');
      }
      onUpdated?.(editIncidentId);
      setCancelling(false);
      onClose();
    } catch (err: any) {
      setCancelling(false);
      setCancelError(err?.message || 'Annulation impossible.');
    }
  };

  const handleSubmit = async () => {
    if (isEdit && editIncidentId) {
      setSubmitting(true);
      setServerError(null);
      try {
        const baseline = editBaseline;
        const diff: Record<string, any> = {};
        const compare = (
          formKey: keyof IncidentForm,
          patchKey: string,
          transform?: (value: any) => any,
        ) => {
          const currentValue = transform ? transform(form[formKey]) : form[formKey];
          const baseValue = baseline ? (transform ? transform((baseline as any)[formKey]) : (baseline as any)[formKey]) : undefined;
          if (currentValue !== baseValue && currentValue !== undefined) {
            diff[patchKey] = currentValue;
          }
        };

        compare('companyName', 'clientCompany', (v) => (typeof v === 'string' ? v.trim() : v));
        compare('companyPhone', 'clientPhone', (v) => (typeof v === 'string' ? v.trim() : v));
        compare('companyEmail', 'clientEmail', (v) => (typeof v === 'string' ? v.trim() : v));
        compare('locationAddress', 'locationAddress', (v) => (typeof v === 'string' ? v.trim() : v));
        compare('problemDescription', 'problemNature', (v) => (typeof v === 'string' ? v.trim() : v));
        compare('onsiteName', 'onsiteContactName', (v) => (typeof v === 'string' ? v.trim() : v));
        compare('onsitePhone', 'onsiteContactPhone', (v) => (typeof v === 'string' ? v.trim() : v));
        compare('responsibleName', 'responsibleName', (v) => (typeof v === 'string' ? v.trim() : v));
        compare('responsiblePhone', 'responsiblePhone', (v) => (typeof v === 'string' ? v.trim() : v));

        const normalizedBilling = normalizeBillingMethodValue(form.billingMethod);
        const baseBilling = normalizeBillingMethodValue((baseline as any)?.billingMethod || '');
        if (normalizedBilling && normalizedBilling !== baseBilling) {
          diff.billingMethod = normalizedBilling;
        }
        if (canEditDeposit) {
          compare('depositRequired', 'depositRequired');
        }

        if (Object.keys(diff).length === 0) {
          setSubmitting(false);
          onClose();
          return;
        }

        const response = await fetch(`/api/dispatcher/incidents/${editIncidentId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(diff),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.error || 'Mise à jour impossible.');
        }

        onUpdated?.(editIncidentId);
        setSubmitting(false);
        onClose();
        return;
      } catch (err: any) {
        setSubmitting(false);
        setServerError(err?.message || 'Mise à jour impossible.');
        return;
      }
    }

    console.log('📤 Publishing incident...', {
      canPublish,
      form,
    });

    if (!canPublish && !confirm('Info critique manquante. Publier quand même?')) {
      return;
    }

    setSubmitting(true);
    setServerError(null);

  try {
    // Préparer les données
    const problemTypesClean = form.problemTypes.filter(t => t.trim().length > 0);
    const problemsDetailed = problemTypesClean.map((type) => {
      const fromCatalog = problemCatalogItems.find((p) => p.type_bris === type);
      if (fromCatalog) {
        return {
          id_catalog: fromCatalog.id,
          type_bris: fromCatalog.type_bris,
          description: fromCatalog.description,
          temps_h: fromCatalog.temps_h,
          bom: fromCatalog.bom,
          priorite: fromCatalog.priorite,
        };
      }
      return {
        id_catalog: null,
        type_bris: type,
        description: type,
        temps_h: 1,
        bom: [],
        priorite: null,
      };
    });
    const finalDescription = [
      ...problemTypesClean,
      form.problemDescription
    ].filter(Boolean).join('\n\n');

      const endpoint = techMode?.enabled ? '/api/tech/incidents' : '/api/dispatcher/incidents';
      
      const requestBody = {
        companyName: form.companyName,
        companyPhone: form.companyPhone,
        companyEmail: form.companyEmail,
        callerName: form.callerName,
        callerPhone: form.callerPhone,
        description: finalDescription,
        onsiteName: form.onsiteSameAsCaller ? form.callerName : form.onsiteName,
        onsitePhone: form.onsiteSameAsCaller ? form.callerPhone : form.onsitePhone,
        responsibleName: form.responsibleSameAsCaller ? form.callerName : form.responsibleName,
        responsiblePhone: form.responsibleSameAsCaller ? form.callerPhone : form.responsiblePhone,
        locationAddress: form.locationAddress,
        locationLat: form.locationGPS?.lat,
        locationLng: form.locationGPS?.lng,
        equipment: {
          unitNumber: form.equipmentUnitNumber,
          vin: form.equipmentVin,
          type: form.equipmentType || selectedEquipmentType?.name || '',
          equipmentTypeId: form.equipmentTypeId || undefined,
          mobility: selectedEquipmentType?.mobility || form.equipmentMobility,
          make: form.equipmentMake,
          model: form.equipmentModel,
          year: form.equipmentYear,
          color: form.equipmentColor,
          notes: form.equipmentNotes,
        },
        billingMethod: form.billingMethod,
        billingEmail: form.billingEmail,
        billingSMS: form.billingSMS,
        assignToTechId: techMode?.enabled && autoAssign ? techMode.techId : form.assignedTechId || undefined,
        assignedTechId: techMode?.enabled && autoAssign ? techMode.techId : form.assignedTechId || undefined,
        depositRequired: form.depositRequired,
        depositStatus: form.depositStatus,
        requiresAdminApproval: form.requiresAdminApproval,
        estimatedDeposit: form.estimatedDepositCents,
        nearestServicePointId: form.nearestServicePointId,
        problems: problemsDetailed,
      };

      console.log('📤 Sending to API:', requestBody);
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      let payload: any = {};
      let responseText = '';
      try {
        responseText = await response.text();
        if (responseText?.trim().startsWith('{')) {
          payload = JSON.parse(responseText);
        } else if (responseText?.trim().startsWith('<')) {
          payload = { error: 'Réponse non-JSON', raw: responseText.slice(0, 200) };
        } else {
          payload = responseText ? { message: responseText } : {};
        }
      } catch (parseError) {
        console.error('❌ Failed to parse response:', {
          status: response.status,
          responseText,
          parseError,
        });
        payload = { error: 'Réponse serveur invalide', raw: responseText };
      }
      
      console.log('📥 API Response:', {
        ok: response.ok,
        status: response.status,
        payload,
        responseText,
      });

      if (!response.ok) {
        console.error('❌ API Error:', {
          status: response.status,
          payload,
          responseText,
        });
        const errorMsg =
          payload.error ||
          payload.message ||
          `Création impossible (HTTP ${response.status})`;
        const details = payload.details
          ? `\nDétails: ${JSON.stringify(payload.details)}`
          : '';
        const detailField = payload.detail ? `\n${String(payload.detail)}` : '';
        const stackField = payload.stack ? `\n${String(payload.stack)}` : '';
        const raw = payload.raw
          ? `\n${String(payload.raw).slice(0, 200)}`
          : responseText
          ? `\n${String(responseText).slice(0, 200)}`
          : '\nRéponse vide';
        setServerError(errorMsg + details + detailField + stackField + raw);
        return;
      }

      onCreated(payload.incidentId);
      setForm(initialForm);
      setStepIndex(0);
      onClose();
    } catch (error) {
      console.error('Create incident failed', error);
      setServerError('Erreur inattendue. Réessayez.');
    } finally {
      setSubmitting(false);
    }
  };

  // Helper: Check if step has info
  const stepHasInfo = (step: StepKey): boolean => {
    switch (step) {
      case 'client':
        return form.companyName.trim().length > 0;
      case 'contacts':
        return form.callerName.trim().length > 0 && form.callerPhone.trim().length > 0;
      case 'location':
        return form.locationAddress.trim().length > 0 || form.locationGPS !== null;
      case 'equipment':
        return (
          form.equipmentUnitNumber.trim().length > 0 ||
          form.equipmentVin.trim().length > 0 ||
          form.equipmentType.trim().length > 0
        );
      case 'problems':
        return form.problemTypes.some(t => t.trim().length > 0);
      case 'attribution':
        return autoAssign || form.assignedTechId.trim().length > 0;
      case 'deposit':
        return true;
      case 'billing':
        return form.billingMethod !== '';
      default:
        return false;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-slate-900/70" onClick={() => !submitting && onClose()} />
      
      <div className="relative z-10 w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
              Fiche intervention
            </p>
            <h2 className="text-2xl font-semibold text-slate-900">
              Créer un incident
            </h2>
            <p className="text-xs text-slate-500">
              {STEP_ORDER[stepIndex]?.description}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {showDebugTools && (
              <button
                type="button"
                onClick={handleDebugPrefill}
                className="rounded-lg bg-purple-100 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-200 transition-colors"
              >
                🧪 Prefill debug
              </button>
            )}
            <button
              type="button"
              onClick={() => !submitting && onClose()}
              disabled={submitting}
              className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" stroke="currentColor" fill="none">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Breadcrumb Cliquable */}
        <div className="border-b border-slate-100 px-6 py-3">
          <div className="flex flex-wrap gap-2">
            {STEP_ORDER.map((step, index) => {
              const isActive = index === stepIndex;
              const hasInfo = stepHasInfo(step.id);
              
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleStepClick(index)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : hasInfo
                      ? 'bg-green-50 text-green-700 border border-green-300 hover:bg-green-100'
                      : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                    isActive 
                      ? 'bg-blue-500 text-white'
                      : hasInfo
                      ? 'bg-green-500 text-white'
                      : 'bg-slate-300 text-slate-600'
                  }`}>
                    {hasInfo ? '✓' : index + 1}
                  </span>
                  <span>{step.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="max-h-[60vh] overflow-y-auto px-6 py-4">
          {serverError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <p className="font-semibold">{serverError}</p>
            </div>
          )}

          {/* Étape 1: Entreprise */}
          {activeStep === 'client' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-blue-800">
                  💡 <strong>Aucun champ obligatoire</strong> - Saisissez l'info au fur et à mesure qu'elle arrive.
                </p>
              </div>

              {(currentUserRole === 'dispatcher' ||
                currentUserRole === 'admin' ||
                currentUserRole === 'superadmin' ||
                currentUserRole === 'accounting') && (
                <div className="flex items-center gap-2 text-xs text-blue-700">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" stroke="currentColor" fill="none">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6l4 2" />
                  </svg>
                  <a href="/dispatcher/clients" target="_blank" className="underline hover:text-blue-800">
                    Ouvrir la gestion clients
                  </a>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Nom de l'entreprise (ou particulier)
                </label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) => handleChange('companyName', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Téléphone entreprise
                  </label>
                  <input
                    type="tel"
                    value={form.companyPhone}
                    onChange={(e) => handlePhoneChange('companyPhone', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Email entreprise
                  </label>
                  <input
                    type="email"
                    value={form.companyEmail}
                    onChange={(e) => handleChange('companyEmail', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Étape 2: Contacts */}
          {activeStep === 'contacts' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-blue-800">
                  💡 <strong>Minimum requis</strong>: Nom et téléphone de l'appelant
                </p>
              </div>

              {/* Appelant */}
              <div className="rounded-xl border-2 border-blue-200 bg-blue-50/50 p-4">
                <p className="text-sm font-semibold text-slate-900 mb-3">
                  Qui a appelé? (Info minimale requise)
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      value={form.callerName}
                      onChange={(e) => handleChange('callerName', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      value={form.callerPhone}
                      onChange={(e) => handlePhoneChange('callerPhone', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Contact sur place */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-slate-900">
                    Contact sur place (si différent)
                  </p>
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={form.onsiteSameAsCaller}
                      onChange={(e) => handleChange('onsiteSameAsCaller', e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Même que l'appelant
                  </label>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      value={form.onsiteName}
                      onChange={(e) => handleChange('onsiteName', e.target.value)}
                      disabled={form.onsiteSameAsCaller}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500"

                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      value={form.onsitePhone}
                      onChange={(e) => handlePhoneChange('onsitePhone', e.target.value)}
                      disabled={form.onsiteSameAsCaller}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500"

                    />
                  </div>
                </div>
              </div>

              {/* Responsable */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Responsable facturation (si différent)
                    </p>
                    <p className="text-xs text-slate-500">Pour suivi et paiement</p>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={form.responsibleSameAsCaller}
                      onChange={(e) => handleChange('responsibleSameAsCaller', e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Même que l'appelant
                  </label>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      value={form.responsibleName}
                      onChange={(e) => handleChange('responsibleName', e.target.value)}
                      disabled={form.responsibleSameAsCaller}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500"

                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      value={form.responsiblePhone}
                      onChange={(e) => handlePhoneChange('responsiblePhone', e.target.value)}
                      disabled={form.responsibleSameAsCaller}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500"

                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Étape 3: Localisation */}
          {activeStep === 'location' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-blue-800">
                  💡 <strong>Saisie prédictive activée</strong> - Les suggestions d'adresses apparaissent automatiquement avec GPS intégré
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Adresse de l'incident
                </label>
                <AddressAutocomplete
                  value={form.locationAddress}
                  onChange={(value) => handleChange('locationAddress', value)}
                  onSelect={(address, coordinates) => {
                    console.log('✓ Adresse sélectionnée:', { address, coordinates });
                    handleChange('locationAddress', address);
                    handleChange('locationGPS', {
                      lat: coordinates.lat,
                      lng: coordinates.lng,
                      source: 'mapbox'
                    });
                    setGeoStatus('✓ GPS obtenu depuis suggestion');
                  }}
                  placeholder="Ex: 123 Rue Principale, Val-d'Or, QC"
                  className="text-sm"
                />
              </div>

              {/* GPS Status */}
              {geoStatus && (
                <div className={`rounded-lg border p-3 text-sm ${
                  geoStatus.startsWith('✓')
                    ? 'bg-green-50 border-green-200 text-green-800'
                    : geoStatus.startsWith('⚠️')
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}>
                  {geoStatus}
                  {form.locationGPS && (
                    <div className="mt-1 text-xs font-mono text-slate-700">
                      GPS: {form.locationGPS.lat.toFixed(6)}, {form.locationGPS.lng.toFixed(6)}
                    </div>
                  )}
                </div>
              )}

              {/* GPS Link Button */}
              {form.locationAddress && !form.locationGPS && (
                <div>
                  <button
                    type="button"
                    onClick={sendGPSLink}
                    className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    📍 Envoyer Lien GPS au Chauffeur
                  </button>
                  {gpsLinkSent && (
                    <p className="mt-2 text-sm text-blue-700">
                      ✓ Lien copié! Envoyez-le par SMS au chauffeur.
                    </p>
                  )}
                </div>
              )}

              {/* GPS Manuel (optionnel) */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  GPS Manuel (optionnel - si route sans adresse)
                </label>
                <div className="grid gap-3 md:grid-cols-2">
                  <input
                    type="number"
                    step="0.000001"
                    value={form.locationGPS?.lat || ''}
                    onChange={(e) => {
                      const lat = parseFloat(e.target.value);
                      if (!isNaN(lat)) {
                        handleChange('locationGPS', {
                          lat,
                          lng: form.locationGPS?.lng || 0,
                          source: 'manual'
                        });
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"

                  />
                  <input
                    type="number"
                    step="0.000001"
                    value={form.locationGPS?.lng || ''}
                    onChange={(e) => {
                      const lng = parseFloat(e.target.value);
                      if (!isNaN(lng)) {
                        handleChange('locationGPS', {
                          lat: form.locationGPS?.lat || 0,
                          lng,
                          source: 'manual'
                        });
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"

                  />
                </div>
              </div>
            </div>
          )}

          {/* Étape 4: Equipement */}
          {activeStep === 'equipment' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <p className="text-sm text-slate-700">
                  Renseigne au moins une info (Unite, VIN ou Type) pour relier l'intervention a l'equipement.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-blue-700">
                <svg className="h-4 w-4" viewBox="0 0 24 24" stroke="currentColor" fill="none">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6l4 2" />
                </svg>
                <a href="/dispatcher/clients" target="_blank" className="underline hover:text-blue-800">
                  Ouvrir la gestion clients
                </a>
                <span className="text-slate-400">/</span>
                <a href="/dispatcher/equipment" target="_blank" className="underline hover:text-blue-800">
                  Ouvrir la gestion equipements
                </a>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Unite / Fleet #</label>
                  <input
                    type="text"
                    value={form.equipmentUnitNumber}
                    onChange={(e) => handleChange('equipmentUnitNumber', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">VIN</label>
                  <input
                    type="text"
                    value={form.equipmentVin}
                    onChange={(e) => handleChange('equipmentVin', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type approuve (optionnel)</label>
                  <select
                    value={form.equipmentTypeId}
                    onChange={(e) => {
                      const value = e.target.value;
                      const selected = equipmentTypes.find((t) => t.id === value);
                      setForm((prev) => ({
                        ...prev,
                        equipmentTypeId: value,
                        equipmentMobility: selected?.mobility || prev.equipmentMobility,
                        equipmentType: prev.equipmentType || selected?.name || '',
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">
                      {equipmentTypesLoading ? 'Chargement...' : 'Type approuve (optionnel)'}
                    </option>
                    {equipmentTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name} / {type.mobility}
                      </option>
                    ))}
                  </select>
                  {equipmentTypesError && (
                    <p className="text-xs text-red-600 mt-1">{equipmentTypesError}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type libre (fallback)</label>
                  <input
                    type="text"
                    value={form.equipmentType}
                    onChange={(e) => handleChange('equipmentType', e.target.value)}
                    placeholder="Camion, remorque, generatrice..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Marque</label>
                  <input
                    type="text"
                    value={form.equipmentMake}
                    onChange={(e) => handleChange('equipmentMake', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Modele</label>
                  <input
                    type="text"
                    value={form.equipmentModel}
                    onChange={(e) => handleChange('equipmentModel', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Mobilite</label>
                  <select
                    value={form.equipmentMobility}
                    onChange={(e) => handleChange('equipmentMobility', e.target.value as IncidentForm['equipmentMobility'])}
                    disabled={Boolean(form.equipmentTypeId)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                  >
                    <option value="mobile">Mobile</option>
                    <option value="fixed">Fixe</option>
                  </select>
                  {form.equipmentTypeId && (
                    <p className="text-[11px] text-slate-500 mt-1">Derive du type approuve.</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Annee</label>
                  <input
                    type="number"
                    min={1950}
                    max={2100}
                    value={form.equipmentYear}
                    onChange={(e) => handleChange('equipmentYear', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Couleur</label>
                  <input
                    type="text"
                    value={form.equipmentColor}
                    onChange={(e) => handleChange('equipmentColor', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={form.equipmentNotes}
                  onChange={(e) => handleChange('equipmentNotes', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          {activeStep === 'problems' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-blue-800">
                  💡 <strong>Minimum 1 type requis</strong> - Ajoutez autant de types que nécessaire
                </p>
              </div>

              {/* Typeahead catalogue + ajout */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Chercher un bris dans le catalogue
                </label>
                <input
                  type="text"
                  value={problemSearch}
                  onChange={(e) => setProblemSearch(e.target.value)}
                  placeholder="Ex: alternateur, frein, batterie…"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <ProblemCatalogList
                  items={problemCatalogItems}
                  query={problemSearch}
                  onSelect={(typeBris) =>
                    handleChange(
                      'problemTypes',
                      Array.from(new Set([...form.problemTypes, typeBris])),
                    )
                  }
                />
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddingProblem((v) => !v)}
                    className="px-3 py-2 text-sm rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
                  >
                    + Ajouter un bris
                  </button>
                  <span className="text-xs text-slate-500">Si non listé, ajoute-le au catalogue.</span>
                </div>

                {addingProblem && (
                  <div className="mt-2 space-y-2 rounded-lg border border-slate-200 p-3 bg-slate-50">
                    <div className="grid gap-2 md:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700">Type (clé courte)</label>
                        <input
                          type="text"
                          value={newProblem.type_bris}
                          onChange={(e) => setNewProblem((p) => ({ ...p, type_bris: e.target.value }))}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700">Temps moyen (h)</label>
                        <input
                          type="number"
                          min={0.25}
                          step={0.25}
                          value={newProblem.temps_h}
                          onChange={(e) =>
                            setNewProblem((p) => ({ ...p, temps_h: parseFloat(e.target.value) || 0 }))
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Description</label>
                      <textarea
                        value={newProblem.description}
                        onChange={(e) => setNewProblem((p) => ({ ...p, description: e.target.value }))}
                        rows={2}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!newProblem.type_bris.trim() || !newProblem.description.trim() || newProblem.temps_h <= 0) {
                            alert('Type, description, temps requis');
                            return;
                          }
                          try {
                            const res = await fetch('/api/problem-catalog', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(newProblem),
                            });
                            if (!res.ok) {
                              const err = await res.json().catch(() => ({}));
                              throw new Error(err.error || 'Erreur ajout bris');
                            }
                            const updated = await fetch('/api/problem-catalog').then((r) => r.json());
                            setProblemCatalogItems(updated.problems || []);
                            handleChange(
                              'problemTypes',
                              Array.from(new Set([...form.problemTypes, newProblem.type_bris])),
                            );
                            setAddingProblem(false);
                            setNewProblem({ type_bris: '', description: '', temps_h: 1 });
                          } catch (error: any) {
                            alert(error?.message || 'Erreur ajout bris');
                          }
                        }}
                        className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                      >
                        Enregistrer et ajouter
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddingProblem(false)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Sélections actuelles */}
              <div className="space-y-2">
                <p className="text-sm font-semibold text-slate-700">Bris sélectionnés</p>
                {form.problemTypes.length === 0 || form.problemTypes.every((t) => !t.trim()) ? (
                  <p className="text-xs text-slate-500">Aucun bris sélectionné</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {form.problemTypes
                      .filter((t) => t.trim().length > 0)
                      .map((type) => (
                        <span
                          key={type}
                          className="inline-flex items-center gap-2 rounded-full bg-slate-100 text-slate-800 px-3 py-1 text-xs"
                        >
                          {type}
                          <button
                            type="button"
                            onClick={() =>
                              handleChange(
                                'problemTypes',
                                form.problemTypes.filter((t) => t !== type),
                              )
                            }
                            className="text-slate-500 hover:text-red-600"
                          >
                            ✕
                          </button>
                        </span>
                      ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description détaillée (optionnel)
                </label>
                <textarea
                  value={form.problemDescription}
                  onChange={(e) => handleChange('problemDescription', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={4}

                />
              </div>
            </div>
          )}


          {/* Etape 5: Attribution */}
          {activeStep === 'attribution' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-2">
                <p className="text-sm font-semibold text-blue-900">Suggestion automatique</p>
                <p className="text-xs text-blue-800">
                  {form.locationGPS
                    ? nearestServicePoint
                      ? `Point de service le plus proche: ${nearestServicePoint.name}`
                      : 'GPS detecte - assignation auto en cours'
                    : 'Ajoutez une adresse ou GPS pour proposer un tech proche'}
                </p>
              </div>

              {techMode?.enabled && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mb-2">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoAssign}
                      onChange={(e) => setAutoAssign(e.target.checked)}
                      className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-slate-900">M'attribuer automatiquement</div>
                      <p className="text-xs text-slate-600 mt-1">
                        L'incident sera assigne a vous ({techMode.techName}) immediatement
                      </p>
                    </div>
                  </label>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Assigner a un technicien</label>
                <select
                  value={form.assignedTechId}
                  onChange={(e) => setForm((prev) => ({ ...prev, assignedTechId: e.target.value }))}
                  disabled={(techMode?.enabled && autoAssign) || techsLoading}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500"
                >
                  <option value="">{techsLoading ? 'Chargement...' : 'Choisir un technicien'}</option>
                  {availableTechs.map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.name || tech.id}
                    </option>
                  ))}
                </select>
                {techsError && (
                  <p className="text-xs text-amber-700 mt-1">
                    Erreur de chargement: {techsError}{' '}
                    <button
                      type="button"
                      onClick={refreshDispatcherTechs}
                      className="underline text-amber-800"
                    >
                      Reessayer
                    </button>
                  </p>
                )}
                {!techsLoading && availableTechs.length === 0 && !techsError && (
                  <p className="text-xs text-amber-700 mt-1">Aucun technicien disponible.</p>
                )}
                {servicePointError && <p className="text-xs text-amber-700 mt-1">{servicePointError}</p>}
              </div>
            </div>
          )}

          {/* Etape 6: Depot */}
          {activeStep === 'deposit' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-sm font-semibold text-amber-900">Depot requis (par defaut)</p>
                <p className="text-xs text-amber-800">
                  Depot estime: {formatCurrency(form.estimatedDepositCents)} (avec +20% et arrondi a 25$)
                </p>
                <p className="text-xs text-amber-700">
                  Le pool / depart reste bloque tant que le depot n'est pas marque recu.
                </p>
              </div>

              {form.estimatedDepositCents > HIGH_DEPOSIT_THRESHOLD_CENTS && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
                  <p className="text-sm font-semibold text-amber-900">Montant estime &gt; 2 500$</p>
                  <p className="text-xs text-amber-800">
                    Encaissez le depot ou declenchez l'approbation admin. Sans depot recu, la fiche sera flaggee.
                  </p>
                  {form.requiresAdminApproval && (
                    <p className="mt-1 text-[11px] font-semibold text-amber-900">
                      Flag approbation admin applique au publish.
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.depositRequired}
                    disabled={form.requiresAdminApproval}
                    onChange={(e) => setForm((prev) => ({ ...prev, depositRequired: e.target.checked }))}
                    className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                    title={form.requiresAdminApproval ? 'Depot verrouille car > 2500$ sans depot recu' : undefined}
                  />
                  <div className="flex-1">
                    <div className="font-medium text-slate-900">Depot requis</div>
                    <p className="text-xs text-slate-600">
                      Desactivable si client VIP ou compte en regle
                      {form.requiresAdminApproval ? ' (verrouille car seuil depasse sans depot)' : ''}
                    </p>
                  </div>
                </label>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Montant du depot (CAD)</label>
                  <input
                    type="number"
                    step="25"
                    min="0"
                    value={(form.estimatedDepositCents / 100).toFixed(2)}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value) || 0;
                      setForm((prev) => ({ ...prev, estimatedDepositCents: Math.max(0, Math.round(value * 100)) }));
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {nearestServicePoint && form.locationGPS && (
                    <p className="text-xs text-slate-500 mt-1">
                      Distance estimee: {haversineDistanceKm(form.locationGPS.lat, form.locationGPS.lng, nearestServicePoint.lat, nearestServicePoint.lng).toFixed(1)} km
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Statut du depot</label>
                  <select
                    value={form.depositStatus}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, depositStatus: e.target.value as IncidentForm['depositStatus'] }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="pending">En attente</option>
                    <option value="received">Recu</option>
                    <option value="waived">Dispense</option>
                  </select>
                  {form.requiresAdminApproval && (
                    <p className="mt-1 text-xs text-amber-700">
                      Appro admin requise tant que le depot n'est pas recu (flag envoye).
                    </p>
                  )}
                  {form.estimatedDepositCents > HIGH_DEPOSIT_THRESHOLD_CENTS && form.depositStatus === 'received' && (
                    <p className="mt-1 text-xs text-green-700">
                      Depot eleve encaisse.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Etape 7: Facturation & Validation */}
          {activeStep === 'billing' && (
            <div className="space-y-4">
              {/* Moyen de facturation */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-3">
                  Comment envoyer la facture?
                </label>
                
                <div className="space-y-2">
                  <label className="flex items-start gap-3 p-3 border-2 border-slate-200 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors">
                    <input
                      type="radio"
                      name="billingMethod"
                      value="email"
                      checked={form.billingMethod === 'email'}
                      onChange={(e) => handleChange('billingMethod', 'email')}
                      className="mt-1 text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-slate-900">Email</div>
                      <input
                        type="email"
                        value={form.billingEmail}
                        onChange={(e) => handleChange('billingEmail', e.target.value)}
                        onClick={() => handleChange('billingMethod', 'email')}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"

                      />
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 border-2 border-slate-200 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors">
                    <input
                      type="radio"
                      name="billingMethod"
                      value="sms"
                      checked={form.billingMethod === 'sms'}
                      onChange={(e) => handleChange('billingMethod', 'sms')}
                      className="mt-1 text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-slate-900">SMS</div>
                      <input
                        type="tel"
                        value={form.billingSMS}
                        onChange={(e) => handlePhoneChange('billingSMS', e.target.value)}
                        onClick={() => handleChange('billingMethod', 'sms')}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"

                      />
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 border-2 border-slate-200 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors">
                    <input
                      type="radio"
                      name="billingMethod"
                      value="both"
                      checked={form.billingMethod === 'both'}
                      onChange={(e) => handleChange('billingMethod', 'both')}
                      className="mt-1 text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-slate-900">Les deux (Email + SMS)</div>
                      <p className="text-xs text-slate-500 mt-1">Recommandé pour meilleur suivi</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Validation Summary */}
              <div className="border-t border-slate-200 pt-4 mt-6">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  📊 Résumé de l'incident
                </h3>

                {/* Info complète */}
                {validation.critical.length === 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                    <div className="flex items-start gap-2">
                      <span className="text-green-600 text-lg">✅</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-green-900">Information complète</p>
                        <ul className="mt-2 space-y-1 text-xs text-green-800">
                          {form.companyName && <li>✓ Entreprise: {form.companyName}</li>}
                          {form.callerName && <li>✓ Appelant: {form.callerName} ({form.callerPhone})</li>}
                          {form.locationAddress && <li>✓ Localisation: {form.locationAddress}</li>}
                          {form.locationGPS && <li>✓ GPS: {form.locationGPS.source === 'mapbox' ? 'Déduit automatiquement' : 'Fourni'}</li>}
                          {(form.equipmentUnitNumber || form.equipmentVin || form.equipmentType) && (
                            <li>
                              ✓ Équipement:{' '}
                              {[form.equipmentUnitNumber, form.equipmentVin, form.equipmentType]
                                .filter((v) => v && v.trim().length > 0)
                                .join(' · ')}
                            </li>
                          )}
                          {form.problemTypes.filter(t => t.trim()).length > 0 && (
                            <li>✓ Types: {form.problemTypes.filter(t => t.trim()).length} problème(s)</li>
                          )}
                          {form.billingMethod && <li>✓ Facturation: {form.billingMethod === 'both' ? 'Email + SMS' : form.billingMethod.toUpperCase()}</li>}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* Info critique manquante */}
                {validation.critical.length > 0 && (
                  <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 mb-3">
                    <div className="flex items-start gap-2">
                      <span className="text-amber-600 text-lg">⚠️</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-amber-900">Information critique manquante</p>
                        <ul className="mt-2 space-y-1 text-xs text-amber-800">
                          {validation.critical.map(item => (
                            <li key={item}>□ {item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* Info optionnelle manquante */}
                {validation.optional.length > 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="flex items-start gap-2">
                      <span className="text-blue-600 text-lg">ℹ️</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-blue-900">Information optionnelle manquante</p>
                        <ul className="mt-2 space-y-1 text-xs text-blue-800">
                          {validation.optional.map(item => (
                            <li key={item}>○ {item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
          <div className="text-xs text-slate-500">
            {validation.critical.length === 0
              ? '✅ Prêt à publier'
              : `⚠️ ${validation.critical.length} info critique(s) manquante(s)`}
          </div>
          {isEdit && stepIndex === STEP_ORDER.length - 1 && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Motif annulation (optionnel)"
                className="hidden md:block rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {cancelError && <span className="text-[11px] text-red-600">{cancelError}</span>}
            </div>
          )}
          <div className="flex gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                disabled={submitting}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                ← Retour
              </button>
            )}
            {stepIndex < STEP_ORDER.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Continuer →
              </button>
            ) : (
              <>
                {isEdit && (
                  <button
                    type="button"
                    onClick={handleCancelIncident}
                    disabled={cancelling}
                    className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {cancelling ? 'Annulation...' : 'Annuler la fiche'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    canPublish
                      ? 'bg-green-600 hover:bg-green-700'
                      : 'bg-amber-600 hover:bg-amber-700'
                  }`}
                >
                  {submitting ? 'Publication...' : canPublish ? 'Publier Incident →' : 'Publier quand même →'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

