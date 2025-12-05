/**
 * useInvoiceGenerator Hook
 * 
 * Gère l'édition d'une facture avec line items et adjustments
 * Calcule les totaux en temps réel
 */

'use client';

import { useState, useMemo, useCallback } from 'react';
import { nanoid } from 'nanoid';
import { calculateInvoiceTotal, DEFAULT_BILLING_RATES } from '@/lib/utils/billing-calculations';
import type { InvoiceLineItem, InvoiceAdjustment, InvoiceTotals, BillingRates } from '@/lib/types/billing';

interface UseInvoiceGeneratorOptions {
  initialLineItems?: InvoiceLineItem[];
  initialAdjustments?: InvoiceAdjustment[];
  initialDiscount?: number;
  rates?: BillingRates;
}

export function useInvoiceGenerator({
  initialLineItems = [],
  initialAdjustments = [],
  initialDiscount = 0,
  rates = DEFAULT_BILLING_RATES,
}: UseInvoiceGeneratorOptions = {}) {
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>(initialLineItems);
  const [adjustments, setAdjustments] = useState<InvoiceAdjustment[]>(initialAdjustments);
  const [discountPercent, setDiscountPercent] = useState(initialDiscount);
  const [notes, setNotes] = useState('');
  const [termsNet, setTermsNet] = useState(30);

  // 2025-11-20: Recalcule automatiquement Shop Supplies (3%)
  // Trouve et met à jour la ligne Shop Supplies quand les autres lignes changent
  const lineItemsWithAutoShopSupplies = useMemo(() => {
    // Trouver la ligne Shop Supplies
    const shopSuppliesIndex = lineItems.findIndex(
      item => item.type === 'materials' && item.metadata?.isAutoCalculated
    );
    
    if (shopSuppliesIndex === -1) {
      // Pas de ligne Shop Supplies auto-calculée
      return lineItems;
    }
    
    // Calculer le sous-total SANS Shop Supplies
    const subtotalBeforeShop = lineItems.reduce((sum, item, idx) => {
      // Ne pas inclure Shop Supplies lui-même dans le calcul
      if (idx === shopSuppliesIndex) return sum;
      return sum + item.totalCents;
    }, 0);
    
    // Recalculer Shop Supplies (3%)
    const newShopSuppliesCents = Math.round(subtotalBeforeShop * 0.03);
    
    // Mettre à jour la ligne Shop Supplies
    const updatedLines = [...lineItems];
    updatedLines[shopSuppliesIndex] = {
      ...updatedLines[shopSuppliesIndex],
      quantity: 1,
      unitPriceCents: newShopSuppliesCents,
      totalCents: newShopSuppliesCents,
      metadata: {
        ...updatedLines[shopSuppliesIndex].metadata,
        baseAmount: subtotalBeforeShop,
      },
    };
    
    return updatedLines;
  }, [lineItems]);

  // Calcule totaux en temps réel (utilise les lignes avec Shop Supplies recalculé)
  const totals: InvoiceTotals = useMemo(
    () => calculateInvoiceTotal(lineItemsWithAutoShopSupplies, adjustments, discountPercent, rates),
    [lineItemsWithAutoShopSupplies, adjustments, discountPercent, rates]
  );

  // Line Items Actions
  const addLineItem = useCallback((item: Omit<InvoiceLineItem, 'id'>) => {
    const newItem: InvoiceLineItem = {
      id: nanoid(),
      ...item,
    };
    setLineItems((prev) => [...prev, newItem]);
  }, []);

  const updateLineItem = useCallback((id: string, updates: Partial<InvoiceLineItem>) => {
    setLineItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        
        const updated = { ...item, ...updates };
        
        // Recalcule total si quantity ou unitPrice change
        if (updates.quantity !== undefined || updates.unitPriceCents !== undefined) {
          updated.totalCents = updated.quantity * updated.unitPriceCents;
        }
        
        return updated;
      })
    );
  }, []);

  const removeLineItem = useCallback((id: string) => {
    setLineItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearLineItems = useCallback(() => {
    setLineItems([]);
  }, []);

  // Adjustments Actions
  const addAdjustment = useCallback((adjustment: Omit<InvoiceAdjustment, 'id'>) => {
    const newAdjustment: InvoiceAdjustment = {
      id: nanoid(),
      ...adjustment,
    };
    setAdjustments((prev) => [...prev, newAdjustment]);
  }, []);

  const updateAdjustment = useCallback((id: string, updates: Partial<InvoiceAdjustment>) => {
    setAdjustments((prev) =>
      prev.map((adj) => (adj.id === id ? { ...adj, ...updates } : adj))
    );
  }, []);

  const removeAdjustment = useCallback((id: string) => {
    setAdjustments((prev) => prev.filter((adj) => adj.id !== id));
  }, []);

  const clearAdjustments = useCallback(() => {
    setAdjustments([]);
  }, []);

  // Discount
  const updateDiscount = useCallback((percent: number) => {
    setDiscountPercent(Math.max(0, Math.min(100, percent)));
  }, []);

  // Bulk actions
  const resetToDefaults = useCallback((defaultItems: InvoiceLineItem[], defaultAdjustments: InvoiceAdjustment[]) => {
    setLineItems(defaultItems);
    setAdjustments(defaultAdjustments);
    setDiscountPercent(0);
    setNotes('');
  }, []);

  const loadFromInvoice = useCallback((invoiceData: {
    lineItems: InvoiceLineItem[];
    adjustments?: InvoiceAdjustment[];
    discountPercent?: number;
    notes?: string;
    termsNet?: number;
  }) => {
    setLineItems(invoiceData.lineItems);
    setAdjustments(invoiceData.adjustments || []);
    setDiscountPercent(invoiceData.discountPercent || 0);
    setNotes(invoiceData.notes || '');
    setTermsNet(invoiceData.termsNet || 30);
  }, []);

  // Validation
  const isValid = useMemo(() => {
    return lineItemsWithAutoShopSupplies.length > 0 && totals.totalCents > 0;
  }, [lineItemsWithAutoShopSupplies, totals]);

  const canGenerate = isValid;

  return {
    // Data
    lineItems: lineItemsWithAutoShopSupplies, // ⭐ Retourner lignes avec Shop Supplies recalculé
    adjustments,
    discountPercent,
    notes,
    termsNet,
    totals,
    
    // Line Items
    addLineItem,
    updateLineItem,
    removeLineItem,
    clearLineItems,
    
    // Adjustments
    addAdjustment,
    updateAdjustment,
    removeAdjustment,
    clearAdjustments,
    
    // Discount & Notes
    updateDiscount,
    setNotes,
    setTermsNet,
    
    // Bulk
    resetToDefaults,
    loadFromInvoice,
    
    // Validation
    isValid,
    canGenerate,
  };
}
