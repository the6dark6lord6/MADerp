/**
 * BillingMetrics
 * 
 * Sidebar gauche - Métriques et filtres rapides
 */

'use client';

import { TrendingUp, AlertCircle, Clock, Pause } from 'lucide-react';
import type { BillingQueueItem } from '@/lib/types/billing';

interface BillingMetricsProps {
  metrics: {
    total: number;
    overdue: number;
    urgent: number;
    estimatedRevenueCents: number;
  };
  items: BillingQueueItem[];
}

export function BillingMetrics({ metrics, items }: BillingMetricsProps) {
  // Calcul métriques supplémentaires
  const snoozedCount = items.filter(i => i.isSnoozed).length;
  const withFaultCount = items.filter(i => i.hasFaultDetermination).length;
  const canGenerateCount = items.filter(i => i.canGenerate).length;
  
  // Moyenne temps restant
  const avgTimeRemaining = items.length > 0
    ? Math.floor(items.reduce((sum, i) => sum + i.timeRemainingMinutes, 0) / items.length)
    : 0;

  // Format currency
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('fr-CA', {
      style: 'currency',
      currency: 'CAD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(cents / 100);
  };

  // Format duration
  const formatDuration = (minutes: number) => {
    if (minutes < 0) {
      return `${Math.abs(Math.floor(minutes / 60))}h retard`;
    }
    const hours = Math.floor(minutes / 60);
    return `${hours}h`;
  };

  return (
    <div className="space-y-6">
      {/* KPIs principaux */}
      <div>
        <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-3">
          Vue d'Ensemble
        </h4>
        
        <div className="space-y-3">
          {/* Revenus estimés */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="flex items-start justify-between mb-1">
              <span className="text-xs text-green-700 font-medium">Revenus Potentiels</span>
              <TrendingUp className="w-4 h-4 text-green-600" />
            </div>
            <p className="text-lg font-bold text-green-900">
              {formatCurrency(metrics.estimatedRevenueCents)}
            </p>
          </div>

          {/* Temps moyen restant */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="flex items-start justify-between mb-1">
              <span className="text-xs text-slate-700 font-medium">Temps Moy. Restant</span>
              <Clock className="w-4 h-4 text-slate-600" />
            </div>
            <p className="text-lg font-bold text-slate-900">
              {formatDuration(avgTimeRemaining)}
            </p>
          </div>
        </div>
      </div>

      {/* Statuts */}
      <div>
        <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-3">
          Par Statut
        </h4>
        
        <div className="space-y-2">
          {/* Overdue */}
          <div className="flex items-center justify-between py-2 px-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <span className="text-sm text-red-900">En Retard</span>
            </div>
            <span className="text-sm font-bold text-red-900">{metrics.overdue}</span>
          </div>

          {/* Urgent */}
          <div className="flex items-center justify-between py-2 px-3 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-600" />
              <span className="text-sm text-orange-900">Urgent</span>
            </div>
            <span className="text-sm font-bold text-orange-900">{metrics.urgent}</span>
          </div>

          {/* Snoozed */}
          <div className="flex items-center justify-between py-2 px-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2">
              <Pause className="w-4 h-4 text-blue-600" />
              <span className="text-sm text-blue-900">Snoozed</span>
            </div>
            <span className="text-sm font-bold text-blue-900">{snoozedCount}</span>
          </div>

          {/* Normal (reste) */}
          <div className="flex items-center justify-between py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-green-500"></div>
              <span className="text-sm text-slate-900">Normal</span>
            </div>
            <span className="text-sm font-bold text-slate-900">
              {metrics.total - metrics.overdue - metrics.urgent}
            </span>
          </div>
        </div>
      </div>

      {/* Détails */}
      <div>
        <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-3">
          Détails
        </h4>
        
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between py-1">
            <span className="text-slate-600">Avec Faute</span>
            <span className="font-semibold text-slate-900">{withFaultCount}</span>
          </div>
          
          <div className="flex items-center justify-between py-1">
            <span className="text-slate-600">Prêtes à Générer</span>
            <span className="font-semibold text-slate-900">{canGenerateCount}</span>
          </div>
          
          <div className="flex items-center justify-between py-1">
            <span className="text-slate-600">Bloquées</span>
            <span className="font-semibold text-slate-900">{metrics.total - canGenerateCount}</span>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-slate-200"></div>

      {/* Actions rapides (placeholder) */}
      <div>
        <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-3">
          Actions Rapides
        </h4>
        
        <div className="space-y-2">
          <button className="w-full px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors">
            Générer Tout
          </button>
          
          <button className="w-full px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-medium rounded-lg transition-colors">
            Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}
