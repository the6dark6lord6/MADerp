/**
 * BillingQueueClient
 * 
 * Client component principal de la console comptable
 * Orchestre layout, hooks, placeholders dev mode
 * 
 * 2025-11-20: Ajout onglets "Facturation" / "Recevables"
 * - Facturation: stage = 'billing_pending' (à facturer)
 * - Recevables: stage = 'client_payment_pending' (facture envoyée, attente paiement)
 */

'use client';

import { useState, useMemo } from 'react';
import { useShowDebugTools } from '@/lib/contexts/DevModeContext';
import { useBillingQueue } from '@/lib/hooks/useBillingQueue';
import { BillingQueueLayout } from './BillingQueueLayout';
import { BillingQueueHeader } from './BillingQueueHeader';
import { BillingQueueList } from './BillingQueueList';
import { BillingMetrics } from './BillingMetrics';
import { InterventionBillingDetails } from './InterventionBillingDetails';

export function BillingQueueClient() {
  const showDebugTools = useShowDebugTools();
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'billing' | 'receivables'>('billing');

  // Fetch queue data (inclut test data si DevMode actif)
  const { 
    items: realItems, 
    metrics: realMetrics, 
    loading, 
    error 
  } = useBillingQueue({
    sortBy: 'urgency',
    pollInterval: 60000, // 1 min
    showTestData: showDebugTools,
  });

  // Filtrer items selon onglet actif
  // Facturation: stage = 'billing_pending'
  // Recevables: stage = 'client_payment_pending'
  const filteredItems = useMemo(() => {
    if (activeTab === 'billing') {
      return realItems.filter(item => item.stage === 'billing_pending');
    } else {
      return realItems.filter(item => item.stage === 'client_payment_pending');
    }
  }, [realItems, activeTab]);

  // Métriques par onglet
  const filteredMetrics = useMemo(() => {
    const billingItems = realItems.filter(item => item.stage === 'billing_pending');
    const receivablesItems = realItems.filter(item => item.stage === 'client_payment_pending');
    
    const items = activeTab === 'billing' ? billingItems : receivablesItems;
    
    return {
      total: items.length,
      overdue: items.filter(item => item.isOverdue).length,
      urgent: items.filter(item => !item.isOverdue && item.urgencyLevel === 'urgent').length,
      estimatedRevenueCents: items.reduce((sum, item) => sum + (item.estimatedTotalCents || 0), 0),
    };
  }, [realItems, activeTab]);

  const displayItems = filteredItems;
  const displayMetrics = filteredMetrics;

  // Error state
  if (error && !showDebugTools) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold text-slate-900 mb-2">
            Erreur de Chargement
          </h2>
          <p className="text-slate-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  // Counts pour badges
  const billingCount = realItems.filter(item => item.stage === 'billing_pending').length;
  const receivablesCount = realItems.filter(item => item.stage === 'client_payment_pending').length;

  return (
    <div className="flex flex-col h-full">
      {/* Header avec stats */}
      <BillingQueueHeader 
        metrics={displayMetrics} 
        loading={loading && !showDebugTools}
      />

      {/* Tabs Facturation / Recevables */}
      <div className="px-4 pt-4">
        <div className="bg-white rounded-lg border border-slate-200 p-1 inline-flex">
          <button
            onClick={() => {
              setActiveTab('billing');
              setSelectedIncidentId(null); // Reset selection
            }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'billing'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2">
              <span>💰 Facturation</span>
              {billingCount > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-xs ${
                  activeTab === 'billing' 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-slate-200 text-slate-600'
                }`}>
                  {billingCount}
                </span>
              )}
            </span>
          </button>
          
          <button
            onClick={() => {
              setActiveTab('receivables');
              setSelectedIncidentId(null); // Reset selection
            }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'receivables'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2">
              <span>📋 Recevables</span>
              {receivablesCount > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-xs ${
                  activeTab === 'receivables' 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-slate-200 text-slate-600'
                }`}>
                  {receivablesCount}
                </span>
              )}
            </span>
          </button>
        </div>
      </div>

      {/* Layout 3 colonnes */}
      <div className="flex-1 overflow-hidden p-4">
        <BillingQueueLayout
          metrics={
            <BillingMetrics 
              metrics={displayMetrics}
              items={displayItems}
            />
          }
          queue={
            <BillingQueueList
              items={displayItems}
              loading={loading && !showDebugTools && displayItems.length === 0}
              selectedId={selectedIncidentId}
              onSelect={setSelectedIncidentId}
            />
          }
          details={
            selectedIncidentId ? (
              <InterventionBillingDetails 
                incidentId={selectedIncidentId}
              />
            ) : null
          }
          onCardSelect={setSelectedIncidentId}
        />
      </div>

      {/* Dev mode indicator */}
      {showDebugTools && displayItems.length > 0 && (
        <div className="fixed bottom-4 left-4 px-3 py-2 bg-purple-600 text-white text-xs rounded-lg shadow-lg">
          🧪 Dev Mode: {displayItems.length} incidents total (vrais + test)
        </div>
      )}
    </div>
  );
}
