/**
 * ModalOrchestrator Component
 * 
 * Rend le modal approprié basé sur le context global
 */

'use client';

import { useModal } from '@/lib/contexts/ModalContext';
import { PoolProgressModal, PoolProgressResponse } from './PoolProgressModal';
import { ArrivalModal, ArrivalData } from './ArrivalModal';
import { ExitWarningModal } from './ExitWarningModal';
import { AcceptanceModal } from './AcceptanceModal';
import { ReadinessCheckModal, MissingEquipmentData } from './ReadinessCheckModal';
import { IterationModal, IterationData } from './IterationModal';
import { DiagnosticModal } from './DiagnosticModal';
import { RepairFlowPage } from '../flows/RepairFlowPage';
import { FinalizationFlowPage } from '../flows/FinalizationFlowPage';
import type { FinalizationData } from './FinalizationModal';
import { LogbookWarningModal } from './LogbookWarningModal';

interface ModalOrchestratorProps {
  // Common props for all modals
  incidentId: string;
  techId: string;
  gpsPosition?: { lat: number; lng: number } | null;
  
  // Callbacks for each modal type
  onAcceptanceAccept?: () => Promise<void>;
  onAcceptanceRefuse?: () => void;
  onReadinessReady?: () => Promise<void>;
  onReadinessMissing?: (data: MissingEquipmentData) => Promise<void>;
  onArrivalSubmit?: (data: ArrivalData) => Promise<void>;
  onIterationSubmit?: (data: IterationData) => Promise<void>;
  onDiagnosticVideoSubmit?: (videoUrl: string) => Promise<void>;
  onRepairVideoSubmit?: (videoUrl: string) => Promise<void>;
  onRepairResolution?: (resolved: boolean) => Promise<void>;
  onFinalize?: (data: FinalizationData) => Promise<void>;
  onPoolProgressResponse?: (response: PoolProgressResponse) => Promise<void>;
  onExitReturn?: () => void;
  onExitForce?: () => void;
  onLogbookSubmit?: () => Promise<void>;
  onLogbookForceDepart?: () => void;
}

export function ModalOrchestrator({
  incidentId,
  techId,
  gpsPosition,
  onAcceptanceAccept,
  onAcceptanceRefuse,
  onReadinessReady,
  onReadinessMissing,
  onArrivalSubmit,
  onIterationSubmit,
  onDiagnosticVideoSubmit,
  onRepairVideoSubmit,
  onRepairResolution,
  onFinalize,
  onPoolProgressResponse,
  onExitReturn,
  onExitForce,
  onLogbookSubmit,
  onLogbookForceDepart,
}: ModalOrchestratorProps) {
  const { currentModal, closeModal } = useModal();

  // Acceptance Modal
  if (currentModal.type === 'acceptance') {
    return (
      <AcceptanceModal
        isOpen={true}
        onClose={closeModal}
        incident={currentModal.data?.incident || {
          clientName: 'Client Inconnu',
          problemDescription: 'N/A',
          locationDescription: null,
        }}
        interventionType={currentModal.data?.interventionType}
        onAccept={async () => {
          await onAcceptanceAccept?.();
          closeModal();
        }}
        onRefuse={() => {
          onAcceptanceRefuse?.();
          closeModal();
        }}
      />
    );
  }

  // Readiness Check Modal
  if (currentModal.type === 'readiness') {
    return (
      <ReadinessCheckModal
        isOpen={true}
        onClose={closeModal}
        incident={currentModal.data?.incident || {
          clientName: 'Client Inconnu',
          problemDescription: 'N/A',
        }}
        incidentId={incidentId}
        logbookSubmitted={currentModal.data?.logbookSubmitted}
        onLogbookSubmit={onLogbookSubmit}
        onReady={async () => {
          await onReadinessReady?.();
          closeModal();
        }}
        onMissing={async (data) => {
          await onReadinessMissing?.(data);
          closeModal();
        }}
      />
    );
  }

  // Arrival Modal
  if (currentModal.type === 'arrival') {
    return (
      <ArrivalModal
        key={`arrival-${incidentId}`}
        isOpen={true}
        onClose={closeModal}
        incidentId={incidentId}
        techId={techId}
        gpsPosition={gpsPosition}
        onSubmit={async (data) => {
          await onArrivalSubmit?.(data);
          closeModal();
        }}
      />
    );
  }

  // Diagnostic Modal
  if (currentModal.type === 'diagnostic') {
    // Add problem/cycle to key to avoid stale state when reopening same modal type
    const diagnosticKey = `diagnostic-${incidentId}-${currentModal.data?.problemNumber || 0}-${currentModal.data?.cycleNumber || 0}`;
    return (
      <DiagnosticModal
        key={diagnosticKey}
        isOpen={true}
        onClose={closeModal}
        problemNumber={currentModal.data?.problemNumber || 1}
        cycleNumber={currentModal.data?.cycleNumber || 1}
        problemDescription={currentModal.data?.problemDescription || ''}
        incidentId={incidentId}
        techId={techId}
        gpsPosition={gpsPosition}
        onVideoSubmit={async (videoUrl) => {
          await onDiagnosticVideoSubmit?.(videoUrl);
          closeModal();
        }}
      />
    );
  }

  // Repair Flow (page)
  if (currentModal.type === 'repair') {
    return (
      <RepairFlowPage
        problemNumber={currentModal.data?.problemNumber || 1}
        cycleNumber={currentModal.data?.cycleNumber || 1}
        hypothesis={currentModal.data?.hypothesis || ''}
        incidentId={incidentId}
        techId={techId}
        gpsPosition={gpsPosition}
        onVideoSubmit={async (videoUrl) => {
          await onRepairVideoSubmit?.(videoUrl);
        }}
        onResolutionAnswer={async (resolved) => {
          await onRepairResolution?.(resolved);
          closeModal();
        }}
      />
    );
  }

  // Finalization Flow (page)
  if (currentModal.type === 'finalization') {
    return (
      <FinalizationFlowPage
        incidentId={incidentId}
        techId={techId}
        gpsPosition={gpsPosition}
        problemsSummary={currentModal.data?.problemsSummary || []}
        onFinalize={async (data) => {
          await onFinalize?.(data);
          closeModal();
        }}
      />
    );
  }

  // Iteration Modal
  if (currentModal.type === 'iteration') {
    return (
      <IterationModal
        isOpen={true}
        onClose={closeModal}
        currentMode={currentModal.data?.currentMode || 'diagnostic'}
        iterationNumber={currentModal.data?.iterationNumber || 1}
        onSubmit={async (data) => {
          await onIterationSubmit?.(data);
          closeModal();
        }}
      />
    );
  }

  // Pool Progress Modals (50%, 90%, 100%)
  if (currentModal.type === 'pool-50' || currentModal.type === 'pool-90' || currentModal.type === 'pool-100') {
    const progress = currentModal.type === 'pool-50' ? 50 :
                     currentModal.type === 'pool-90' ? 90 : 100;

    return (
      <PoolProgressModal
        isOpen={true}
        onClose={closeModal}
        progress={progress}
        elapsedMinutes={currentModal.data?.elapsed || 0}
        remainingMinutes={currentModal.data?.remaining || 0}
        iterationCount={currentModal.data?.iterationCount || 0}
        onResponse={async (response) => {
          await onPoolProgressResponse?.(response);
          closeModal();
        }}
      />
    );
  }

  // Exit Warning Modal
  if (currentModal.type === 'exit-warning') {
    return (
      <ExitWarningModal
        isOpen={true}
        onClose={closeModal}
        missingDeliverables={currentModal.data?.missingDeliverables || []}
        onReturn={() => {
          onExitReturn?.();
          closeModal();
        }}
        onForceExit={() => {
          onExitForce?.();
          closeModal();
        }}
      />
    );
  }

  // Logbook Warning Modal
  if (currentModal.type === 'logbook-warning') {
    return (
      <LogbookWarningModal
        isOpen={true}
        onClose={closeModal}
        vehicleId={currentModal.data?.vehicleId}
        isFirstDepartureToday={currentModal.data?.isFirstDepartureToday || false}
        isShiftChange={currentModal.data?.isShiftChange || false}
        onSubmitLogbook={async () => {
          await onLogbookSubmit?.();
          closeModal();
        }}
        onForceDepart={() => {
          onLogbookForceDepart?.();
          closeModal();
        }}
      />
    );
  }

  // No modal to show
  return null;
}
