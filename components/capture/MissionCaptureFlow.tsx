'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CaptureOverlay, type CaptureMode, type MediaReadyEvent } from '@/components/capture';
import { useCaptureSession, type CaptureStep } from '@/lib/hooks/useCaptureSession';
import type { CaptureSessionSnapshot } from '@/lib/services/capture-session-store';
import { submitCaptureSession } from '@/lib/services/capture-submit';

interface MissionCaptureFlowProps {
  jobId: string;
  incidentId?: string;
  techId: string;
  steps: CaptureStep[];
  title?: string;
  onAutoSubmit?: (snapshot: CaptureSessionSnapshot) => Promise<void> | void;
}

type PrepState = 'idle' | 'preparing' | 'ready' | 'error';

export function MissionCaptureFlow({
  jobId,
  incidentId,
  techId,
  steps,
  title = 'Capture mission',
  onAutoSubmit,
}: MissionCaptureFlowProps) {
  const [prepState, setPrepState] = useState<PrepState>('idle');
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<CaptureMode>('photo');
  const [pendingStep, setPendingStep] = useState<CaptureStep | null>(null);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [networkProfile, setNetworkProfile] = useState<{
    downlink?: number | null;
    saveData?: boolean;
    effectiveType?: string | null;
  }>({ downlink: null, saveData: false, effectiveType: null });
  const [toastVisible, setToastVisible] = useState(false);
  const [toastSuppressed, setToastSuppressed] = useState(false);
  const pendingSubmitRef = useRef<CaptureSessionSnapshot | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const session = useCaptureSession({
    jobId,
    incidentId,
    techId,
    steps,
    onAutoSubmit: (snapshot) => {
      pendingSubmitRef.current = snapshot;
      if (toastSuppressed) {
        void finalizeSubmit(snapshot);
        return;
      }
      setToastVisible(true);
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        if (pendingSubmitRef.current) {
          void finalizeSubmit(pendingSubmitRef.current);
        }
      }, 2000);
    },
    batteryLevel,
    networkProfile,
  });

  const finalizeSubmit = useCallback(
    async (snapshot: CaptureSessionSnapshot) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      setToastVisible(false);
      pendingSubmitRef.current = null;
      if (onAutoSubmit) {
        await onAutoSubmit(snapshot);
        return;
      }
      // Default: fire-and-forget to backend placeholder
      try {
        await submitCaptureSession(snapshot);
      } catch (err) {
        console.warn('Auto-submit failed', err);
      }
    },
    [onAutoSubmit],
  );

  const cancelAutoSubmit = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastVisible(false);
    pendingSubmitRef.current = null;
  }, []);

  // Hydrate network profile
  useEffect(() => {
    const nav = navigator as any;
    const connection = nav?.connection;
    if (!connection) return;
    const update = () =>
      setNetworkProfile({
        downlink: connection.downlink ?? null,
        saveData: connection.saveData ?? false,
        effectiveType: connection.effectiveType ?? null,
      });
    update();
    connection.addEventListener('change', update);
    return () => connection.removeEventListener('change', update);
  }, []);

  // Hydrate battery if available
  useEffect(() => {
    let cancelled = false;
    if ('getBattery' in navigator) {
      (navigator as any)
        .getBattery()
        .then((battery: any) => {
          if (cancelled) return;
          const set = () => setBatteryLevel(battery.level ?? null);
          set();
          battery.addEventListener('levelchange', set);
          return () => battery.removeEventListener('levelchange', set);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, []);

  const requestBaselinePermissions = useCallback(async () => {
    setPrepState('preparing');
    try {
      // Request combined cam/mic once to reduce friction; stop tracks immediately
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      stream.getTracks().forEach((t) => t.stop());
      setPrepState('ready');
      return true;
    } catch (err) {
      console.warn('Baseline permission request failed', err);
      setPrepState('error');
      return false;
    }
  }, []);

  const currentStep = useMemo(() => pendingStep ?? session.currentStep, [pendingStep, session]);

  const openCaptureForStep = useCallback(
    (step: CaptureStep | null) => {
      if (!step) return;
      setPendingStep(step);
      setMode(step.type as CaptureMode);
      setOpen(true);
    },
    [],
  );

  const handleStart = useCallback(async () => {
    const ok = await requestBaselinePermissions();
    if (!ok) return;
    openCaptureForStep(session.currentStep ?? steps[0]);
  }, [openCaptureForStep, requestBaselinePermissions, session.currentStep, steps]);

  const handleMediaReady = useCallback(
    (payload: MediaReadyEvent) => {
      if (!currentStep) return;
      session.handleMediaReady(payload, currentStep.key);
      setOpen(false);
      setPendingStep(null);
      // Auto-avance après capture
      const nextIndex = steps.findIndex((s) => s.key === currentStep.key) + 1;
      const next = steps[nextIndex];
      if (next) {
        setTimeout(() => openCaptureForStep(next), 300);
      }
    },
    [currentStep, openCaptureForStep, session, steps],
  );

  const completionRate = useMemo(() => {
    const done = session.stepStates.filter(
      (s) =>
        s.status === 'queued' ||
        s.status === 'uploaded-preview' ||
        s.status === 'uploaded-quality',
    ).length;
    return Math.round((done / session.stepStates.length) * 100);
  }, [session.stepStates]);

  useEffect(() => {
    // Load suppression flag
    try {
      const stored = localStorage.getItem('mission-autosubmit-hide-toast');
      if (stored === '1') {
        setToastSuppressed(true);
      }
    } catch {
      /* ignore */
    }
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleHideToastForever = useCallback(() => {
    setToastSuppressed(true);
    try {
      localStorage.setItem('mission-autosubmit-hide-toast', '1');
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-white">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm uppercase tracking-wide text-slate-400">{title}</div>
          <div className="text-lg font-semibold">Job {jobId}</div>
        </div>
        <div className="text-right text-xs text-slate-400">
          Réseau: {networkProfile.downlink ?? 'n/a'} Mbps · Batterie:{' '}
          {batteryLevel !== null ? `${Math.round(batteryLevel * 100)}%` : 'n/a'}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="flex-1 rounded-full bg-slate-800">
          <div
            className="h-2 rounded-full bg-blue-500 transition-all"
            style={{ width: `${completionRate}%` }}
          />
        </div>
        <div className="text-xs text-slate-300">{completionRate}%</div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {session.stepStates.map((step) => (
          <div
            key={step.stepKey}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2"
          >
            <div>
              <div className="text-sm font-semibold">{step.label}</div>
              <div className="text-[11px] text-slate-400 uppercase">{step.type}</div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                  step.status === 'queued'
                    ? 'bg-amber-500/20 text-amber-200'
                    : step.status === 'uploaded-quality' || step.status === 'uploaded-preview'
                    ? 'bg-green-500/20 text-green-200'
                    : step.status === 'failed'
                    ? 'bg-red-500/20 text-red-200'
                    : 'bg-slate-700 text-slate-200'
                }`}
              >
                {step.status}
              </span>
              {(step.status === 'pending' || step.status === 'failed') && (
                <button
                  onClick={() => openCaptureForStep(steps.find((s) => s.key === step.stepKey) ?? null)}
                  className="rounded-md border border-slate-700 px-2 py-1 text-[11px] font-semibold hover:bg-slate-800"
                >
                  Capturer
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={handleStart}
          disabled={prepState === 'preparing'}
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-700"
        >
          {prepState === 'idle' && 'Préparer la mission'}
          {prepState === 'preparing' && 'Demande permissions…'}
          {prepState === 'ready' && 'Continuer la capture'}
          {prepState === 'error' && 'Réessayer permissions'}
        </button>

        {session.hasPendingUploads && (
          <div className="rounded-md border border-amber-500/60 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            Uploads en cours ou offline (auto-submit actif).
          </div>
        )}
        {session.hasFailures && (
          <div className="rounded-md border border-red-500/60 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            Des échecs sont présents (retenter).
          </div>
        )}
      </div>

      {toastVisible && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          <div className="font-semibold">Soumission en cours…</div>
          <div className="text-xs text-amber-200">Auto-submit dans 2s</div>
          <button
            onClick={cancelAutoSubmit}
            className="rounded-md border border-amber-400/70 px-2 py-1 text-xs font-semibold hover:bg-amber-500/20"
          >
            Annuler
          </button>
          {!toastSuppressed && (
            <button
              onClick={handleHideToastForever}
              className="rounded-md border border-amber-400/70 px-2 py-1 text-xs font-semibold hover:bg-amber-500/20"
            >
              Ne plus afficher
            </button>
          )}
        </div>
      )}

      <CaptureOverlay
        open={open}
        mode={mode}
        onClose={() => setOpen(false)}
        onMediaReady={handleMediaReady}
        label={currentStep?.label ?? 'Capture'}
        requiredPhotoLabels={currentStep?.type === 'photo' ? [currentStep.label] : undefined}
        minPhotos={1}
        maxPhotos={1}
        videoDuration={{ min: 10, max: 300 }}
        autoStart
        autoSubmit
      />
    </div>
  );
}
