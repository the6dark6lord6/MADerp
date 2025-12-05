/**
 * InterventionsTabView Component
 * 
 * Affiche les interventions du tech avec onglets Actives/Archives
 * + Bouton pour créer incident (sollicité sur place)
 */

'use client';

import { useState } from 'react';
import { useActiveInterventions, useArchivedInterventions } from '@/lib/hooks/useTechInterventions';
import Link from 'next/link';
import { CreateIncidentButton } from './CreateIncidentButton';

interface InterventionCardProps {
  intervention: any;
  archived?: boolean;
}

function InterventionCard({ intervention, archived = false }: InterventionCardProps) {
  let state = 'UNKNOWN';
  let poolProgress = 0;
  
  if (intervention.stateContext) {
    try {
      const ctx = typeof intervention.stateContext === 'string' 
        ? JSON.parse(intervention.stateContext)
        : intervention.stateContext;
      state = ctx.state || 'UNKNOWN';
      
      const poolStates = ['DIAGNOSING', 'REPAIRING'];
      if (poolStates.includes(state) && ctx.poolStartTime && ctx.poolTotalMinutes) {
        const start = new Date(ctx.poolStartTime).getTime();
        const elapsed = (Date.now() - start) / 1000 / 60;
        poolProgress = Math.min(100, (elapsed / ctx.poolTotalMinutes) * 100);
      }
    } catch (e) {
      console.error('Error parsing state context:', e);
    }
  }

  const stateLabel: Record<string, string> = {
    PREPARATION: '🧰 Préparation',
    TRAVELING_TO_SITE: '🚗 En route',
    ASSESSING: '📍 Arrivé',
    DIAGNOSING: '🧠 Diagnostic',
    REPAIRING: '🔧 Réparation',
    FINALIZING: '✅ Finalisation',
    TRAVELING_TO_BASE: '↩️ Retour',
    COMPLETED: '✓ Terminé',
    UNKNOWN: '?',
  };

  const stateColor: Record<string, string> = {
    PREPARATION: 'bg-slate-100 text-slate-700',
    TRAVELING_TO_SITE: 'bg-blue-100 text-blue-700',
    ASSESSING: 'bg-green-100 text-green-700',
    DIAGNOSING: 'bg-purple-100 text-purple-700',
    REPAIRING: 'bg-purple-100 text-purple-700',
    FINALIZING: 'bg-orange-100 text-orange-700',
    TRAVELING_TO_BASE: 'bg-blue-100 text-blue-700',
    COMPLETED: 'bg-slate-100 text-slate-700',
    UNKNOWN: 'bg-slate-100 text-slate-700',
  };

  return (
    <div
      className={`relative rounded-lg border p-4 transition-all ${
        archived 
          ? 'bg-slate-50 border-slate-200 opacity-70 hover:opacity-100' 
          : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-md'
      }`}
    >
      <Link href={`/intervention/${intervention.id}`} className="block">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className={`font-semibold mb-1 ${archived ? 'text-slate-600' : 'text-slate-900'}`}>
              {intervention.clientCompany}
            </h3>
            <p className="text-sm text-slate-600">
              {intervention.problemNature}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1 ml-2">
            <span className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${stateColor[state]}`}>
              {stateLabel[state]}
            </span>
            {archived && intervention.transferredToBilling && (
              <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-700">
                💰 À la comptabilité
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-600 mb-2">
          <span>📍</span>
          <span className="line-clamp-1">{intervention.locationAddress}</span>
        </div>

        {!archived && poolProgress > 0 && (
          <div className="mt-3">
            <div className="flex justify-between text-xs text-slate-600 mb-1">
              <span>Progression</span>
              <span>{poolProgress.toFixed(0)}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  poolProgress >= 90 ? 'bg-orange-500' :
                  poolProgress >= 50 ? 'bg-yellow-500' :
                  'bg-blue-500'
                }`}
                style={{ width: `${Math.min(100, poolProgress)}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          {intervention.createdAt && (
            <span>
              Créé: {new Date(intervention.createdAt).toLocaleDateString('fr-CA', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              })}
            </span>
          )}
          {archived && intervention.completedAt && (
            <span>
              Terminé: {new Date(intervention.completedAt).toLocaleDateString('fr-CA', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              })}
            </span>
          )}
        </div>
      </Link>
    </div>
  );
}

interface InterventionsTabViewProps {
  techId: string;
  techName: string;
}

export function InterventionsTabView({ techId, techName }: InterventionsTabViewProps) {
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');
  
  const { 
    interventions: activeInterventions, 
    isLoading: activeLoading,
    meta: activeMeta,
    refresh: refreshActive
  } = useActiveInterventions();
  
  const { 
    interventions: archivedInterventions, 
    isLoading: archivedLoading,
    meta: archivedMeta 
  } = useArchivedInterventions();

  const handleIncidentCreated = () => {
    refreshActive();
    setActiveTab('active');
  };

  return (
    <div className="space-y-4">
      {/* Bouton Créer Incident */}
      <div className="flex justify-end">
        <CreateIncidentButton 
          techId={techId}
          techName={techName}
          onCreated={handleIncidentCreated}
        />
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg border border-slate-200 p-1 inline-flex">
        <button
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'active'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <span className="flex items-center gap-2">
            <span>🔄 Actives</span>
            {!activeLoading && (
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === 'active' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-slate-200 text-slate-600'
              }`}>
                {activeMeta.activeCount}
              </span>
            )}
          </span>
        </button>
        
        <button
          onClick={() => setActiveTab('archived')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'archived'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <span className="flex items-center gap-2">
            <span>📦 Archives</span>
            {!archivedLoading && (
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === 'archived' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-slate-200 text-slate-600'
              }`}>
                {archivedMeta.archivedCount}
              </span>
            )}
          </span>
        </button>
      </div>

      {/* Content */}
      <div className="space-y-3">
        {activeTab === 'active' && (
          <>
            {activeLoading ? (
              <div className="bg-white rounded-lg border border-slate-200 p-8 text-center">
                <div className="animate-spin text-4xl mb-3">⚙️</div>
                <p className="text-slate-600 text-sm">Chargement...</p>
              </div>
            ) : activeInterventions.length === 0 ? (
              <div className="bg-white rounded-lg border border-slate-200 p-8 text-center">
                <div className="text-slate-400 text-5xl mb-3">🔧</div>
                <h2 className="text-lg font-semibold text-slate-900 mb-2">
                  Aucune intervention active
                </h2>
                <p className="text-slate-600 text-sm">
                  Vous serez notifié lorsqu'une nouvelle intervention vous sera assignée.
                </p>
              </div>
            ) : (
              <>
                {activeInterventions.map((intervention) => (
                  <InterventionCard 
                    key={intervention.id}
                    intervention={intervention}
                  />
                ))}
              </>
            )}
          </>
        )}

        {activeTab === 'archived' && (
          <>
            {archivedLoading ? (
              <div className="bg-white rounded-lg border border-slate-200 p-8 text-center">
                <div className="animate-spin text-4xl mb-3">⚙️</div>
                <p className="text-slate-600 text-sm">Chargement...</p>
              </div>
            ) : archivedInterventions.length === 0 ? (
              <div className="bg-white rounded-lg border border-slate-200 p-8 text-center">
                <div className="text-slate-400 text-5xl mb-3">📦</div>
                <h2 className="text-lg font-semibold text-slate-900 mb-2">
                  Aucune intervention archivée
                </h2>
                <p className="text-slate-600 text-sm">
                  Les interventions terminées apparaîtront ici.
                </p>
              </div>
            ) : (
              <>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                  <div className="flex items-start gap-2">
                    <span className="text-blue-600 text-sm">ℹ️</span>
                    <p className="text-sm text-blue-800">
                      Ces interventions sont terminées et ont été transférées à la comptabilité. 
                      Vous pouvez les consulter mais ne pouvez plus les modifier.
                    </p>
                  </div>
                </div>
                {archivedInterventions.map((intervention) => (
                  <InterventionCard 
                    key={intervention.id}
                    intervention={intervention}
                    archived
                  />
                ))}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
