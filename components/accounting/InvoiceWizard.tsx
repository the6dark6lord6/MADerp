/**
 * InvoiceWizard - Orchestrateur du processus de facturation en 4 étapes
 * 
 * Étape 1: InvoiceInfoModal - Vérifier/corriger les infos client, tech, lieu
 * Étape 2: InvoiceReportReviewModal - Réviser rapport intervention (timeline, médias)
 * Étape 3: InvoiceGeneratorModal - Vérifier/éditer les montants
 * Étape 4: InvoiceFinalPreviewModal - Aperçu final PDF avant envoi
 * 
 * Gère le state partagé entre les 4 modals et les transitions.
 * 
 * Workflow complet:
 * Info → Rapport → Facturation → Preview → 🚀 Envoyer
 * 
 * 2025-11-20: Architecture 4 modals pour réduire fatigue cognitive
 */

'use client';

import { useState } from 'react';
import { InvoiceInfoModal } from './InvoiceInfoModal';
import { InvoiceReportReviewModal } from './InvoiceReportReviewModal';
import { InvoiceGeneratorModal } from './InvoiceGeneratorModal';
import { InvoiceFinalPreviewModal } from './InvoiceFinalPreviewModal';
import type { InvoiceLineItem, InvoiceTotals } from '@/lib/types/billing';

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

interface InvoiceWizardProps {
  incidentId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (invoiceId: string) => void;
}

export function InvoiceWizard({
  incidentId,
  isOpen,
  onClose,
  onSuccess,
}: InvoiceWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [invoiceInfo, setInvoiceInfo] = useState<InvoiceInfoData | null>(null);
  const [billingData, setBillingData] = useState<{
    lineItems: InvoiceLineItem[];
    totals: InvoiceTotals;
    notes: string;
    termsNet: number;
    discountPercent: number;
  } | null>(null);
  const [generating, setGenerating] = useState(false);

  // Reset wizard when closed
  const handleClose = () => {
    setStep(1);
    setInvoiceInfo(null);
    setBillingData(null);
    setGenerating(false);
    onClose();
  };

  // Étape 1 → Étape 2 (Info → Rapport)
  const handleInfoNext = (data: InvoiceInfoData) => {
    setInvoiceInfo(data);
    setStep(2);
  };

  // Étape 2 → Retour Étape 1 (Rapport → Info)
  const handleReportBack = () => {
    setStep(1);
  };

  // Étape 2 → Étape 3 (Rapport → Facturation)
  const handleReportNext = () => {
    setStep(3);
  };

  // Étape 3 → Retour Étape 2 (Facturation → Rapport)
  const handleBillingBack = () => {
    setStep(2);
  };

  // Étape 3 → Étape 4 (Facturation → Preview)
  const handleBillingNext = (data: {
    lineItems: InvoiceLineItem[];
    totals: InvoiceTotals;
    notes: string;
    termsNet: number;
    discountPercent: number;
  }) => {
    setBillingData(data);
    setStep(4);
  };

  // Étape 4 → Retour Étape 3 (Preview → Facturation)
  const handlePreviewBack = () => {
    setStep(3);
  };

  // Étape 4 → Confirmation Finale (Génération + Push QuickBooks + Email)
  const handleFinalConfirm = async () => {
    if (!invoiceInfo || !billingData) return;

    setGenerating(true);
    
    try {
      // Appel API pour générer facture complète
      const response = await fetch('/api/accounting/invoice/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incidentId,
          invoiceInfo,
          lineItems: billingData.lineItems,
          notes: billingData.notes,
          termsNet: billingData.termsNet,
          discountPercent: billingData.discountPercent,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate invoice');
      }

      const result = await response.json();
      
      // Success!
      handleClose();
      if (onSuccess) {
        onSuccess(result.invoiceId);
      }
      
    } catch (error) {
      console.error('Error finalizing invoice:', error);
      alert('Erreur lors de la génération de la facture. Voir console pour détails.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <>
      {/* Étape 1: Informations Client/Tech/Lieu */}
      <InvoiceInfoModal
        incidentId={incidentId}
        isOpen={isOpen && step === 1}
        onClose={handleClose}
        onNext={handleInfoNext}
        initialData={invoiceInfo || undefined}
      />

      {/* Étape 2: Révision Rapport Intervention */}
      <InvoiceReportReviewModal
        incidentId={incidentId}
        isOpen={isOpen && step === 2}
        onClose={handleClose}
        onBack={handleReportBack}
        onNext={handleReportNext}
      />

      {/* Étape 3: Lignes de Facturation */}
      <InvoiceGeneratorModal
        incidentId={incidentId}
        isOpen={isOpen && step === 3}
        onClose={handleClose}
        onBack={handleBillingBack}
        onNext={handleBillingNext}
        invoiceInfo={invoiceInfo || undefined}
      />

      {/* Étape 4: Aperçu Final & Confirmation */}
      {invoiceInfo && billingData && (
        <InvoiceFinalPreviewModal
          isOpen={isOpen && step === 4}
          onClose={handleClose}
          onBack={handlePreviewBack}
          onConfirm={handleFinalConfirm}
          invoiceInfo={invoiceInfo}
          lineItems={billingData.lineItems}
          totals={billingData.totals}
          notes={billingData.notes}
          termsNet={billingData.termsNet}
          discountPercent={billingData.discountPercent}
          generating={generating}
        />
      )}
    </>
  );
}
