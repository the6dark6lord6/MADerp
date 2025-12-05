/**
 * ModalContext
 * 
 * Context global pour gérer les modals contextuels
 */

'use client';

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

export type ModalType = 
  | 'acceptance'       // Accept intervention responsibility
  | 'readiness'        // Check if tech has everything before leaving
  | 'arrival'          // Geofence enter - Phase 1 doc
  | 'diagnostic'       // Diagnostic video (new simplified)
  | 'repair'           // Repair video + resolved question (new simplified)
  | 'pool-50'          // 50% pool progress
  | 'pool-90'          // 90% pool warning
  | 'pool-100'         // 100% pool exceeded
  | 'iteration'        // Submit hypothesis/test (deprecated)
  | 'finalization'     // Photos after + report (Phase 4)
  | 'exit-warning'     // Geofence exit without deliverables
  | 'logbook-warning'; // Logbook inspection missing before departure

interface ModalState {
  type: ModalType | null;
  data?: any;
}

interface ModalContextValue {
  // Current modal state
  currentModal: ModalState;
  
  // Actions
  openModal: (type: ModalType, data?: any) => void;
  closeModal: () => void;
  
  // Helpers
  isModalOpen: (type?: ModalType) => boolean;
  isPriorityModalOpen: () => boolean;
}

const ModalContext = createContext<ModalContextValue | undefined>(undefined);
const PRIORITY_MODALS: ModalType[] = ['repair', 'arrival', 'finalization', 'readiness'];

export function ModalProvider({ children }: { children: ReactNode }) {
  const [currentModal, setCurrentModal] = useState<ModalState>({ type: null });

  const openModal = useCallback((type: ModalType, data?: any) => {
    // If a priority modal is open, ignore non-priority modals
    setCurrentModal((prev) => {
      if (PRIORITY_MODALS.includes(prev.type as ModalType) && !PRIORITY_MODALS.includes(type)) {
        return prev;
      }
      return { type, data };
    });
  }, []);

  const closeModal = useCallback(() => {
    setCurrentModal({ type: null });
  }, []);

  const isModalOpen = useCallback((type?: ModalType) => {
    if (type) {
      return currentModal.type === type;
    }
    return currentModal.type !== null;
  }, [currentModal.type]);

  const isPriorityModalOpen = useCallback(() => {
    return PRIORITY_MODALS.includes(currentModal.type as ModalType);
  }, [currentModal.type]);

  return (
    <ModalContext.Provider
      value={{
        currentModal,
        openModal,
        closeModal,
        isModalOpen,
        isPriorityModalOpen,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
}

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within ModalProvider');
  }
  return context;
}
