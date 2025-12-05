/**
 * InterventionBillingDetails
 * 
 * Sidebar droite - Détails complets d'une intervention
 * MVP: Vue simplifiée, onglets pour Phase 2
 */

'use client';

import { useInterventionBilling } from '@/lib/hooks/useInterventionBilling';
import { 
  Building2, 
  User, 
  Clock, 
  Navigation, 
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2
} from 'lucide-react';

interface InterventionBillingDetailsProps {
  incidentId: string;
}

export function InterventionBillingDetails({ 
  incidentId 
}: InterventionBillingDetailsProps) {
  const { data, loading, error } = useInterventionBilling(incidentId);
  const billing = (data as any)?.billing || null;
  const isPlaceholder = !data;

  // 2025-11-20: Plus besoin de check placeholder, les incidents test sont de vrais incidents
  // avec isTestData=true dans la DB

  // Format currency
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('fr-CA', {
      style: 'currency',
      currency: 'CAD',
    }).format(cents / 100);
  };

  // Format duration
  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}min`;
    }
    return `${mins} min`;
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-2" />
          <p className="text-sm text-slate-600">Chargement...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="p-4 text-center">
        <AlertTriangle className="w-8 h-8 text-red-600 mx-auto mb-2" />
        <p className="text-sm text-red-900">{error}</p>
      </div>
    );
  }

  // Placeholder state (pas de vraies données)
  if (isPlaceholder || !billing) {
    return (
      <div className="p-4 space-y-6">
        {/* Placeholder indicator */}
        {isPlaceholder && (
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-center">
            <span className="text-purple-900 text-sm font-medium">
              🧪 Données de Test
            </span>
            <p className="text-xs text-purple-700 mt-1">
              Détails complets disponibles pour interventions réelles
            </p>
          </div>
        )}

        {/* Message */}
        <div className="text-center text-slate-500 text-sm">
          <FileText className="w-12 h-12 mx-auto mb-3 text-slate-400" />
          <p>Détails d'intervention non disponibles</p>
          <p className="text-xs mt-1">Sélectionnez une intervention réelle</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      {/* Header Info */}
      <div>
        <div className="flex items-start gap-2 mb-2">
          <Building2 className="w-5 h-5 text-slate-600 mt-0.5" />
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-slate-900">
              {billing.clientInfo?.company || 'Client Inconnu'}
            </h4>
            <p className="text-sm text-slate-600 mt-0.5">
              {billing.incident?.problemNature || 'Problème non spécifié'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-600 mt-3">
          <User className="w-4 h-4" />
          <span>{billing.techInfo?.name || 'Tech Inconnu'}</span>
        </div>
      </div>

      <div className="border-t border-slate-200"></div>

      {/* Temps Billable */}
      <div>
        <h5 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-3">
          Temps Billable
        </h5>
        
        {billing.timeBreakdown ? (
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-600">Assessment</span>
              <span className="font-semibold text-slate-900">
                {formatDuration(billing.timeBreakdown.assessmentMinutes)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-600">Diagnostic</span>
              <span className="font-semibold text-slate-900">
                {formatDuration(billing.timeBreakdown.diagnosticMinutes)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-600">Réparation</span>
              <span className="font-semibold text-slate-900">
                {formatDuration(billing.timeBreakdown.repairMinutes)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-600">Finalisation</span>
              <span className="font-semibold text-slate-900">
                {formatDuration(billing.timeBreakdown.finalizationMinutes)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1 pt-2 border-t border-slate-200">
              <span className="text-slate-900 font-semibold">Total Billable</span>
              <span className="font-bold text-slate-900">
                {formatDuration(billing.timeBreakdown.totalBillableMinutes)}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Calcul en cours...</p>
        )}
      </div>

      {/* KM Billables */}
      <div>
        <h5 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-3">
          Distance
        </h5>
        
        {billing.kmBreakdown ? (
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-600">Aller</span>
              <span className="font-semibold text-slate-900">
                {billing.kmBreakdown.travelToSiteKm.toFixed(1)} km
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-600">Retour</span>
              <span className="font-semibold text-slate-900">
                {billing.kmBreakdown.travelToBaseKm.toFixed(1)} km
              </span>
            </div>
            <div className="flex items-center justify-between py-1 pt-2 border-t border-slate-200">
              <span className="text-slate-900 font-semibold">Total</span>
              <span className="font-bold text-slate-900">
                {billing.kmBreakdown.totalKm.toFixed(1)} km
              </span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Calcul en cours...</p>
        )}
      </div>

      {/* Montant Estimé */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-green-700 font-medium">Total Estimé</span>
          <DollarSign className="w-5 h-5 text-green-600" />
        </div>
        <p className="text-2xl font-bold text-green-900">
          {formatCurrency(billing.estimatedTotal || 0)}
        </p>
        {billing.hasFault && (
          <p className="text-xs text-green-700 mt-2">
            Ajustements inclus
          </p>
        )}
      </div>

      {/* Fault Info si présent */}
      {billing.hasFault && billing.faultInfo && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-amber-900">
                Détermination de Faute
              </p>
              <p className="text-xs text-amber-700 mt-1">
                Partie responsable: {
                  billing.faultInfo.party === 'mad' ? 'MAD Services' :
                  billing.faultInfo.party === 'tech' ? 'Technicien' :
                  billing.faultInfo.party === 'client' ? 'Client' :
                  'Partagée'
                }
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Statut */}
      <div>
        <h5 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-3">
          Statut
        </h5>
        
        <div className="space-y-2">
          {billing.canGenerate ? (
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-sm font-medium">Prête à générer</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">Info manquante</span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="pt-4 space-y-2">
        <button className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors">
          Générer Facture
        </button>
        
        <button className="w-full px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium rounded-lg transition-colors">
          Voir Médias
        </button>
      </div>
    </div>
  );
}
