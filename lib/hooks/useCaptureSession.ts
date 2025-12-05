import { useCallback, useEffect, useMemo, useState } from 'react';
import { nanoid } from 'nanoid';
import { useUploadQueue } from './useUploadQueue';
import {
  type CaptureSessionSnapshot,
  type CaptureStepState,
  type CaptureStepStatus,
  clearCaptureSession,
  loadCaptureSession,
  saveCaptureSession,
} from '@/lib/services/capture-session-store';
import { buildPhotoVariants } from '@/lib/services/media-variants';
import { type MediaReadyEvent } from '@/components/capture';

export type CaptureItemType = 'photo' | 'video' | 'audio';

export interface CaptureStep {
  key: string;
  type: CaptureItemType;
  label: string;
  required?: boolean;
}

export interface CaptureSessionOptions {
  jobId: string;
  incidentId?: string;
  techId: string;
  steps: CaptureStep[];
  onAutoSubmit?: (snapshot: CaptureSessionSnapshot) => Promise<void> | void;
  networkProfile?: { downlink?: number | null; saveData?: boolean; effectiveType?: string | null };
  batteryLevel?: number | null;
}

const now = () => Date.now();

const statusOrder: Record<CaptureStepStatus, number> = {
  pending: 0,
  captured: 1,
  queued: 2,
  'uploaded-preview': 3,
  'uploaded-quality': 4,
  failed: -1,
};

function inferShouldSendQuality(
  network?: CaptureSessionOptions['networkProfile'],
  battery?: number | null,
): boolean {
  if (battery !== null && battery < 0.15) return false;
  if (network?.saveData) return false;
  const downlink = network?.downlink ?? null;
  if (downlink !== null && downlink < 0.5) return false;
  const effective = network?.effectiveType;
  if (effective === 'slow-2g' || effective === '2g') return false;
  return true;
}

function initState(steps: CaptureStep[]): CaptureStepState[] {
  return steps.map((step) => ({
    stepKey: step.key,
    type: step.type,
    label: step.label,
    required: step.required ?? true,
    status: 'pending',
    createdAt: now(),
    updatedAt: now(),
  }));
}

function mergePersisted(
  steps: CaptureStep[],
  snapshot: CaptureSessionSnapshot | null,
): CaptureStepState[] {
  if (!snapshot) return initState(steps);
  return steps.map((step) => {
    const existing = snapshot.steps.find((s) => s.stepKey === step.key);
    if (!existing) {
      return {
        stepKey: step.key,
        type: step.type,
        label: step.label,
        required: step.required ?? true,
        status: 'pending',
        createdAt: now(),
        updatedAt: now(),
      };
    }
    return { ...existing, label: step.label, type: step.type, required: step.required ?? true };
  });
}

export function useCaptureSession({
  jobId,
  incidentId,
  techId,
  steps,
  onAutoSubmit,
  networkProfile,
  batteryLevel,
}: CaptureSessionOptions) {
  const {
    items: uploadItems,
    enqueue,
    hasPending,
    isUploading,
    hasFailures,
    retry,
    remove,
  } = useUploadQueue();

  const [stepStates, setStepStates] = useState<CaptureStepState[]>(() => initState(steps));
  const [restored, setRestored] = useState(false);
  const shouldSendQuality = useMemo(
    () => inferShouldSendQuality(networkProfile, batteryLevel),
    [networkProfile, batteryLevel],
  );

  // Load persisted state
  useEffect(() => {
    let active = true;
    loadCaptureSession(jobId)
      .then((snapshot) => {
        if (!active) return;
        setStepStates(mergePersisted(steps, snapshot));
        setRestored(true);
      })
      .catch((err) => console.warn('Capture session restore failed', err));
    return () => {
      active = false;
    };
  }, [jobId, steps]);

  // Persist on change
  useEffect(() => {
    if (!restored) return;
    const snapshot: CaptureSessionSnapshot = {
      jobId,
      incidentId: incidentId ?? jobId,
      steps: stepStates,
      updatedAt: now(),
    };
    saveCaptureSession(snapshot).catch((err) =>
      console.warn('Capture session persist failed', err),
    );
  }, [jobId, incidentId, stepStates, restored]);

  const currentStep = useMemo(() => {
    return stepStates.find(
      (step) =>
        step.status === 'pending' ||
        step.status === 'captured' ||
        step.status === 'failed',
    );
  }, [stepStates]);

  // Update statuses based on upload queue progress (succeeded => uploaded-preview/quality)
  useEffect(() => {
    const succeeded = uploadItems.filter((item) => item.status === 'succeeded');
    if (succeeded.length === 0) return;

    setStepStates((prev) => {
      let changed = false;
      const updated = prev.map((step) => {
        const matchPreview = succeeded.find(
          (item) =>
            item.options.metadata &&
            (item.options.metadata as any).stepKey === step.stepKey &&
            (item.options.metadata as any).variant === 'preview',
        );
        const matchQuality = succeeded.find(
          (item) =>
            item.options.metadata &&
            (item.options.metadata as any).stepKey === step.stepKey &&
            (item.options.metadata as any).variant === 'quality',
        );

        if (!matchPreview && !matchQuality) return step;

        const next: CaptureStepState = { ...step };
        if (matchPreview) {
          next.status =
            statusOrder[next.status] >= statusOrder['uploaded-preview']
              ? next.status
              : 'uploaded-preview';
          next.previewMediaId = matchPreview.result?.mediaId ?? next.previewMediaId;
          next.updatedAt = now();
          changed = true;
        }
        if (matchQuality) {
          next.status =
            statusOrder[next.status] >= statusOrder['uploaded-quality']
              ? next.status
              : 'uploaded-quality';
          next.qualityMediaId = matchQuality.result?.mediaId ?? next.qualityMediaId;
          next.updatedAt = now();
          changed = true;
        }
        return next;
      });
      return changed ? updated : prev;
    });
  }, [uploadItems]);

  // Mark failures to allow retry UI
  useEffect(() => {
    const failed = uploadItems.filter((item) => item.status === 'failed');
    if (failed.length === 0) return;
    setStepStates((prev) => {
      let changed = false;
      const updated = prev.map((step) => {
        const match = failed.find(
          (item) =>
            item.options.metadata &&
            (item.options.metadata as any).stepKey === step.stepKey,
        );
        if (!match) return step;
        changed = true;
        return { ...step, status: 'failed', updatedAt: now() };
      });
      return changed ? updated : prev;
    });
  }, [uploadItems]);

  const markFailed = useCallback((stepKey: string) => {
    setStepStates((prev) =>
      prev.map((step) =>
        step.stepKey === stepKey ? { ...step, status: 'failed', updatedAt: now() } : step,
      ),
    );
  }, []);

  const handleMediaReady = useCallback(
    async (event: MediaReadyEvent, stepKey: string) => {
      const step = steps.find((s) => s.key === stepKey);
      if (!step) {
        console.warn('Unknown step', stepKey);
        return;
      }

      const clientId = event.clientId ?? nanoid();
      const metadataBase = {
        ...event.metadata,
        stepKey,
        jobId,
        variant: 'preview',
        clientId,
      };

      // Always enqueue preview variant
      enqueue({
        file: event.blob,
        options: {
          type: step.type,
          incidentId: incidentId ?? jobId,
          techId,
          category: step.key,
          jobId,
          stepKey: step.key,
          variant: 'preview',
          metadata: metadataBase,
          originalFilename: `${step.type}-${step.key}-preview-${Date.now()}.bin`,
        },
        clientId,
        label: event.label ?? step.label,
        onComplete: undefined,
      });

      let qualityBlob: Blob | null = null;
      if (step.type === 'photo') {
        try {
          const variants = await buildPhotoVariants(event.blob);
          qualityBlob = variants.quality;
        } catch (err) {
          console.warn('Photo variant build failed, fallback to original as quality', err);
          qualityBlob = event.blob;
        }
      } else {
        qualityBlob = event.blob;
      }

      if (qualityBlob && shouldSendQuality) {
        enqueue({
          file: qualityBlob,
          options: {
            type: step.type,
            incidentId: incidentId ?? jobId,
            techId,
            category: step.key,
            jobId,
            stepKey: step.key,
            variant: 'quality',
            metadata: { ...metadataBase, variant: 'quality' },
            originalFilename: `${step.type}-${step.key}-quality-${Date.now()}.bin`,
          },
          clientId,
          label: event.label ?? step.label,
        });
      }

      setStepStates((prev) =>
        prev.map((s) =>
          s.stepKey === stepKey
            ? {
                ...s,
                status: 'queued',
                clientId,
                updatedAt: now(),
              }
            : s,
        ),
      );
    },
    [enqueue, jobId, steps, techId, shouldSendQuality],
  );

  // Auto-submit when everything is at least queued
  useEffect(() => {
    const requiredSteps = stepStates.filter((s) => s.required !== false);
    const target = requiredSteps.length > 0 ? requiredSteps : stepStates;
    const allQueuedOrUploaded = target.every(
      (s) =>
        s.status === 'queued' ||
        s.status === 'uploaded-preview' ||
        s.status === 'uploaded-quality',
    );
    if (!allQueuedOrUploaded) return;
    const snapshot: CaptureSessionSnapshot = {
      jobId,
      incidentId: incidentId ?? jobId,
      steps: stepStates,
      updatedAt: now(),
    };
    onAutoSubmit?.(snapshot);
  }, [jobId, incidentId, onAutoSubmit, stepStates]);

  const clearSession = useCallback(() => {
    clearCaptureSession(jobId).catch((err) => console.warn('Clear session failed', err));
    setStepStates(initState(steps));
  }, [jobId, steps]);

  return {
    stepStates,
    currentStep,
    hasPendingUploads: hasPending || isUploading,
    hasFailures,
    enqueue,
    retry,
    remove,
    markFailed,
    handleMediaReady,
    clearSession,
  };
}
