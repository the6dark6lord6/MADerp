/**
 * ReceivablesActions Component
 * 
 * Actions disponibles pour les factures en attente de paiement:
 * - Marquer comme payée
 * - Envoyer rappel (futur)
 * - Voir détails paiement
 */

'use client';

import { useState } from 'react';

interface ReceivablesActionsProps {
  invoiceId: string;
  invoiceNumber: string;
  clientCompany: string;
  totalCents: number;
  dueDate: Date | null;
  isOverdue: boolean;
  onPaymentRecorded?: () => void;
}

export function ReceivablesActions({
  invoiceId,
  invoiceNumber,
  clientCompany,
  totalCents,
  dueDate,
  isOverdue,
  onPaymentRecorded,
}: ReceivablesActionsProps) {
  const [showMarkPaidModal, setShowMarkPaidModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'wire' | 'check' | 'card' | 'cash' | 'other'>('wire');
  const [paymentReference, setPaymentReference] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleMarkPaid = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/accounting/invoice/${invoiceId}/mark-paid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod,
          paymentReference: paymentReference || undefined,
          notes: notes || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to mark as paid');
      }

      setShowMarkPaidModal(false);
      onPaymentRecorded?.();
      
      // Show success message
      alert(`✅ Paiement enregistré pour ${invoiceNumber}`);
    } catch (error) {
      console.error('Error marking paid:', error);
      alert('❌ Erreur lors de l\'enregistrement du paiement');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalFormatted = new Intl.NumberFormat('fr-CA', {
    style: 'currency',
    currency: 'CAD',
  }).format(totalCents / 100);

  const dueDateFormatted = dueDate 
    ? new Date(dueDate).toLocaleDateString('fr-CA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'N/A';

  return (
    <div className="space-y-3">
      {/* Status badge */}
      <div className={`px-3 py-2 rounded-lg text-sm font-medium ${
        isOverdue 
          ? 'bg-red-100 text-red-700' 
          : 'bg-blue-100 text-blue-700'
      }`}>
        {isOverdue ? '🔴 Paiement en retard' : '⏱️ En attente de paiement'}
      </div>

      {/* Action buttons */}
      <div className="space-y-2">
        <button
          onClick={() => setShowMarkPaidModal(true)}
          className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
        >
          ✅ Marquer comme payée
        </button>

        <button
          disabled
          className="w-full px-4 py-2 bg-slate-200 text-slate-500 rounded-lg cursor-not-allowed font-medium"
          title="Fonctionnalité à venir"
        >
          📧 Envoyer rappel (bientôt)
        </button>
      </div>

      {/* Modal Mark Paid */}
      {showMarkPaidModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Enregistrer Paiement
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  {clientCompany} • {invoiceNumber}
                </p>
              </div>
              <button
                onClick={() => setShowMarkPaidModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 rounded-lg p-3">
              <div className="text-sm text-slate-600">Montant</div>
              <div className="text-2xl font-bold text-slate-900">{totalFormatted}</div>
              <div className="text-sm text-slate-600 mt-1">
                Échéance: {dueDateFormatted}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Méthode de paiement *
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="wire">Virement bancaire</option>
                  <option value="check">Chèque</option>
                  <option value="card">Carte</option>
                  <option value="cash">Comptant</option>
                  <option value="other">Autre</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Référence (optionnel)
                </label>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="Ex: No chèque, No transaction"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Notes (optionnel)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notes additionnelles sur le paiement"
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowMarkPaidModal(false)}
                className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
                disabled={isSubmitting}
              >
                Annuler
              </button>
              <button
                onClick={handleMarkPaid}
                disabled={isSubmitting}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Enregistrement...' : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
