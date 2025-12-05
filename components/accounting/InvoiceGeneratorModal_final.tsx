/**
 * InvoiceGeneratorModal - Final Version
 * 
 * Auto-populate lignes depuis intervention data
 * Checkboxes pour inclure/exclure lignes
 * Tout éditable (clavier + spinners) pour cas d'exception
 * Simple révision + approval pour cas normaux
 */

'use client';

import { useState, useEffect, useMemo } from 'react';
import { X, Plus, Trash2, Save, FileText } from 'lucide-react';
import type { InvoiceLineItem, InvoiceAdjustment } from '@/lib/types/billing';
import { calculateInvoiceTotal, formatCurrency, DEFAULT_BILLING_RATES } from '@/lib/utils/billing-calculations';

interface InvoiceGeneratorModalProps {
  incidentId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (invoiceId: string) => void;
}

export function InvoiceGeneratorModal({
  incidentId,
  isOpen,
  onClose,
  onSuccess,
}: InvoiceGeneratorModalProps) {
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([]);
  const [adjustments, setAdjustments] = useState<InvoiceAdjustment[]>([]);
  const [includedLines, setIncludedLines] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState('');
  const [discount, setDiscount] = useState(0);
  const [termsNet, setTermsNet] = useState(30);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Fetch et auto-populate quand modal s'ouvre
  useEffect(() => {
    if (!isOpen) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/accounting/invoice/preview?incidentId=${incidentId}`);
        if (!response.ok) throw new Error('Failed to fetch');
        
        const data = await response.json();
        
        // Auto-populate lignes
        if (data.lineItems && data.lineItems.length > 0) {
          setLineItems(data.lineItems);
          
          // Toutes incluses par défaut
          const included = new Set<string>(data.lineItems.map((item: InvoiceLineItem) => item.id));
          setIncludedLines(included);
        }
        
        // Ajustements
        if (data.adjustments) {
          setAdjustments(data.adjustments);
        }
      } catch (error) {
        console.error('Error fetching:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isOpen, incidentId]);

  // Toggle include/exclude ligne
  const toggleLine = (id: string) => {
    const newSet = new Set(includedLines);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setIncludedLines(newSet);
  };

  // Update line item
  const updateLine = (id: string, updates: Partial<InvoiceLineItem>) => {
    setLineItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      
      const updated = { ...item, ...updates };
      // Recalcule total si qty ou prix change
      if (updates.quantity !== undefined || updates.unitPriceCents !== undefined) {
        updated.totalCents = Math.round(updated.quantity * updated.unitPriceCents);
      }
      return updated;
    }));
  };

  // Add new line
  const addLine = () => {
    const newLine: InvoiceLineItem = {
      id: `line-${Date.now()}`,
      type: 'custom',
      description: 'Nouvelle ligne',
      quantity: 1,
      unitPriceCents: 0,
      totalCents: 0,
      taxable: true,
    };
    setLineItems(prev => [...prev, newLine]);
    setIncludedLines(prev => new Set([...prev, newLine.id]));
  };

  // Remove line
  const removeLine = (id: string) => {
    setLineItems(prev => prev.filter(item => item.id !== id));
    setIncludedLines(prev => {
      const newSet = new Set(prev);
      newSet.delete(id);
      return newSet;
    });
  };

  // Calculate totals avec lignes incluses
  const totals = useMemo(() => {
    const included = lineItems.filter(item => includedLines.has(item.id));
    return calculateInvoiceTotal(included, adjustments, discount, DEFAULT_BILLING_RATES);
  }, [lineItems, adjustments, discount, includedLines]);

  // Handle generate
  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const includedLineItems = lineItems.filter(item => includedLines.has(item.id));
      
      const response = await fetch('/api/accounting/invoice/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incidentId,
          lineItems: includedLineItems,
          adjustments,
          notes,
          discountPercent: discount,
          termsNet,
          status: 'generated',
        }),
      });

      if (!response.ok) throw new Error('Failed to generate');
      
      const result = await response.json();
      onSuccess?.(result.invoice.id);
      onClose();
    } catch (error) {
      console.error('Error generating invoice:', error);
      alert('Erreur lors de la génération. Réessayez.');
    } finally {
      setGenerating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <FileText className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Générer Facture</h2>
              <p className="text-sm text-slate-600">Réviser et personnaliser avant génération</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-slate-600">Chargement des données...</p>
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
                  <button onClick={addLine} className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
                    <Plus className="w-4 h-4" />
                    Ajouter
                  </button>
                </div>

                <div className="space-y-2">
                  {lineItems.map((item) => {
                    const isIncluded = includedLines.has(item.id);
                    
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center gap-3 p-3 border rounded-lg transition-all ${
                          isIncluded ? 'bg-slate-50 border-slate-200' : 'bg-slate-100 border-slate-300 opacity-60'
                        }`}
                      >
                        {/* Checkbox Include/Exclude */}
                        <input
                          type="checkbox"
                          checked={isIncluded}
                          onChange={() => toggleLine(item.id)}
                          className="w-5 h-5 text-green-600 rounded border-slate-300 focus:ring-green-500 cursor-pointer"
                          title={isIncluded ? 'Exclure de la facture' : 'Inclure dans la facture'}
                        />

                        {/* Type */}
                        <select
                          value={item.type}
                          onChange={(e) => updateLine(item.id, { type: e.target.value as any })}
                          disabled={!isIncluded}
                          className="w-32 text-sm border border-slate-300 rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="labor">Main-d'œuvre</option>
                          <option value="travel">Déplacement</option>
                          <option value="parts">Pièces</option>
                          <option value="materials">Matériaux</option>
                          <option value="custom">Personnalisé</option>
                        </select>

                        {/* Description - Éditable */}
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateLine(item.id, { description: e.target.value })}
                          onFocus={(e) => e.target.select()}
                          disabled={!isIncluded}
                          className="flex-1 text-sm border border-slate-300 rounded px-3 py-1.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Description"
                        />

                        {/* Quantity - Éditable + Spinners */}
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateLine(item.id, { quantity: parseFloat(e.target.value) || 0 })}
                          onFocus={(e) => e.target.select()}
                          disabled={!isIncluded}
                          min="0"
                          step="0.1"
                          inputMode="decimal"
                          className="w-20 text-sm border border-slate-300 rounded px-2 py-1.5 text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Qté"
                          title="Tapez ou utilisez ↑↓"
                        />

                        {/* Unit Price - Éditable + Spinners */}
                        <input
                          type="number"
                          value={(item.unitPriceCents / 100).toFixed(2)}
                          onChange={(e) => updateLine(item.id, { unitPriceCents: Math.round(parseFloat(e.target.value) * 100) || 0 })}
                          onFocus={(e) => e.target.select()}
                          disabled={!isIncluded}
                          min="0"
                          step="0.01"
                          inputMode="decimal"
                          className="w-28 text-sm border border-slate-300 rounded px-2 py-1.5 text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Prix $"
                          title="Tapez ou utilisez ↑↓"
                        />

                        {/* Total - Read-only */}
                        <div className="w-28 text-right font-semibold text-slate-900">
                          {formatCurrency(item.totalCents)}
                        </div>

                        {/* Delete */}
                        <button 
                          onClick={() => removeLine(item.id)} 
                          className="p-1.5 hover:bg-red-100 rounded transition-colors"
                          title="Supprimer cette ligne"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </button>
                      </div>
                    );
                  })}

                  {lineItems.length === 0 && (
                    <div className="text-center py-8 text-slate-500">
                      <p>Aucune ligne - Données auto-chargées depuis intervention</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Adjustments */}
              {adjustments.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">
                    Ajustements (Détermination Faute)
                  </h3>
                  <div className="space-y-2">
                    {adjustments.map((adj) => (
                      <div 
                        key={adj.id} 
                        className={`p-3 rounded-lg border ${
                          adj.type === 'credit' ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="text-sm font-medium">{adj.reason}</p>
                            {adj.faultParty && (
                              <p className="text-xs text-slate-600 mt-1">
                                Responsable: {adj.faultParty === 'mad' ? 'MAD Services' : adj.faultParty === 'tech' ? 'Technicien' : 'Client'}
                              </p>
                            )}
                          </div>
                          <span className={`font-semibold ${
                            adj.type === 'credit' ? 'text-red-700' : 'text-green-700'
                          }`}>
                            {adj.type === 'credit' ? '-' : '+'}{formatCurrency(adj.amountCents)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Options */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Rabais (%)
                  </label>
                  <input 
                    type="number" 
                    value={discount} 
                    onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                    onFocus={(e) => e.target.select()}
                    min="0" 
                    max="100"
                    step="1"
                    inputMode="decimal"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Termes (Net jours)
                  </label>
                  <select 
                    value={termsNet} 
                    onChange={(e) => setTermsNet(parseInt(e.target.value))} 
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value={15}>Net 15</option>
                    <option value={30}>Net 30</option>
                    <option value={60}>Net 60</option>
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
                  onFocus={(e) => e.target.select()}
                  rows={3} 
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 resize-none focus:ring-2 focus:ring-blue-500"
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
                    <span className="font-medium">{formatCurrency(totals.subtotalCents)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Rabais ({discount}%)</span>
                      <span className="text-red-700">-{formatCurrency(totals.discountCents || 0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">TPS (5%)</span>
                    <span>{formatCurrency(totals.tpsCents)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">TVQ (9.975%)</span>
                    <span>{formatCurrency(totals.tvqCents)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-300">
                    <span className="font-bold">Total</span>
                    <span className="font-bold text-green-700 text-lg">
                      {formatCurrency(totals.totalCents)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between p-6 border-t bg-slate-50">
          <button 
            onClick={onClose} 
            className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-100 transition-colors"
          >
            Annuler
          </button>
          <button 
            onClick={handleGenerate} 
            disabled={loading || generating || includedLines.size === 0} 
            className="flex items-center gap-2 px-6 py-2 bg-green-600 hover:bg-green-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors"
          >
            {generating ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Génération...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Générer Facture
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
