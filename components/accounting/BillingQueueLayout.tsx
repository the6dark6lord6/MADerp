/**
 * BillingQueueLayout
 * 
 * Layout 3 colonnes collapsible pour console comptable:
 * - Gauche: Metrics/Filtres (250px collapsible)
 * - Centre: Queue principale (flexible)
 * - Droite: Détails intervention (250px collapsible)
 * 
 * Auto-expand droite sur card click
 */

'use client';

import { useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface BillingQueueLayoutProps {
  metrics: React.ReactNode;
  queue: React.ReactNode;
  details: React.ReactNode;
  onCardSelect?: (incidentId: string | null) => void;
}

export function BillingQueueLayout({
  metrics,
  queue,
  details,
  onCardSelect,
}: BillingQueueLayoutProps) {
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(true); // Commence fermé
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);

  // Toggle sidebars
  const toggleLeft = useCallback(() => {
    setLeftCollapsed(prev => !prev);
  }, []);

  const toggleRight = useCallback(() => {
    setRightCollapsed(prev => !prev);
  }, []);

  // Auto-expand droite sur sélection
  const handleCardSelect = useCallback((incidentId: string | null) => {
    setSelectedIncidentId(incidentId);
    
    if (incidentId && rightCollapsed) {
      setRightCollapsed(false); // Auto-open
    }
    
    onCardSelect?.(incidentId);
  }, [rightCollapsed, onCardSelect]);

  // Calcul des widths selon état collapsed
  const getGridColumns = () => {
    const leftWidth = leftCollapsed ? '48px' : '250px';
    const rightWidth = rightCollapsed ? '48px' : '350px';
    
    // Centre prend l'espace restant
    return `${leftWidth} 1fr ${rightWidth}`;
  };

  return (
    <div 
      className="grid h-full gap-4 transition-all duration-300 ease-in-out"
      style={{ gridTemplateColumns: getGridColumns() }}
    >
      {/* Sidebar Gauche - Metrics */}
      <div className="relative bg-white border border-slate-200 rounded-lg overflow-hidden">
        {leftCollapsed ? (
          // Collapsed state - Icon vertical
          <div className="h-full flex flex-col items-center justify-center gap-4">
            <button
              onClick={toggleLeft}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Expand metrics"
            >
              <ChevronRight className="w-5 h-5 text-slate-600" />
            </button>
            <div className="writing-mode-vertical text-sm font-medium text-slate-600">
              Métriques
            </div>
          </div>
        ) : (
          // Expanded state
          <div className="h-full flex flex-col">
            {/* Header avec collapse button */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">
                Métriques
              </h3>
              <button
                onClick={toggleLeft}
                className="p-1 hover:bg-slate-100 rounded transition-colors"
                aria-label="Collapse metrics"
              >
                <ChevronLeft className="w-4 h-4 text-slate-600" />
              </button>
            </div>
            
            {/* Content scrollable */}
            <div className="flex-1 overflow-y-auto p-4">
              {metrics}
            </div>
          </div>
        )}
      </div>

      {/* Main Content - Queue */}
      <div className="bg-slate-50 rounded-lg overflow-hidden">
        {queue}
      </div>

      {/* Sidebar Droite - Détails */}
      <div className="relative bg-white border border-slate-200 rounded-lg overflow-hidden">
        {rightCollapsed ? (
          // Collapsed state - Icon vertical
          <div className="h-full flex flex-col items-center justify-center gap-4">
            <button
              onClick={toggleRight}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Expand details"
            >
              <ChevronLeft className="w-5 h-5 text-slate-600" />
            </button>
            <div className="writing-mode-vertical text-sm font-medium text-slate-600">
              Détails
            </div>
          </div>
        ) : (
          // Expanded state
          <div className="h-full flex flex-col">
            {/* Header avec collapse button */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">
                Détails Intervention
              </h3>
              <button
                onClick={toggleRight}
                className="p-1 hover:bg-slate-100 rounded transition-colors"
                aria-label="Collapse details"
              >
                <ChevronRight className="w-4 h-4 text-slate-600" />
              </button>
            </div>
            
            {/* Content scrollable */}
            <div className="flex-1 overflow-y-auto">
              {selectedIncidentId ? (
                details
              ) : (
                <div className="flex items-center justify-center h-full text-slate-500 text-sm p-4 text-center">
                  Sélectionnez une intervention pour voir les détails
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .writing-mode-vertical {
          writing-mode: vertical-rl;
          text-orientation: mixed;
        }
      `}</style>
    </div>
  );
}
