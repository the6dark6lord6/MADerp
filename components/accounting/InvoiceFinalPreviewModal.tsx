/**
 * InvoiceFinalPreviewModal - Étape 4 du processus de facturation
 * 
 * Aperçu final style PDF avant confirmation
 * Preview représentatif du document qui sera envoyé au client
 * 
 * Affiche:
 * - Header MAD Services (logo à ajouter plus tard)
 * - Informations client
 * - Technicien(s) assignés
 * - Lignes de facturation détaillées
 * - Totaux avec taxes
 * - Termes de paiement
 * - Notes
 */

'use client';

import { X, FileText, Building2, User, MapPin, Calendar, DollarSign } from 'lucide-react';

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

interface InvoiceLineItem {
  id: string;
  type: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
  taxable: boolean;
}

interface InvoiceTotals {
  subtotalCents: number;
  tpsCents: number;
  tvqCents: number;
  totalCents: number;
  discountCents?: number;
}

interface InvoiceFinalPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBack: () => void;
  onConfirm: () => void;
  invoiceInfo: InvoiceInfoData;
  lineItems: InvoiceLineItem[];
  totals: InvoiceTotals;
  notes: string;
  termsNet: number;
  discountPercent: number;
  generating?: boolean;
}

export function InvoiceFinalPreviewModal({
  isOpen,
  onClose,
  onBack,
  onConfirm,
  invoiceInfo,
  lineItems,
  totals,
  notes,
  termsNet,
  discountPercent,
  generating = false,
}: InvoiceFinalPreviewModalProps) {
  
  // Format currency
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('fr-CA', {
      style: 'currency',
      currency: 'CAD',
    }).format(cents / 100);
  };

  // Calculate due date
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + termsNet);

  // Format terms
  const termsLabel = termsNet === 0 ? 'Payable immédiatement' : `Net ${termsNet}`;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div className="fixed inset-0 bg-black/50" onClick={onClose}></div>

        {/* Modal */}
        <div className="relative bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <FileText className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Aperçu Final
                </h2>
                <p className="text-sm text-slate-600">
                  Étape 4/4 - Confirmation avant envoi
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Invoice Preview (PDF Style) */}
          <div className="p-6">
            <div className="bg-white border-2 border-slate-300 rounded-lg p-8 shadow-lg">
              {/* Header MAD Services */}
              <div className="border-b-2 border-slate-900 pb-6 mb-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h1 className="text-3xl font-bold text-slate-900">MAD SERVICES</h1>
                    <p className="text-sm text-slate-600 mt-1">
                      Services Mécaniques Mobiles
                    </p>
                    <p className="text-xs text-slate-500 mt-2">
                      123 Rue MAD, Montréal, QC H1X 1X1
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-slate-900">FACTURE</p>
                    <p className="text-sm text-slate-600 mt-1">
                      No: FAC-{new Date().getFullYear()}-XXXXX
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date().toLocaleDateString('fr-CA')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Client Info */}
              <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                    Facturé à
                  </p>
                  <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                    <p className="font-bold text-slate-900">{invoiceInfo.clientCompany}</p>
                    <p className="text-sm text-slate-600 mt-1">{invoiceInfo.interventionLocation}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                    Termes de Paiement
                  </p>
                  <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                    <p className="font-bold text-blue-900">{termsLabel}</p>
                    <p className="text-sm text-blue-700 mt-1">
                      Échéance: {dueDate.toLocaleDateString('fr-CA')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Intervention Details */}
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 mb-6">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-500">Technicien(s):</span>
                    <p className="font-medium text-slate-900 mt-1">
                      {invoiceInfo.techs.map(t => `${t.name}, ${t.title}`).join(' • ')}
                    </p>
                  </div>
                  {invoiceInfo.unitNumber && (
                    <div>
                      <span className="text-slate-500">No d'Unité:</span>
                      <p className="font-medium text-slate-900 mt-1">{invoiceInfo.unitNumber}</p>
                    </div>
                  )}
                  <div className="col-span-2">
                    <span className="text-slate-500">Nature du Problème:</span>
                    <p className="font-medium text-slate-900 mt-1">{invoiceInfo.problemDescription}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Date d'Intervention:</span>
                    <p className="font-medium text-slate-900 mt-1">
                      {invoiceInfo.interventionDate.toLocaleDateString('fr-CA', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="mb-6">
                <table className="w-full">
                  <thead className="bg-slate-800 text-white">
                    <tr>
                      <th className="text-left px-4 py-3 text-sm font-semibold">Description</th>
                      <th className="text-right px-4 py-3 text-sm font-semibold">Qté</th>
                      <th className="text-right px-4 py-3 text-sm font-semibold">Prix Unit.</th>
                      <th className="text-right px-4 py-3 text-sm font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {lineItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-sm text-slate-900">{item.description}</td>
                        <td className="px-4 py-3 text-sm text-right text-slate-700">
                          {item.type === 'materials' || item.type === 'custom' 
                            ? item.quantity 
                            : item.quantity.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-slate-700">
                          {formatCurrency(item.unitPriceCents)}
                        </td>
                        <td className="px-4 py-3 text-sm text-right font-medium text-slate-900">
                          {formatCurrency(item.totalCents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="border-t-2 border-slate-300 pt-4">
                <div className="flex justify-end">
                  <div className="w-80 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Sous-total:</span>
                      <span className="font-medium text-slate-900">
                        {formatCurrency(totals.subtotalCents)}
                      </span>
                    </div>
                    {discountPercent > 0 && totals.discountCents && (
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Rabais ({discountPercent}%):</span>
                        <span className="font-medium text-red-700">
                          -{formatCurrency(totals.discountCents)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">TPS (5%):</span>
                      <span className="font-medium text-slate-900">
                        {formatCurrency(totals.tpsCents)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">TVQ (9.975%):</span>
                      <span className="font-medium text-slate-900">
                        {formatCurrency(totals.tvqCents)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-3 border-t border-slate-300">
                      <span className="font-bold text-lg text-slate-900">TOTAL:</span>
                      <span className="font-bold text-2xl text-green-700">
                        {formatCurrency(totals.totalCents)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {notes && (
                <div className="mt-6 pt-6 border-t border-slate-200">
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                    Notes
                  </p>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">
                    {notes}
                  </p>
                </div>
              )}

              {/* Footer Info */}
              <div className="mt-8 pt-6 border-t border-slate-200">
                <p className="text-xs text-slate-500 text-center">
                  Merci de votre confiance. Pour questions: facturation@madservices.pro
                </p>
              </div>
            </div>

            {/* Action Warning */}
            <div className="mt-6 bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="text-amber-600 mt-0.5">⚠️</div>
                <div className="flex-1">
                  <p className="font-medium text-amber-900 text-sm mb-2">
                    Cette facture sera automatiquement:
                  </p>
                  <ul className="text-xs text-amber-800 space-y-1">
                    <li>✓ Créée dans QuickBooks (API push)</li>
                    <li>✓ Envoyée par email au client (via QuickBooks)</li>
                    <li>✓ Transférée aux Recevables (Hot Potato)</li>
                    <li>✓ Ajoutée au calendrier de rappels selon termes ({termsLabel})</li>
                  </ul>
                  <p className="text-xs text-amber-700 mt-3 font-medium">
                    💡 Pendant la phase de test, ces actions sont mockées (logs seulement)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between">
            <button
              onClick={onBack}
              className="flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-100 transition-colors"
            >
              <span className="text-lg">←</span>
              Retour
            </button>
            <button
              onClick={onConfirm}
              disabled={generating}
              className="flex items-center gap-2 px-8 py-3 bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white font-bold rounded-lg transition-colors text-lg"
            >
              {generating ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Facturation en cours...
                </>
              ) : (
                <>
                  🚀 Facturer & Envoyer
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
