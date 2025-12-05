/**
 * BillingQueueHeader
 * 
 * Header de la console comptable avec stats principales
 */

'use client';

import { AlertTriangle, Clock, DollarSign, FileText } from 'lucide-react';

interface BillingQueueMetrics {
  total: number;
  overdue: number;
  urgent: number;
  estimatedRevenueCents: number;
}

interface BillingQueueHeaderProps {
  metrics: BillingQueueMetrics;
  loading?: boolean;
}

export function BillingQueueHeader({ metrics, loading }: BillingQueueHeaderProps) {
  // Format currency
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('fr-CA', {
      style: 'currency',
      currency: 'CAD',
    }).format(cents / 100);
  };

  return (
    <div className="bg-white border-b border-slate-200 px-6 py-6">
      {/* Title */}
      <div className="mb-6">
        <p className="text-sm uppercase tracking-wide text-green-600 font-semibold">
          Console Comptable
        </p>
        <h1 className="text-3xl font-bold text-slate-900">Facturation en Attente</h1>
        <p className="text-sm text-slate-600 mt-1">
          Gestion des factures et suivi des paiements
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Interventions */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 font-medium">
                Total en Attente
              </p>
              <p className="text-3xl font-bold text-slate-900 mt-1">
                {loading ? '...' : metrics.total}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        {/* Overdue */}
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-red-700 font-medium">
                En Retard
              </p>
              <p className="text-3xl font-bold text-red-900 mt-1">
                {loading ? '...' : metrics.overdue}
              </p>
            </div>
            <div className="p-3 bg-red-100 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
          </div>
          {metrics.overdue > 0 && !loading && (
            <p className="text-xs text-red-600 mt-2">
              Action requise
            </p>
          )}
        </div>

        {/* Urgent */}
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-orange-700 font-medium">
                Urgent
              </p>
              <p className="text-3xl font-bold text-orange-900 mt-1">
                {loading ? '...' : metrics.urgent}
              </p>
            </div>
            <div className="p-3 bg-orange-100 rounded-lg">
              <Clock className="w-6 h-6 text-orange-600" />
            </div>
          </div>
          {metrics.urgent > 0 && !loading && (
            <p className="text-xs text-orange-600 mt-2">
              Deadline proche
            </p>
          )}
        </div>

        {/* Estimated Revenue */}
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-700 font-medium">
                Revenus Estimés
              </p>
              <p className="text-2xl font-bold text-green-900 mt-1">
                {loading ? '...' : formatCurrency(metrics.estimatedRevenueCents)}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <p className="text-xs text-green-600 mt-2">
            À facturer
          </p>
        </div>
      </div>
    </div>
  );
}
