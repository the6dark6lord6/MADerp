/**
 * InvoiceGeneratorModal
 * 
 * Modal pour générer une facture à partir d'une intervention
 * Permet d'éditer les lignes, ajustements, notes avant génération
 */

'use client';

import { useState, useEffect, useMemo } from 'react';
import { X, Plus, Trash2, FileText, DollarSign } from 'lucide-react';
import { useInvoiceGenerator } from '@/lib/hooks/useInvoiceGenerator';
import type { InvoiceLineItem, InvoiceAdjustment } from '@/lib/types/billing';

interface TechInfo {
  id: string;
  name: string;
  title: string;
}

interface InvoiceInfoData {
  clientCompany: string;
  interventionLocation: string;
  unitNumber: string;
  techs: TechInfo[];
  problemDescription: string;
  interventionDate: Date;
}

interface InvoiceGeneratorModalProps {
  incidentId: string;
  isOpen: boolean;
  onClose: () => void;
  onBack?: () => void; // 2025-11-20: Retour à l'étape précédente
  onNext?: (data: {
    lineItems: any[];
    totals: any;
    notes: string;
    termsNet: number;
    discountPercent: number;
  }) => void; // 2025-11-20: Passer à l'étape suivante (preview)
  onSuccess?: (invoiceId: string) => void; // Legacy pour usage direct (non-wizard)
  invoiceInfo?: InvoiceInfoData; // 2025-11-20: Données de l'étape 1
}

export function InvoiceGeneratorModal({
  incidentId,
  isOpen,
  onClose,
  onBack,
  onNext,
  onSuccess,
  invoiceInfo,
}: InvoiceGeneratorModalProps) {
  const [notes, setNotes] = useState('');
  const [discount, setDiscount] = useState(0);
  const [termsNet, setTermsNet] = useState(30);
  const [fetchingData, setFetchingData] = useState(false);
  const [includedLines, setIncludedLines] = useState<Set<string>>(new Set());

  const {
    lineItems,
    adjustments,
    totals,
    addLineItem,
    updateLineItem,
    removeLineItem,
    addAdjustment,
    removeAdjustment,
  } = useInvoiceGenerator({
    initialDiscount: discount,
  });

  // Fetch intervention data et auto-générer lignes quand modal s'ouvre
  useEffect(() => {
    if (!isOpen || lineItems.length > 0) return;

    const fetchAndPopulate = async () => {
      setFetchingData(true);
      try {
        // Fetch preview lignes auto-générées
        const response = await fetch(`/api/accounting/invoice/preview?incidentId=${incidentId}`);
        if (!response.ok) throw new Error('Failed to fetch');
        
        const data = await response.json();
        
        // Auto-générer lignes depuis les données
        if (data.lineItems && data.lineItems.length > 0) {
          const included = new Set<string>();
          
          // API retourne déjà les lignes calculées
          data.lineItems.forEach((item: InvoiceLineItem) => {
            addLineItem(item);
            included.add(item.id); // Toutes incluses par défaut
          });
          
          setIncludedLines(included);
        }
        
        // Ajouter ajustements si présents
        if (data.adjustments && data.adjustments.length > 0) {
          data.adjustments.forEach((adj: InvoiceAdjustment) => {
            addAdjustment(adj);
          });
        }
      } catch (error) {
        console.error('Error fetching invoice data:', error);
      } finally {
        setFetchingData(false);
      }
    };

    fetchAndPopulate();
  }, [isOpen, incidentId, lineItems.length, addLineItem, addAdjustment]);

  // 2025-11-20: Handle next step (passer à l'aperçu final)
  const handleNext = () => {
    // Seulement les lignes cochées
    const includedLineItems = lineItems.filter(item => includedLines.has(item.id));
    
    // Si onNext existe (wizard mode), passer les données à l'étape suivante
    if (onNext) {
      onNext({
        lineItems: includedLineItems,
        totals,
        notes,
        termsNet,
        discountPercent: discount,
      });
    } else {
      // Legacy mode (usage direct sans wizard) - à implémenter si nécessaire
      console.warn('InvoiceGeneratorModal utilisé sans wizard - onNext manquant');
    }
  };

  // Format currency
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('fr-CA', {
      style: 'currency',
      currency: 'CAD',
    }).format(cents / 100);
  };

  // Recalcule totaux avec seulement lignes incluses
  const displayTotals = useMemo(() => {
    const includedLineItems = lineItems.filter(item => includedLines.has(item.id));
    
    // Re-calculate avec seulement lignes incluses
    const subtotalBeforeAdj = includedLineItems.reduce((sum, item) => sum + item.totalCents, 0);
    const adjustmentsTotal = adjustments.reduce((sum, adj) => {
      return sum + (adj.type === 'credit' ? -adj.amountCents : adj.amountCents);
    }, 0);
    const subtotalAfterAdj = subtotalBeforeAdj + adjustmentsTotal;
    const discountCents = Math.round((subtotalAfterAdj * discount) / 100);
    const subtotalCents = subtotalAfterAdj - discountCents;
    
    const taxableAmount = includedLineItems
      .filter(item => item.taxable)
      .reduce((sum, item) => sum + item.totalCents, 0);
    
    const tpsCents = Math.round((taxableAmount * 5) / 100);
    const tvqCents = Math.round((taxableAmount * 9.975) / 100);
    const totalCents = subtotalCents + tpsCents + tvqCents;
    
    return { subtotalCents, tpsCents, tvqCents, totalCents, discountCents };
  }, [lineItems, adjustments, discount, includedLines]);

  // Format line type
  const formatLineType = (type: string) => {
    const types: Record<string, string> = {
      labor: 'Main-d\'œuvre',
      travel: 'Déplacement',
      parts: 'Pièces',
      materials: 'Matériaux',
      custom: 'Personnalisé',
    };
    return types[type] || type;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="border-b border-slate-200">
          <div className="flex items-center justify-between p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <FileText className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Générer Facture
                </h2>
                <p className="text-sm text-slate-600">
                  Étape 3/4 - Réviser les montants
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Fermer"
            >
              <X className="w-5 h-5 text-slate-600" />
            </button>
          </div>
          
          {/* Info Summary - Données de l'étape 1 */}
          {invoiceInfo && (
            <div className="px-6 pb-4 bg-blue-50 border-t border-blue-100">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-slate-600">Client:</span>
                  <span className="ml-2 font-medium text-slate-900">{invoiceInfo.clientCompany}</span>
                </div>
                <div>
                  <span className="text-slate-600">Lieu:</span>
                  <span className="ml-2 font-medium text-slate-900">{invoiceInfo.interventionLocation}</span>
                </div>
                <div>
                  <span className="text-slate-600">Technicien(s):</span>
                  <span className="ml-2 font-medium text-slate-900">
                    {invoiceInfo.techs.map(t => `${t.name}, ${t.title}`).join(' • ')}
                  </span>
                </div>
                {invoiceInfo.unitNumber && (
                  <div>
                    <span className="text-slate-600">Unité:</span>
                    <span className="ml-2 font-medium text-slate-900">{invoiceInfo.unitNumber}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {fetchingData ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-slate-600">
                  {fetchingData ? 'Chargement des données...' : 'Calcul en cours...'}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Line Items */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-slate-900">
                    Lignes de Facturation
                  </h3>
                  <button
                    onClick={() => addLineItem({
                      type: 'custom',
                      description: 'Nouvelle ligne',
                      quantity: 1,
                      unitPriceCents: 0,
                      totalCents: 0,
                      taxable: true,
                    })}
                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Ajouter
                  </button>
                </div>

                <div className="space-y-2">
                  {lineItems.map((item, index) => {
                    const isIncluded = includedLines.has(item.id);
                    
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center gap-3 p-3 border rounded-lg transition-all ${
                          isIncluded 
                            ? 'bg-slate-50 border-slate-200' 
                            : 'bg-slate-100 border-slate-300 opacity-60'
                        }`}
                      >
                        {/* Checkbox Include/Exclude */}
                        <input
                          type="checkbox"
                          checked={isIncluded}
                          onChange={(e) => {
                            const newSet = new Set(includedLines);
                            if (e.target.checked) {
                              newSet.add(item.id);
                            } else {
                              newSet.delete(item.id);
                            }
                            setIncludedLines(newSet);
                          }}
                          className="w-5 h-5 text-green-600 rounded border-slate-300 focus:ring-green-500"
                        />

                        {/* Type */}
                        <div className="w-32">
                        <select
                          value={item.type}
                          onChange={(e) => updateLineItem(item.id, {
                            type: e.target.value as any,
                          })}
                          className="w-full text-sm border border-slate-300 rounded px-2 py-1.5"
                        >
                          <option value="labor">Main-d'œuvre</option>
                          <option value="travel">Déplacement</option>
                          <option value="parts">Pièces</option>
                          <option value="materials">Matériaux</option>
                          <option value="custom">Personnalisé</option>
                        </select>
                      </div>

                      {/* Description */}
                      <div className="flex-1">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateLineItem(item.id, {
                            description: e.target.value,
                          })}
                          className="w-full text-sm border border-slate-300 rounded px-3 py-1.5"
                          placeholder="Description"
                        />
                      </div>

                      {/* Quantity */}
                      <div className="w-20">
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateLineItem(item.id, {
                            quantity: parseFloat(e.target.value) || 0,
                          })}
                          min="0"
                          step="0.1"
                          className="w-full text-sm border border-slate-300 rounded px-2 py-1.5 text-right"
                        />
                      </div>

                      {/* Unit Price */}
                      <div className="w-28">
                        <input
                          type="number"
                          value={(item.unitPriceCents / 100).toFixed(2)}
                          onChange={(e) => updateLineItem(item.id, {
                            unitPriceCents: Math.round(parseFloat(e.target.value) * 100) || 0,
                          })}
                          min="0"
                          step="0.01"
                          className="w-full text-sm border border-slate-300 rounded px-2 py-1.5 text-right"
                          placeholder="0.00"
                        />
                      </div>

                      {/* Total */}
                      <div className="w-28 text-right font-semibold text-slate-900">
                        {formatCurrency(item.totalCents)}
                      </div>

                      {/* Delete */}
                      <button
                        onClick={() => removeLineItem(item.id)}
                        className="p-1.5 hover:bg-red-100 rounded transition-colors"
                        aria-label="Supprimer"
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </button>
                    </div>
                  );
                  })}

                  {lineItems.length === 0 && !fetchingData && (
                    <div className="text-center py-8 text-slate-500">
                      <p>Aucune ligne de facturation</p>
                      <p className="text-sm">Cliquez "Ajouter" pour créer une ligne</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Adjustments */}
              {adjustments.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">
                    Ajustements
                  </h3>
                  <div className="space-y-2">
                    {adjustments.map((adj) => (
                      <div
                        key={adj.id}
                        className={`flex items-center justify-between p-3 rounded-lg border ${
                          adj.type === 'credit' 
                            ? 'bg-red-50 border-red-200' 
                            : 'bg-green-50 border-green-200'
                        }`}
                      >
                        <div className="flex-1">
                          <p className="text-sm font-medium text-slate-900">
                            {adj.reason}
                          </p>
                          {adj.faultParty && (
                            <p className="text-xs text-slate-600 mt-1">
                              Responsable: {adj.faultParty === 'mad' ? 'MAD Services' : adj.faultParty === 'tech' ? 'Technicien' : 'Client'}
                            </p>
                          )}
                        </div>
                        <div className={`text-right font-semibold ${
                          adj.type === 'credit' ? 'text-red-700' : 'text-green-700'
                        }`}>
                          {adj.type === 'credit' ? '-' : '+'}{formatCurrency(adj.amountCents)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Options */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Discount */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Rabais (%)
                  </label>
                  <input
                    type="number"
                    value={discount}
                    onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                    min="0"
                    max="100"
                    step="1"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>

                {/* Terms */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Termes (Net jours)
                  </label>
                  <select
                    value={termsNet}
                    onChange={(e) => setTermsNet(parseInt(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  >
                    <option value={15}>Net 15</option>
                    <option value={30}>Net 30</option>
                    <option value={60}>Net 60</option>
                    <option value={90}>Net 90</option>
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Notes (optionnel)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 resize-none"
                  placeholder="Notes additionnelles pour la facture..."
                />
              </div>

              {/* Totals Preview */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-slate-900 mb-3">
                  Aperçu Totaux
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">
                      Sous-total ({includedLines.size}/{lineItems.length} lignes)
                    </span>
                    <span className="font-medium text-slate-900">
                      {formatCurrency(displayTotals.subtotalCents)}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Rabais ({discount}%)</span>
                      <span className="font-medium text-red-700">
                        -{formatCurrency(displayTotals.discountCents || 0)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">TPS (5%)</span>
                    <span className="font-medium text-slate-900">
                      {formatCurrency(displayTotals.tpsCents)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">TVQ (9.975%)</span>
                    <span className="font-medium text-slate-900">
                      {formatCurrency(displayTotals.tvqCents)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-300">
                    <span className="font-bold text-slate-900">Total</span>
                    <span className="font-bold text-green-700 text-lg">
                      {formatCurrency(displayTotals.totalCents)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-slate-200 bg-slate-50">
          <div className="flex gap-2">
            {/* Bouton Retour (si appelé depuis wizard) */}
            {onBack && (
              <button
                onClick={onBack}
                className="flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-100 transition-colors"
              >
                <span className="text-lg">←</span>
                Retour
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-100 transition-colors"
            >
              Annuler
            </button>
          </div>
          <button
            onClick={handleNext}
            disabled={fetchingData || lineItems.length === 0}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold rounded-lg transition-colors"
          >
            Aperçu Final
            <span className="text-lg">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
