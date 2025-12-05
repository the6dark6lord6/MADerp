/**
 * Modals Index
 * 
 * Export tous les modals pour import facile
 */

export { BaseModal } from './BaseModal';
export { AcceptanceModal } from './AcceptanceModal';
export { ReadinessCheckModal } from './ReadinessCheckModal';
export type { MissingEquipmentData } from './ReadinessCheckModal';
export { ArrivalModal } from './ArrivalModal';
export type { ArrivalData } from './ArrivalModal';
export { DiagnosticModal } from './DiagnosticModal';
export { RepairModal } from './RepairModal';
export { IterationModal } from './IterationModal'; // Deprecated - use Diagnostic+Repair
export type { IterationData } from './IterationModal';
export { PoolProgressModal } from './PoolProgressModal';
export type { PoolProgressResponse } from './PoolProgressModal';
export { ExitWarningModal } from './ExitWarningModal';
export { FinalizationModal } from './FinalizationModal';
export type { FinalizationData } from './FinalizationModal';
export { ModalOrchestrator } from './ModalOrchestrator';
