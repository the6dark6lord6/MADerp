/**
 * BillingQueueCard
 * 
 * Card individuelle d'une intervention en attente de facturation
 * États: Collapsed (vue liste) / Expanded (timeline détaillée)
 */

'use client';

import { useState } from 'react';
import { 
  Clock, 
  DollarSign, 
  User, 
  Building2, 
  AlertTriangle,
  CheckCircle2,
  PauseCircle,
  FileText,
  Navigation,
  Wrench
} from 'lucide-react';
import { InvoiceWizard } from './InvoiceWizard'; // 2025-11-20: Wizard 2 étapes au lieu du modal direct
import { BillingSnoozeModal } from './BillingSnoozeModal';
import type { BillingQueueItem } from '@/lib/types/billing';

interface BillingQueueCardProps {
  item: BillingQueueItem;
  isSelected: boolean;
  isExpanded: boolean;
  onClick: () => void;
}

export function BillingQueueCard({
  item,
  isSelected,
  isExpanded,
  onClick,
}: BillingQueueCardProps) {
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showSnoozeModal, setShowSnoozeModal] = useState(false);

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

  // Format time remaining
  const formatTimeRemaining = (minutes: number) => {
    if (minutes < 0) {
      const absMinutes = Math.abs(minutes);
      const hours = Math.floor(absMinutes / 60);
      const mins = absMinutes % 60;
      if (hours > 0) {
        return `En retard de ${hours}h ${mins}min`;
      }
      return `En retard de ${mins} min`;
    }

    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `Reste ${hours}h ${mins}min`;
    }
    return `Reste ${mins} min`;
  };

  // Get urgency colors
  const getUrgencyColors = () => {
    switch (item.urgencyLevel) {
      case 'critical':
        return {
          border: 'border-red-300',
          bg: 'bg-red-50',
          badge: 'bg-red-100 text-red-800',
          timer: 'text-red-700',
          icon: 'text-red-600',
        };
      case 'urgent':
        return {
          border: 'border-orange-300',
          bg: 'bg-orange-50',
          badge: 'bg-orange-100 text-orange-800',
          timer: 'text-orange-700',
          icon: 'text-orange-600',
        };
      default:
        return {
          border: 'border-slate-200',
          bg: 'bg-white',
          badge: 'bg-slate-100 text-slate-800',
          timer: 'text-slate-700',
          icon: 'text-slate-600',
        };
    }
  };

  const colors = getUrgencyColors();

  // Check si test data (dev mode) - 2025-11-20
  const isTestData = item.isTestData || false;

  return (
    <div
      onClick={onClick}
      className={`
        relative border-2 rounded-lg p-4 cursor-pointer transition-all duration-200
        ${colors.border} ${colors.bg}
        ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
        hover:shadow-md
      `}
    >
      {/* Badge test data si dev mode */}
      {isTestData && (
        <span className="absolute top-2 right-2 px-2 py-0.5 bg-purple-600 text-white text-xs rounded font-medium">
          🧪 TEST
        </span>
      )}

      {/* Header - Collapsed State */}
      <div className="space-y-3">
        {/* Row 1: Company + Timer */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-slate-600 flex-shrink-0" />
              <h3 className="font-semibold text-slate-900 truncate">
                {item.clientCompany}
              </h3>
            </div>
            <p className="text-sm text-slate-600 mt-1 line-clamp-1">
              {item.problemNature}
            </p>
          </div>

          {/* Timer Badge */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${colors.badge} flex-shrink-0`}>
            <Clock className={`w-4 h-4 ${colors.icon}`} />
            <span className={`text-sm font-semibold ${colors.timer}`}>
              {formatTimeRemaining(item.timeRemainingMinutes)}
            </span>
          </div>
        </div>

        {/* Row 2: Tech + Amount */}
        <div className="flex items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-1.5 text-slate-600">
            <User className="w-4 h-4" />
            <span>{item.techName}</span>
          </div>

          <div className="flex items-center gap-1.5 font-semibold text-green-700">
            <DollarSign className="w-4 h-4" />
            <span>{formatCurrency(item.estimatedTotalCents)}</span>
          </div>
        </div>

        {/* Row 3: Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Snoozed */}
          {item.isSnoozed && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded">
              <PauseCircle className="w-3 h-3" />
              Snoozed
            </span>
          )}

          {/* Fault */}
          {item.hasFaultDetermination && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-800 text-xs rounded">
              <AlertTriangle className="w-3 h-3" />
              Faute: {item.faultParty === 'mad' ? 'MAD' : item.faultParty === 'tech' ? 'Tech' : item.faultParty === 'client' ? 'Client' : 'Partagée'}
            </span>
          )}

          {/* Can generate */}
          {item.canGenerate && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded">
              <CheckCircle2 className="w-3 h-3" />
              Prête
            </span>
          )}
        </div>

        {/* Snooze reason (si présent) */}
        {item.isSnoozed && item.snoozeReason && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 text-xs text-blue-900">
            {item.snoozeReason}
          </div>
        )}
      </div>

      {/* Expanded State - Timeline détaillée */}
      {isExpanded && (
        <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
          <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
            Détails
          </h4>

          <div className="grid grid-cols-2 gap-3 text-sm">
            {/* Temps billable */}
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-slate-500 mt-0.5" />
              <div>
                <p className="text-xs text-slate-600">Temps Billable</p>
                <p className="font-semibold text-slate-900">
                  {formatDuration(item.billableMinutes)}
                </p>
              </div>
            </div>

            {/* KM billables */}
            <div className="flex items-start gap-2">
              <Navigation className="w-4 h-4 text-slate-500 mt-0.5" />
              <div>
                <p className="text-xs text-slate-600">KM Billables</p>
                <p className="font-semibold text-slate-900">
                  {item.billableKm} km
                </p>
              </div>
            </div>

            {/* Date complétée */}
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-slate-500 mt-0.5" />
              <div>
                <p className="text-xs text-slate-600">Complétée</p>
                <p className="font-semibold text-slate-900">
                  {new Date(item.completedAt).toLocaleDateString('fr-CA', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>

            {/* Deadline */}
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-slate-500 mt-0.5" />
              <div>
                <p className="text-xs text-slate-600">Deadline</p>
                <p className={`font-semibold ${item.isOverdue ? 'text-red-700' : 'text-slate-900'}`}>
                  {new Date(item.currentDeadline).toLocaleDateString('fr-CA', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
          </div>

          {/* Actions rapides */}
          <div className="flex items-center gap-2 pt-2">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setShowGenerateModal(true);
              }}
              disabled={!item.canGenerate}
              className="flex-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <span className="flex items-center justify-center gap-1.5">
                <FileText className="w-4 h-4" />
                Générer Facture
              </span>
            </button>
            
            {item.isSnoozed && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowSnoozeModal(true);
                }}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-medium rounded-lg transition-colors"
              >
                Réviser Snooze
              </button>
            )}
            
            {!item.isSnoozed && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowSnoozeModal(true);
                }}
                className="px-3 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-700 text-sm font-medium rounded-lg transition-colors"
              >
                Snooze
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      {/* 2025-11-20: Utilise InvoiceWizard (2 étapes) au lieu du modal direct */}
      <InvoiceWizard
        incidentId={item.incidentId}
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        onSuccess={() => {
          setShowGenerateModal(false);
          // Refresh data
          window.location.reload();
        }}
      />

      <BillingSnoozeModal
        incidentId={item.incidentId}
        currentDeadline={new Date(item.currentDeadline)}
        isOpen={showSnoozeModal}
        onClose={() => setShowSnoozeModal(false)}
        onSuccess={() => {
          setShowSnoozeModal(false);
          // Refresh data
          window.location.reload();
        }}
      />
    </div>
  );
}
