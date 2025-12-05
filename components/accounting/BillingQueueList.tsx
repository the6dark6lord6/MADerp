/**
 * BillingQueueList
 * 
 * Liste scrollable des interventions en attente de facturation
 * Avec tri, filtrage et auto-expand sur click
 */

'use client';

import { useState, useMemo } from 'react';
import { Filter, SortAsc } from 'lucide-react';
import { BillingQueueCard } from './BillingQueueCard';
import type { BillingQueueItem } from '@/lib/types/billing';

interface BillingQueueListProps {
  items: BillingQueueItem[];
  loading?: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

type SortOption = 'urgency' | 'value' | 'date';
type FilterOption = 'all' | 'overdue' | 'urgent' | 'snoozed';

export function BillingQueueList({
  items,
  loading,
  selectedId,
  onSelect,
}: BillingQueueListProps) {
  const [sortBy, setSortBy] = useState<SortOption>('urgency');
  const [filterBy, setFilterBy] = useState<FilterOption>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Filtre items
  const filteredItems = useMemo(() => {
    let filtered = [...items];

    switch (filterBy) {
      case 'overdue':
        filtered = filtered.filter(item => item.isOverdue);
        break;
      case 'urgent':
        filtered = filtered.filter(item => item.urgencyLevel === 'urgent');
        break;
      case 'snoozed':
        filtered = filtered.filter(item => item.isSnoozed);
        break;
      // 'all' - pas de filtre
    }

    return filtered;
  }, [items, filterBy]);

  // Trie items
  const sortedItems = useMemo(() => {
    const sorted = [...filteredItems];

    switch (sortBy) {
      case 'urgency':
        // Critical > Urgent > Normal, puis temps restant
        sorted.sort((a, b) => {
          const urgencyOrder = { critical: 0, urgent: 1, normal: 2 };
          if (urgencyOrder[a.urgencyLevel] !== urgencyOrder[b.urgencyLevel]) {
            return urgencyOrder[a.urgencyLevel] - urgencyOrder[b.urgencyLevel];
          }
          return a.timeRemainingMinutes - b.timeRemainingMinutes;
        });
        break;

      case 'value':
        // Plus gros montants en premier
        sorted.sort((a, b) => b.estimatedTotalCents - a.estimatedTotalCents);
        break;

      case 'date':
        // Plus vieux d'abord (FIFO)
        sorted.sort((a, b) => a.completedAt.getTime() - b.completedAt.getTime());
        break;
    }

    return sorted;
  }, [filteredItems, sortBy]);

  // Handle card click
  const handleCardClick = (id: string) => {
    // Expand card si pas déjà expanded
    if (expandedId === id) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
    }
    
    // Sélectionner pour sidebar droite
    onSelect(id);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-4">
        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-600" />
          <select
            value={filterBy}
            onChange={(e) => setFilterBy(e.target.value as FilterOption)}
            className="text-sm border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tout ({items.length})</option>
            <option value="overdue">En Retard ({items.filter(i => i.isOverdue).length})</option>
            <option value="urgent">Urgent ({items.filter(i => i.urgencyLevel === 'urgent').length})</option>
            <option value="snoozed">Snoozed ({items.filter(i => i.isSnoozed).length})</option>
          </select>
        </div>

        {/* Sort */}
        <div className="flex items-center gap-2">
          <SortAsc className="w-4 h-4 text-slate-600" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="text-sm border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="urgency">Par Urgence</option>
            <option value="value">Par Montant</option>
            <option value="date">Par Date</option>
          </select>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {sortedItems.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-500">Aucune intervention en attente</p>
          </div>
        ) : (
          sortedItems.map((item) => (
            <BillingQueueCard
              key={item.incidentId}
              item={item}
              isSelected={selectedId === item.incidentId}
              isExpanded={expandedId === item.incidentId}
              onClick={() => handleCardClick(item.incidentId)}
            />
          ))
        )}
      </div>

      {/* Footer count */}
      <div className="bg-white border-t border-slate-200 px-4 py-2">
        <p className="text-xs text-slate-600 text-center">
          {sortedItems.length} intervention{sortedItems.length !== 1 ? 's' : ''} affichée{sortedItems.length !== 1 ? 's' : ''}
          {filterBy !== 'all' && ` (filtrées sur ${items.length})`}
        </p>
      </div>
    </div>
  );
}
