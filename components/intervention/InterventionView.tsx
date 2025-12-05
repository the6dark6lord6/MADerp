/**
 * InterventionView Component
 * 
 * Composant principal avec système de prompts contextuels
 */

'use client';
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useState, useRef, useMemo } from 'react';
import { nanoid } from 'nanoid';
import { useIntervention } from '@/lib/hooks/useIntervention';
import { useInterventionPrompts } from '@/lib/hooks/useInterventionPrompts';
import { useIncidentData } from '@/lib/hooks/useIncidentData';
import { useGeofenceDetection } from '@/lib/hooks/useGeofenceDetection';
import { usePhaseTimer } from '@/lib/hooks/usePhaseTimer';
import { useShowDebugTools } from '@/lib/contexts/DevModeContext';
import { ModalProvider, useModal } from '@/lib/contexts/ModalContext';
import { InterventionBreadcrumb } from './InterventionBreadcrumb';
import { PhaseTimer } from './PhaseTimer';
import { PhaseTimerCompact } from './PhaseTimerCompact';
import { getActiveTimer, getCompletedStates, getPhaseLabel } from '@/lib/utils/phase-helpers';
import type { InterventionState } from '@/lib/services/intervention-state-machine';
import { ArrivalData } from '@/components/modals/ArrivalModal';
import { MissingEquipmentData } from '@/components/modals/ReadinessCheckModal';
import { IterationData } from '@/components/modals/IterationModal';
import { FinalizationData } from '@/components/modals/FinalizationModal';
import { type MediaData } from '@/components/media';
import {
  CaptureOverlay,
  MissionCaptureFlow,
  type CaptureMode,
  type MediaReadyEvent,
} from '@/components/capture';
import { useUploadQueue } from '@/lib/hooks/useUploadQueue';
import { useNavigationGuards } from '@/lib/hooks/useNavigationGuards';
import { useIncidentFeed } from '@/lib/hooks/useIncidentFeed';
import { IncidentConversationCard } from './IncidentConversationCard';
import { IncidentFeedComposer } from './IncidentFeedComposer';
import { submitCaptureSession } from '@/lib/services/capture-submit';

const ASSESSMENT_LABELS = [
  'Coin Avant Gauche',
  'Coin Avant Droit',
  'Coin Arriere Gauche',
  'Coin Arriere Droit',
  'VIN ou No unité',
  'Odomètre',
] as const;

const normalizeLabel = (value?: string | null) =>
  (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const labelsEqual = (a?: string | null, b?: string | null) => normalizeLabel(a) === normalizeLabel(b);

interface InterventionViewProps {
  incidentId: string;
  techId: string;
}

function InterventionViewContent({ incidentId, techId }: InterventionViewProps) {
  const { openModal } = useModal();
  const showDebugTools = useShowDebugTools();
  const [repairVideoUrl, setRepairVideoUrl] = useState<string | null>(null);
  const [missingFormOpen, setMissingFormOpen] = useState(false);
  const [missingCategory, setMissingCategory] = useState<MissingEquipmentData['category']>('tool');
  const [missingDescription, setMissingDescription] = useState('');
  const [missingSource, setMissingSource] = useState<MissingEquipmentData['sourceOption']>('store_local');
  const [missingEtaMinutes, setMissingEtaMinutes] = useState(30);
  const [assessingPhotos, setAssessingPhotos] = useState<MediaData[]>([]);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [captureMode, setCaptureMode] = useState<CaptureMode>('photo');
  const [captureTarget, setCaptureTarget] = useState<'assessing' | 'diagnostic' | 'repair' | 'final' | null>(null);
  const [captureRequiredLabels, setCaptureRequiredLabels] = useState<string[] | undefined>(undefined);
  const [captureMinPhotos, setCaptureMinPhotos] = useState(1);
  const [captureMaxPhotos, setCaptureMaxPhotos] = useState(1);
  const [diagUploadClientId, setDiagUploadClientId] = useState<string | null>(null);
  const [uiWarnings, setUiWarnings] = useState<string[]>([]);
  const [urgentAcked, setUrgentAcked] = useState(false);
  const handleDrift = useCallback(() => setUrgentAcked(false), []);
  const mediaStorageKey = useMemo(() => `intervention_media_${incidentId}`, [incidentId]);

  const {
    items: uploadItems,
    enqueue: enqueueUpload,
    hasPending: queueHasPending,
    isUploading: queueIsUploading,
    hasFailures: queueHasFailures,
    retry: retryUpload,
    remove: removeUpload,
  } = useUploadQueue();

  // Incident de référence (position / données)
  const { incident, loading: incidentLoading } = useIncidentData(incidentId);
  
  const {
    // State
    state: rawState,
    context,
    isActive,
    
    // Actions
    executeTransition,
    refresh,
    
    // GPS
    position,
    tracking,
    distanceToTarget,
    etaMinutes,
    lastHeartbeatAt,
    driftAlert,
    
    // Pool timer
    poolTimer,
    
    // Iterations
    iterations,
    nextIterationNumber,
    iterationCount,
    outcomeCount,
    submitIteration,
    
    // Helpers
    canStartPool,
    canFinalize,
    
    // Meta
    loading,
    error,
    warnings: stateWarnings,
  } = useIntervention({
    incidentId,
    techId,
    targetPosition: incident ? { lat: incident.lat, lng: incident.lng } : null,
  });

  // Normalize state to avoid undefined before hook resolves
  const state: InterventionState = rawState ?? 'PENDING_ACCEPTANCE';
  const phaseOrder: InterventionState[] = [
    'PENDING_ACCEPTANCE',
    'PREPARATION',
    'TRAVELING_TO_SITE',
    'ASSESSING',
    'DIAGNOSING',
    'REPAIRING',
    'FINALIZING',
    'TRAVELING_TO_BASE',
    'COMPLETED',
  ];
  const [activePhase, setActivePhase] = useState<InterventionState>(state);
  const [diagnosticVideoUrl, setDiagnosticVideoUrl] = useState<string | null>(null);
  const [repairOutcome, setRepairOutcome] = useState<'yes' | 'no' | 'fail' | null>(null);
  const [finalizationPhotos, setFinalizationPhotos] = useState<MediaData[]>([]);
  const [uiReset, setUiReset] = useState(false);

  // Detect if tech is in geofence zone
  // En dev, on coupe le GPS réel pour éviter les conflits; sinon on utilise la position réelle.
  const effectiveTechPosition = showDebugTools ? null : position;

  const { isInZone, distance, drifted } = useGeofenceDetection({
    techPosition: effectiveTechPosition,
    targetPosition: incident ? { lat: incident.lat, lng: incident.lng } : null,
    radiusMeters: 250, // 250m radius
    driftThresholdMeters: 200,
    onDrift: handleDrift,
  });
  const [accepting, setAccepting] = useState(false);

  // Calculate deliverables status
  const hasRequiredDeliverables = true; // Will be calculated based on state
  const missingDeliverables: string[] = [];

  // Get active timer for current phase (MUST be before any returns)
  const activeTimer = getActiveTimer(state, context);
  
  // Real-time timer updates (MUST be before any returns)
  const timer = usePhaseTimer(
    activeTimer?.startTime || null,
    activeTimer?.deadlineTime || null
  );
  const bankMinutes = context?.globalTimeBankMinutes ?? 0;
  const extraMinutesUsed = context?.extraMinutesUsed ?? 0;
  const overageMinutes = timer.remainingMinutes < 0 ? Math.abs(timer.remainingMinutes) : 0;
  const liveDistance = distanceToTarget ?? distance;
  const showUrgentBadge = (driftAlert || drifted) && !urgentAcked;
  const formattedDistance =
    liveDistance !== null && liveDistance !== undefined
      ? liveDistance >= 1000
        ? `${(liveDistance / 1000).toFixed(1)} km`
        : `${Math.round(liveDistance)} m`
      : null;
  
  // Completed states for breadcrumb (not a hook, just calculation)
  const completedStates = getCompletedStates(activePhase);

  const isPoolPhaseState = state === 'DIAGNOSING' || state === 'REPAIRING';
  const isCompletedPhase = activePhase === 'COMPLETED';
  const hasAssignedTech = Boolean(incident?.assignedTechId);
  const isAssignedToCurrentTech = hasAssignedTech && incident?.assignedTechId === techId;
  const showAssignmentLock = hasAssignedTech && !isAssignedToCurrentTech && !isCompletedPhase;
  const showQuickActions = isAssignedToCurrentTech && !isCompletedPhase;

  // Sync activePhase with current state when it changes
  useEffect(() => {
    setActivePhase(state);
  }, [state]);

  // Setup contextual prompts with REAL data
  const prompts = useInterventionPrompts({
    state,
    position,
    isInZone, // ✅ Now calculated from real GPS
    poolProgress: poolTimer?.progress || 0,
    poolElapsedMinutes: poolTimer?.elapsedMinutes || 0,
    poolRemainingMinutes: poolTimer?.timeRemaining || 0,
    hasRequiredDeliverables,
    missingDeliverables,
    iterationCount,
    onPoolPrompt: (progress) => {
      console.info(`🎯 AUTOMATIC: Pool ${progress}% modal opened`);
    },
    onArrivalPrompt: () => {
      console.info(`📍 AUTOMATIC: Arrival modal opened (entered zone at ${distance?.toFixed(0)}m)`);
    },
    onExitWarning: () => {
      console.info(`⚠️ AUTOMATIC: Exit warning modal opened`);
    },
  });

  const {
    entries: feedEntries,
    loading: feedLoading,
    error: feedError,
    refresh: refreshFeed,
  } = useIncidentFeed(incidentId);

  const postFeed = useCallback(
    async (payload: {
      entryType: 'note' | 'media' | 'state_change' | 'system_alert' | 'question' | 'answer' | 'ai_summary';
      contentText?: string | null;
      contentJson?: any;
      attachments?: any[];
      visibility?: Array<'tech' | 'dispatcher' | 'admin' | 'client'>;
    }) => {
      const normalizedAttachments = Array.isArray(payload.attachments)
        ? payload.attachments.reduce((acc: any[], att: any, idx: number) => {
            if (!att) return acc;
            const url = att.url || att.href;
            if (!url) return acc;
            const type = att.type || att.kind || 'photo';
            const title = att.title || att.label || att.name || payload.contentText || `Media ${idx + 1}`;
            const key = `${type}-${url}-${title}`;
            if (acc.some((item) => `${item.type}-${item.url}-${item.title}` === key)) {
              return acc;
            }
            acc.push({ ...att, url, type, title, label: att.label || att.title || att.name || undefined });
            return acc;
        }, [])
        : undefined;

      const normalizedContentJson = {
        ...(payload.contentJson || {}),
      };

      if (normalizedAttachments && normalizedAttachments.length && !normalizedContentJson.photos) {
        normalizedContentJson.photos = normalizedAttachments.map((att) => att.url);
      }
      if (normalizedAttachments && normalizedAttachments.length && !normalizedContentJson.attachments) {
        normalizedContentJson.attachments = normalizedAttachments;
      }

      const finalPayload = {
        ...payload,
        contentJson: normalizedContentJson,
        attachments: normalizedAttachments && normalizedAttachments.length ? normalizedAttachments : undefined,
        visibility: payload.visibility && payload.visibility.length ? payload.visibility : ['tech', 'dispatcher', 'admin'],
      };

      try {
        await fetch(`/api/intervention/${incidentId}/feed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(finalPayload),
        });
      } catch (err) {
        console.warn('Feed post failed', err);
      }
    },
    [incidentId],
  );

  

  // Problems list (from context or fallback single problem)
  const problems = useMemo(() => {
    const raw =
      context?.problems && (context.problems as any[]).length > 0
        ? (context.problems as any[])
        : [
            {
              problemNumber: 1,
              type_bris: context?.problemDescription || incident?.problemDescription || 'Probleme',
              description: context?.problemDescription || incident?.problemDescription || 'Probleme a definir',
              cycles: [],
              resolved: false,
            },
          ];

    return raw.map((p, idx) => ({
      ...p,
      problemNumber:
        typeof (p as any)?.problemNumber === 'number' ? (p as any).problemNumber : idx + 1,
      description:
        (p as any)?.description ||
        (p as any)?.type_bris ||
        context?.problemDescription ||
        incident?.problemDescription ||
        'Probleme',
      cycles: Array.isArray((p as any)?.cycles) ? (p as any).cycles : [],
      resolved: Boolean((p as any)?.resolved),
    }));
  }, [context?.problemDescription, context?.problems, incident?.problemDescription]);

  const [activeProblemIndex, setActiveProblemIndex] = useState(0);
  useEffect(() => {
    if (!problems.length) return;
    const targetNumber = context?.currentProblemNumber;
    if (targetNumber) {
      const targetIdx = problems.findIndex((p: any) => p.problemNumber === targetNumber);
      if (targetIdx >= 0 && targetIdx !== activeProblemIndex) {
        setActiveProblemIndex(targetIdx);
        return;
      }
    }
    if (activeProblemIndex >= problems.length) {
      setActiveProblemIndex(0);
    }
  }, [activeProblemIndex, context?.currentProblemNumber, problems]);

  const activeProblem = problems[activeProblemIndex] ?? problems[0];

  const uploadBlocking = queueHasPending || queueIsUploading;
  const currentProblemNumber =
    typeof (activeProblem as any)?.problemNumber === 'number'
      ? (activeProblem as any).problemNumber
      : activeProblemIndex + 1;
  const currentCycleNumber =
    context?.currentCycleNumber ||
    (Array.isArray((activeProblem as any)?.cycles) && (activeProblem as any).cycles.length
      ? (activeProblem as any).cycles[(activeProblem as any).cycles.length - 1].cycleNumber
      : 1);
  const problemsSummary = useMemo(
    () =>
      problems.map((p: any, idx: number) => ({
        problemNumber: typeof p.problemNumber === 'number' ? p.problemNumber : idx + 1,
        description: p.description || p.type_bris || 'Probleme',
        cyclesCount: Array.isArray(p.cycles) ? p.cycles.length : 0,
        resolved: Boolean(p.resolved),
      })),
    [problems],
  );
  const allProblemsResolved =
    problemsSummary.length > 0 && problemsSummary.every((p) => p.resolved);
  const resolvedProblemsCount = problemsSummary.filter((p) => p.resolved).length;
  const breadcrumbProblemMeta = useMemo(
    () => ({
      totalProblems: problems.length,
      resolvedProblems: resolvedProblemsCount,
      currentProblemNumber,
      currentCycleNumber: currentCycleNumber || 1,
    }),
    [problems.length, resolvedProblemsCount, currentProblemNumber, currentCycleNumber],
  );

  const missingAssessmentLabels = useMemo(
    () =>
      ASSESSMENT_LABELS.filter(
        (label) => !assessingPhotos.some((p) => labelsEqual(p.label || (p.metadata as any)?.label, label))
      ),
    [assessingPhotos],
  );
  const finalPhotoLabels = useMemo(() => {
    const source = problemsSummary && problemsSummary.length
      ? problemsSummary.filter((p) => p.resolved) || problemsSummary
      : [];
    const effective = source.length ? source : [];
    return effective.map((p: any, idx: number) => {
      const desc = p.description || p.type_bris || 'Bris';
      const num = p.problemNumber || idx + 1;
      return `Bris ${num} - ${desc} (photo après réparation)`;
    });
  }, [problemsSummary]);
  const backendFinalPhotos = useMemo(
    () => (Array.isArray(context?.finalPhotos) ? (context.finalPhotos as string[]).filter(Boolean) : []),
    [context?.finalPhotos],
  );
  const hasBackendFinalPhotos =
    backendFinalPhotos.length >= finalPhotoLabels.length && finalPhotoLabels.length > 0;
  const missingFinalLabels = useMemo(() => {
    if (hasBackendFinalPhotos) return [];
    const coveredLabels = new Set(
      finalizationPhotos
        .map((p) => p.label || (p.metadata as any)?.label)
        .filter(Boolean)
        .map((label) => normalizeLabel(label as string)),
    );
    const remaining = finalPhotoLabels.slice(backendFinalPhotos.length);
    return remaining.filter((label) => !coveredLabels.has(normalizeLabel(label)));
  }, [backendFinalPhotos, finalPhotoLabels, finalizationPhotos, hasBackendFinalPhotos]);
  const effectiveFinalizationPhotoUrls = useMemo(() => {
    const localUrls = finalizationPhotos.map((p) => p.url).filter(Boolean);
    if (backendFinalPhotos.length) {
      const merged = [...backendFinalPhotos];
      localUrls.forEach((url) => {
        if (url && !merged.includes(url)) {
          merged.push(url);
        }
      });
      return merged;
    }
    return localUrls;
  }, [backendFinalPhotos, finalizationPhotos]);

  const missionCaptureSteps = useMemo(
    () => [
      { key: 'coin-av-g', type: 'photo' as const, label: 'Coin avant gauche', required: true },
      { key: 'coin-av-d', type: 'photo' as const, label: 'Coin avant droit', required: true },
      { key: 'coin-ar-g', type: 'photo' as const, label: 'Coin arrière gauche', required: true },
      { key: 'coin-ar-d', type: 'photo' as const, label: 'Coin arrière droit', required: true },
      { key: 'vin', type: 'photo' as const, label: 'VIN / Unité', required: true },
      { key: 'odo', type: 'photo' as const, label: 'Odomètre', required: true },
      { key: 'video-diag', type: 'video' as const, label: 'Vidéo diagnostic', required: false },
      { key: 'audio-note', type: 'audio' as const, label: 'Note vocale', required: false },
    ],
    [],
  );

  useEffect(() => {
    try {
      const stored = typeof window !== 'undefined' ? localStorage.getItem(mediaStorageKey) : null;
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed.assessing) && parsed.assessing.length) {
          const ordered = ASSESSMENT_LABELS.map((label) => {
            const found = parsed.assessing.find((p: any) =>
              labelsEqual(p.label || (p.metadata as any)?.label, label)
            );
            if (!found) return null;
            return { ...found, label };
          }).filter(Boolean) as MediaData[];
          setAssessingPhotos(ordered);
        }
        if (parsed.diagnosticVideoUrl) {
          setDiagnosticVideoUrl(parsed.diagnosticVideoUrl);
        }
        if (Array.isArray(parsed.finalizationPhotos) && parsed.finalizationPhotos.length) {
          setFinalizationPhotos(parsed.finalizationPhotos);
        }
        if (parsed.repairVideoUrl) {
          setRepairVideoUrl(parsed.repairVideoUrl);
        }
      }
    } catch (err) {
      console.warn('Failed to restore media state', err);
    }
  }, [mediaStorageKey]);

  useNavigationGuards({
    isDirty: queueHasPending || queueHasFailures,
    hasActiveUploads: queueIsUploading,
    captureOpen,
    message: 'Uploads en cours ou en échec. Confirme avant de quitter.',
  });

  useEffect(() => {
    if (stateWarnings && stateWarnings.length) {
      setUiWarnings(stateWarnings);
    }
  }, [stateWarnings]);

  useEffect(() => {
    if (driftAlert || drifted) {
      setUrgentAcked(false);
    }
  }, [driftAlert, drifted]);

  const handleCaptureReady = useCallback(
    (payload: MediaReadyEvent) => {
      const clientId = payload.clientId || nanoid();
      const timestamp =
        payload.metadata.timestamp instanceof Date
          ? payload.metadata.timestamp.toISOString()
          : payload.metadata.timestamp;

      enqueueUpload({
        file: payload.blob,
        options: {
          type: payload.type,
          incidentId,
          techId,
          metadata: {
            ...payload.metadata,
            timestamp,
            phase: activePhase,
            label: payload.label,
          },
        },
        clientId,
        label: payload.label || payload.type,
        phase: activePhase,
        onComplete: async (url: string) => {
          // Persist to backend as soon as upload succeeds
          const phasePayload: any = {};
          if (captureTarget === 'assessing' && payload.label) {
            const updated = assessingPhotos
              .filter((p) => !labelsEqual(p.label, payload.label))
              .concat({
                id: clientId,
                type: 'photo',
                url,
                timestamp: new Date(),
                label: payload.label,
              });
            const orderedMedia = ASSESSMENT_LABELS.map((label) => {
              const found = updated.find((p) => labelsEqual(p.label, label));
              if (!found) return null;
              return { ...found, label };
            }).filter(Boolean) as MediaData[];
            const orderedUrls = orderedMedia.map((p) => p.url);
            phasePayload.phase = 'assessing';
            phasePayload.photos = orderedUrls;
            setAssessingPhotos(orderedMedia);
            // Post to feed (media message)
            await postFeed({
              entryType: 'media',
              contentText: `Photo arriv\u00e9e - ${payload.label}`,
              attachments: [{ type: 'photo', url, title: payload.label }],
            });
          }
          if (captureTarget === 'diagnostic') {
            phasePayload.phase = 'diagnostic';
            phasePayload.videoUrl = url;
            setDiagnosticVideoUrl(url);
            await postFeed({
              entryType: 'media',
              contentText: 'Vid\u00e9o diagnostic',
              attachments: [{ type: 'video', url, title: 'Diagnostic' }],
            });
          }
          if (captureTarget === 'final') {
            phasePayload.phase = 'final';
            const updated = finalizationPhotos
              .filter((p) => !labelsEqual(p.label, payload.label))
              .concat({
                id: clientId,
                type: 'photo',
                url,
                timestamp: new Date(),
                label: payload.label,
              });
            phasePayload.photos = updated.map((p) => p.url);
            setFinalizationPhotos(updated);
            await postFeed({
              entryType: 'media',
              contentText: payload.label || 'Photo finalisation',
              attachments: [{ type: 'photo', url, title: payload.label || 'Finalisation' }],
            });
          }
          if (captureTarget === 'repair') {
            const selectedOutcome = repairOutcome;
            phasePayload.phase = 'repair';
            phasePayload.videoUrl = url;
            setRepairVideoUrl(url);
            if (selectedOutcome) {
              const outcomeLabel =
                selectedOutcome === 'yes'
                  ? 'R\u00e9paration compl\u00e9t\u00e9e'
                  : selectedOutcome === 'no'
                  ? 'R\u00e9paration non compl\u00e9t\u00e9e'
                  : 'R\u00e9paration abandonn\u00e9e / \u00e9chec';
              await postFeed({
                entryType: 'media',
                contentText: `${outcomeLabel} - vid\u00e9o`,
                attachments: [{ type: 'video', url, title: 'R\u00e9paration' }],
              });
            }
          }
          if (phasePayload.phase) {
            await fetch(`/api/intervention/${incidentId}/media`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(phasePayload),
            }).catch((err) => console.warn('Persist media failed', err));
          }
        },
      });
    },
    [
      activePhase,
      captureTarget,
      enqueueUpload,
      incidentId,
      postFeed,
      techId,
      assessingPhotos,
      repairOutcome,
      finalizationPhotos,
    ],
  );

  const guardUploads = useCallback(() => {
    if (uploadBlocking) {
      alert('Attends la fin des uploads avant de continuer.');
      return true;
    }
    if (queueHasFailures) {
      alert('Certains uploads ont échoué. Retente ou supprime avant de continuer.');
      return true;
    }
    return false;
  }, [queueHasFailures, uploadBlocking]);

  const repairSubmitDisabled =
    !repairVideoUrl || !repairOutcome || uploadBlocking || queueHasFailures;

  const startAssessmentCapture = useCallback(
    (label: string) => {
      if (guardUploads()) return;
      setCaptureTarget('assessing');
      setCaptureMode('photo');
      setCaptureRequiredLabels([label]);
      setCaptureMinPhotos(1);
      setCaptureMaxPhotos(1);
      setCaptureOpen(true);
    },
    [guardUploads],
  );

  // Sync succeeded uploads into local media lists
  useEffect(() => {
    uploadItems.forEach((item) => {
      if (item.status !== 'succeeded' || !item.result?.url) {
        return;
      }
      if (
        item.options.type === 'photo' &&
        (item.phase === 'ASSESSING' || item.phase === 'assessing') &&
        item.clientId
      ) {
        setAssessingPhotos((prev) => {
          const existing = prev.find(
            (p) => p.id === item.clientId || labelsEqual(p.label, item.label)
          );
          const media: MediaData = {
            id: item.clientId || item.id,
            type: 'photo',
            url: item.result?.url || existing?.url || '',
            timestamp: new Date(Date.now()),
            label: item.label,
            metadata: {},
          };
          if (existing) {
            return prev.map((p) => (p.id === existing.id ? media : p));
          }
          return [...prev, media];
        });
      }
      if (
        item.options.type === 'video' &&
        (item.phase === 'DIAGNOSING' || item.phase === 'diagnostic')
      ) {
        if (item.result?.url) {
          setDiagnosticVideoUrl(item.result.url);
          postFeed({
            entryType: 'media',
            contentText: 'Vid\u00e9o diagnostic',
            attachments: [{ type: 'video', url: item.result.url, title: 'Diagnostic' }],
          });
        }
        setDiagUploadClientId(null);
      }
      if (
        item.options.type === 'video' &&
        (item.phase === 'REPAIRING' || item.phase === 'repair')
      ) {
        if (item.result?.url) {
          setRepairVideoUrl(item.result.url);
        }
      }
      if (
        item.options.type === 'photo' &&
        (item.phase === 'FINALIZING' || item.phase === 'final')
      ) {
        setFinalizationPhotos((prev) => {
          const label = item.label;
          const media: MediaData = {
            id: item.clientId || item.id,
            type: 'photo',
            url: item.result?.url || '',
            timestamp: new Date(Date.now()),
            label,
            metadata: {},
          };
          const existing = label ? prev.find((p) => labelsEqual(p.label, label)) : undefined;
          if (existing) {
            return prev.map((p) => (labelsEqual(p.label, label) ? media : p));
          }
          return [...prev, media];
        });
      }
    });
  }, [diagUploadClientId, postFeed, uploadItems]);

  useEffect(() => {
    try {
      const payload = {
        assessing: assessingPhotos,
        diagnosticVideoUrl,
        finalizationPhotos,
        repairVideoUrl,
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem(mediaStorageKey, JSON.stringify(payload));
      }
    } catch (err) {
      console.warn('Failed to persist media state', err);
    }
  }, [assessingPhotos, diagnosticVideoUrl, finalizationPhotos, repairVideoUrl, mediaStorageKey]);

  
  useEffect(() => {
    if (suppressContextHydrationRef.current) {
      return;
    }

    if (context?.assessmentPhotos?.length) {
      const ordered = ASSESSMENT_LABELS.map((label, idx) => {
        const url = context.assessmentPhotos?.[idx];
        if (!url) return null;
        return {
          id: `ctx-${incidentId}-${label}`,
          type: 'photo' as const,
          url,
          timestamp: new Date(),
          label,
        };
      }).filter(Boolean) as MediaData[];
      setAssessingPhotos(ordered);
    }
    if (context?.diagnosticVideoUrl) {
      setDiagnosticVideoUrl(context.diagnosticVideoUrl);
    }
    if (context?.repairVideoUrl) {
      setRepairVideoUrl(context.repairVideoUrl);
    }
    if (context?.finalPhotos?.length) {
      const finals = (context.finalPhotos as string[]).map((url, idx) => ({
        id: `ctx-final-${idx}`,
        type: 'photo' as const,
        url,
        timestamp: new Date(),
        label: finalPhotoLabels[idx],
      }));
      setFinalizationPhotos(finals);
    }
  }, [
    context?.assessmentPhotos,
    context?.diagnosticVideoUrl,
    context?.repairVideoUrl,
    context?.finalPhotos,
    incidentId,
    finalPhotoLabels,
  ]);

  // When changing incident, re-allow context hydration
  useEffect(() => {
    suppressContextHydrationRef.current = false;
  }, [incidentId]);

  // Auto-redirect DÉSACTIVÉ - L'utilisateur navigue manuellement
  // Tech UI reste accessible en tout temps, pas de redirection auto

  // Auto-open acceptance modal if intervention is assigned but not yet accepted
  // MUST be before any conditional returns to maintain hook order
  useEffect(() => {
    // If state is still initial (no state machine started) but incident exists
    if (incident && !state && !loading) {
      // Open acceptance modal
      openModal('acceptance', {
        incident: {
          clientName: incident.clientName,
          problemDescription: incident.problemDescription,
          locationDescription: incident.locationDescription,
          distance: distance,
        },
        // Intervention type will be fetched from incident data
      });
    }
  }, [incident, state, loading, distance, openModal]);

  useEffect(() => {
    if (state !== 'REPAIRING' && repairVideoUrl) {
      setRepairVideoUrl(null);
      setRepairOutcome(null);
    }
  }, [state, repairVideoUrl]);

  // Auto-open contextual modal based on current state
  const readinessOpenedRef = useRef(false);
  const arrivalOpenedRef = useRef(false);
  const arrivalGeofencePostedRef = useRef(false);
  const autoStartPoolRef = useRef(false);
  const suppressContextHydrationRef = useRef(false);

  useEffect(() => {
    if (!state || loading) return;
    
    // Open appropriate modal for each phase
    switch (state) {
      case 'PENDING_ACCEPTANCE':
        if (incident) {
          openModal('acceptance', {
            incident: {
              clientName: incident.clientName,
              problemDescription: incident.problemDescription,
              locationDescription: incident.locationDescription,
              distance: distance,
            },
          });
        }
        break;
      
      case 'PREPARATION':
        // Ouvrir ReadinessModal automatiquement après acceptation
        if (incident && !readinessOpenedRef.current) {
          openModal('readiness', {
            incident: {
              clientName: incident.clientName,
              problemDescription: incident.problemDescription,
            },
            logbookSubmitted: context?.logbookSubmitted || false,
          });
          readinessOpenedRef.current = true;
        }
        break;
      
      case 'ASSESSING':
        if (!arrivalOpenedRef.current) {
          openModal('arrival', {
            incidentId,
            techId,
            gpsPosition: position,
          });
          arrivalOpenedRef.current = true;
        }
        break;
      
      case 'DIAGNOSING':
        openModal('diagnostic', {
          incidentId,
          techId,
          gpsPosition: position,
          problemNumber: currentProblemNumber,
          cycleNumber: currentCycleNumber || 1,
          problemDescription: (activeProblem as any)?.description || (activeProblem as any)?.type_bris || '',
        });
        break;
      
      case 'REPAIRING':
        openModal('repair', {
          problemNumber: currentProblemNumber,
          cycleNumber: currentCycleNumber || 1,
          hypothesis: (activeProblem as any)?.description || (activeProblem as any)?.type_bris || 'Diagnostic en cours',
        });
        break;
      
      case 'FINALIZING':
        openModal('finalization', {
          problemsSummary,
        });
        break;
    }
  }, [
    state,
    incident,
    loading,
    openModal,
    incidentId,
    techId,
    position,
    distance,
    context?.logbookSubmitted,
    currentCycleNumber,
    currentProblemNumber,
    problemsSummary,
    activeProblem,
  ]);

  useEffect(() => {
    if (state !== 'PREPARATION') {
      readinessOpenedRef.current = false;
    }
    if (state !== 'ASSESSING') {
      arrivalOpenedRef.current = false;
    }
    if (state !== 'ASSESSING') {
      autoStartPoolRef.current = false;
    }
  }, [state]);

  useEffect(() => {
    if (state === 'TRAVELING_TO_SITE') {
      arrivalGeofencePostedRef.current = false;
    }
  }, [state]);

  // Auto-démarrage du diagnostic (pool) dès que la prise en charge est soumise
  useEffect(() => {
    const assessmentDone = context?.deliverablesSubmitted?.assessment;
    const diagStarted = Boolean(context?.diagnosticStartTime);
    const depositBlocking = context?.depositRequired && context?.depositStatus !== 'received';
    if (state === 'ASSESSING' && assessmentDone && !diagStarted && !autoStartPoolRef.current && !depositBlocking) {
      autoStartPoolRef.current = true;
      executeTransition(
        'START_POOL',
        {
          poolTotalMinutes: context?.poolTotalMinutes || 90,
          diagnosticMinutes: context?.diagnosticMinutes || 30,
          toleranceMinutes: context?.diagnosticToleranceMinutes || 10,
        },
        techId,
      ).then((result) => {
        if (!result?.success) {
          console.warn('Auto START_POOL failed after assessment', result);
          autoStartPoolRef.current = false;
          return;
        }
        setActivePhase('DIAGNOSING');
        refresh();
      });
    }
  }, [
    context?.deliverablesSubmitted?.assessment,
    context?.diagnosticStartTime,
    context?.depositRequired,
    context?.depositStatus,
    context?.poolTotalMinutes,
    context?.diagnosticMinutes,
    context?.diagnosticToleranceMinutes,
    state,
    techId,
    executeTransition,
    refresh,
  ]);

  useEffect(() => {
    if (state === 'TRAVELING_TO_SITE' && isInZone && !arrivalGeofencePostedRef.current) {
      arrivalGeofencePostedRef.current = true;
      postFeed({
        entryType: 'note',
        contentText: 'Arrivee detectee (geofence)',
        contentJson: {
          distanceMeters: distance ?? null,
        },
      });
    }
  }, [distance, isInZone, postFeed, state]);

  // Handle modal callbacks
  const handleAcceptanceAccept = async () => {
    console.info('🤝 Tech accepting intervention');
    
    try {
      const response = await fetch(`/api/intervention/${incidentId}/proposal`, {
        method: 'POST',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Proposition invalide');
      }

      await refresh();
      await postFeed({
        entryType: 'note',
        contentText: 'Intervention acceptée par le tech',
      });
      console.info('✅ Intervention accepted via proposal API');
    } catch (error) {
      console.error('Error accepting intervention:', error);
      alert('Erreur lors de l\'acceptation de l\'intervention');
      throw error;
    }
  };

  const handleAcceptanceRefuse = async () => {
    console.info('❌ Tech refused intervention');
    try {
      const response = await fetch(`/api/intervention/${incidentId}/proposal`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Impossible de refuser la proposition');
      }
      
      // Rafraîchir pour montrer statut updated (pas de redirection)
      window.location.reload();
    } catch (error) {
      console.error('Error declining proposal:', error);
      alert('Erreur lors du refus de l\'intervention');
      return;
    }
  };

  const handleReadinessReady = async () => {
    console.info('✅ Tech confirmed has everything');
    try {
      await executeTransition(
        'START_TRAVEL_TO_SITE',
        {
          estimatedMinutes: 45,
          toleranceMinutes: 15,
          distanceKm: distance ? distance / 1000 : undefined,
        },
        techId
      );
      await refresh();
      await postFeed({
        entryType: 'note',
        contentText: 'Depart vers site (preparation terminee)',
      });
    } catch (error) {
      console.error('Error starting travel from preparation:', error);
      alert('Erreur lors du démarrage du déplacement');
    }
  };

  const handleReadinessMissing = async (data: MissingEquipmentData) => {
    console.info('❌ Tech missing equipment:', data);
    // Create equipment request (future: save to missing_equipment_request table)
    // Note: Pas de redirection - Tech reste sur la page pour voir l'état
  };

  const handleArrivalSubmit = async (data: ArrivalData) => {
    console.info('📍 Arrival data submitted:', data);

    await executeTransition(
      'COMPLETE_ASSESSMENT',
      {
        assessmentPhotos: data.photos,
        problemDescription: data.problemDescription,
      },
      techId
    );

    await postFeed({
      entryType: 'note',
      contentText: 'Arrivée confirmée, prise en charge en cours',
    });

    // Démarrer le pool si possible (dépôt reçu), sinon laisser le bouton "Commencer le pool".
    if (!context?.depositRequired || context?.depositStatus === 'received') {
      const startResult = await executeTransition(
        'START_POOL',
        {
          poolTotalMinutes: context?.poolTotalMinutes || 90,
          diagnosticMinutes: context?.diagnosticMinutes || 30,
          toleranceMinutes: context?.diagnosticToleranceMinutes || 10,
        },
        techId
      );
      if (!startResult?.success) {
        console.warn('START_POOL auto après assessment a échoué', startResult);
      }
    } else {
      console.info('Assessment complété - en attente de dépôt pour démarrer le diagnostic');
    }
  };

  const handleDiagnosticVideoSubmit = async (videoUrl: string) => {
    console.info('?? Diagnostic video submitted:', videoUrl);
    
    try {
      // Si le pool n'est pas démarré côté state machine, le démarrer avant de clôturer le diagnostic
      if (state !== 'DIAGNOSING') {
        const startResult = await executeTransition('START_POOL', {
          poolTotalMinutes: context?.poolTotalMinutes || 90,
          diagnosticMinutes: context?.diagnosticMinutes || 30,
          toleranceMinutes: context?.diagnosticToleranceMinutes || 10,
        }, techId);

        if (!startResult?.success) {
          const message =
            (Array.isArray((startResult as any)?.errors) && (startResult as any).errors.join(', ')) ||
            (startResult as any)?.error ||
            'Impossible de démarrer le pool (diagnostic)';
          console.error('START_POOL failed', startResult);
          alert(message);
          return;
        }
      }

      // DIAGNOSING -> REPAIRING (video diagnostic soumise)
      const result = await executeTransition(
        'COMPLETE_DIAGNOSTIC',
        {
          diagnosticVideoUrl: videoUrl,
          repairMinutes: 45, // From intervention type
          toleranceMinutes: 15,
          problemNumber: currentProblemNumber,
          cycleNumber: currentCycleNumber || 1,
          problemDescription: (activeProblem as any)?.description || (activeProblem as any)?.type_bris,
          type_bris: (activeProblem as any)?.type_bris,
        },
        techId
      );

      if (!result?.success) {
        const message =
          (Array.isArray((result as any)?.errors) && (result as any).errors.join(', ')) ||
          (result as any)?.error ||
          'Transition COMPLETE_DIAGNOSTIC failed';
        console.error('COMPLETE_DIAGNOSTIC failed', result);
        alert(message);
        return;
      }

      // Sync UI immediately (server state already refreshed by hook)
      setActivePhase('REPAIRING');
      
      console.info('Transition to REPAIRING');
      await postFeed({
        entryType: 'note',
        contentText: 'Diagnostic complété',
      });
      // RepairModal s'ouvrira automatiquement (prompt contextuel)
    } catch (err: any) {
      console.error('COMPLETE_DIAGNOSTIC error', err);
      alert(err?.message || 'Erreur transition diagnostic');
    }
  };


  const handleRepairOutcome = async (resolved: boolean, feedText?: string, photos?: string[]) => {
    console.info('?? Repair outcome:', resolved, photos);

    if (guardUploads()) return;
    if (!repairVideoUrl) {
      alert('La vidéo de réparation doit être soumise avant de répondre.');
      return;
    }

    try {
      const result = await executeTransition('COMPLETE_REPAIR', {
        problemResolved: resolved,
        repairPhotos: photos,
        repairVideoUrl,
        finalizationMinutes: context?.finalizationMinutes || 15,
        problemNumber: currentProblemNumber,
        cycleNumber: currentCycleNumber || 1,
        problemDescription: (activeProblem as any)?.description || (activeProblem as any)?.type_bris,
        type_bris: (activeProblem as any)?.type_bris,
        afterPhotos: photos,
      }, techId);

      if (!result?.success) {
        const message =
          (Array.isArray((result as any)?.errors) && (result as any).errors.join(', ')) ||
          (result as any)?.error ||
          'Transition COMPLETE_REPAIR failed';
        console.error('COMPLETE_REPAIR failed', result);
        alert(message);
        return;
      }

      if (Array.isArray(photos) && photos.length) {
        await postFeed({
          entryType: 'media',
          contentText: 'Photos reparation',
          attachments: photos.map((url) => ({ type: 'photo', url, title: 'Reparation' })),
        });
      }
      setRepairVideoUrl(null);
      setRepairOutcome(null);

      const defaultFeed = resolved
        ? 'Reparation completee (resolue)'
        : 'Reparation non resolue - retour diagnostic';
      await postFeed({
        entryType: 'note',
        contentText: feedText || defaultFeed,
      });
    } catch (error: any) {
      console.error('COMPLETE_REPAIR error', error);
      alert(error?.message || 'Erreur transition reparation');
    }
  };

  const handleRepairSubmission = async () => {
    if (guardUploads()) return;
    if (!repairVideoUrl || !repairOutcome) {
      alert('Enregistre puis sélectionne l’issue (complétée / non complétée / échec) avant de soumettre.');
      return;
    }
    if (repairOutcome === 'yes') {
      await handleRepairOutcome(true, 'Reparation completee (resolue)');
    } else if (repairOutcome === 'no') {
      await handleRepairOutcome(false, 'Reparation non completee - retour diagnostic');
    } else if (repairOutcome === 'fail') {
      await handleRepairOutcome(false, 'Reparation abandonnee / echec - retour diagnostic');
    }
  };

  const handleRepairResolution = async (resolved: boolean, photos?: string[]) => {
    await handleRepairOutcome(resolved, undefined, photos);
  };



  const handleFinalize = async (data: FinalizationData) => {
    console.info('✅ Finalization submitted:', data);
    
    // FINALIZING → TRAVELING_TO_BASE (photos + rapport soumis)
    await executeTransition('COMPLETE_FINALIZATION', {
      finalPhotos: data.finalPhotos,
      finalReport: data.finalReport,
      problemsSummary,
    }, techId);
    if (Array.isArray(data.finalPhotos) && data.finalPhotos.length) {
      await postFeed({
        entryType: 'media',
        contentText: 'Photos finalisation',
        attachments: data.finalPhotos.map((url) => ({ type: 'photo', url, title: 'Finalisation' })),
      });
    }
    if (data.finalReport) {
      await postFeed({
        entryType: 'media',
        contentText: 'Rapport vocal final',
        attachments: [{ type: 'audio', url: data.finalReport, title: 'Rapport final' }],
      });
    }
    
    console.info('✅ Transition to TRAVELING_TO_BASE');
  };

  const handleCompleteReturn = useCallback(async () => {
    if (guardUploads()) return;
    const result = await executeTransition('ARRIVE_AT_BASE', {}, techId);
    if (!result?.success) {
      alert(result?.error || 'Arrivée au dépôt impossible');
      return;
    }
    await refresh();
  }, [executeTransition, guardUploads, refresh, techId]);

  const handleIterationSubmit = async (data: IterationData) => {
    console.info('📝 Iteration submitted:', data);
    
    try {
      await submitIteration({
        techId: techId, // ✅ Ajouté
        iterationNumber: nextIterationNumber,
        hypothesis: data.hypothesis,
        mode: data.mode,
        testDescription: data.testDescription,
        testOutcome: data.testOutcome,
        testNotes: data.testNotes,
        hypothesisVideoUrl: data.hypothesisVideoUrl,
        hypothesisPhotoUrls: data.hypothesisPhotoUrls,
      });

      console.info('✅ Iteration saved successfully!');
    } catch (error) {
      console.error('Error submitting iteration:', error);
      throw error; // Re-throw pour que le modal affiche l'erreur
    }
  };

  const handleResetUi = useCallback(() => {
    suppressContextHydrationRef.current = true;
    setAssessingPhotos([]);
    setDiagnosticVideoUrl(null);
    setRepairVideoUrl(null);
    setFinalizationPhotos([]);
    setRepairOutcome(null);
    setCaptureTarget(null);
    setCaptureMode('photo');
    setCaptureRequiredLabels(undefined);
    setCaptureMinPhotos(1);
    setCaptureMaxPhotos(1);
    setCaptureOpen(false);
    setUiWarnings([]);
    setDiagUploadClientId(null);
    setUrgentAcked(false);
    setMissingFormOpen(false);
    setMissingDescription('');
    setMissingCategory('tool');
    setMissingSource('store_local');
    setMissingEtaMinutes(30);
    setUiReset(true);
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(mediaStorageKey);
      }
    } catch (err) {
      console.warn('Failed to reset local media cache', err);
    }
  }, [mediaStorageKey]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <div className="text-red-800 font-medium">Erreur</div>
        <div className="text-red-600 text-sm mt-1">{error}</div>
      </div>
    );
  }

  if (uiReset) {
    return (
      <div className="p-6 text-sm text-slate-500">
        Interface réinitialisée. En attente d'une nouvelle attribution.
      </div>
    );
  }

  // État COMPLETED - Afficher interface normale avec badge "Complété"
  // Pas de redirection, tech reste sur la page pour consulter/documentation

  return (
    <>
      {/* Header avec bouton retour */}
      <div className="bg-white border-b border-slate-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <a
            href="/tech/interventions"
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="text-sm font-medium">Retour aux interventions</span>
          </a>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span>Incident:</span>
            <span className="font-mono font-semibold">{incidentId.slice(0, 8)}</span>
            {incident?.equipment && incident.equipment.length > 0 && (
              <span className="ml-2 rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                Unit: {incident.unitNumber || incident.equipment[0].unitNumber || incident.equipment[0].vin || incident.equipment[0].type || 'n/d'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Breadcrumb - Always visible */}
      <InterventionBreadcrumb
        currentState={activePhase}
        completedStates={completedStates}
        overduePhase={timer.isOverdue}
        problemMeta={breadcrumbProblemMeta}
        onSelectPhase={(phase) => {
          const idx = phaseOrder.indexOf(phase);
          const currentIdx = phaseOrder.indexOf(state);
          if (idx !== -1 && idx <= currentIdx) {
            setActivePhase(phase);
          }
        }}
      />

      {timer.isActive && activeTimer?.startTime && activeTimer.deadlineTime && (
        <div className="hidden md:block px-4 py-3">
          <PhaseTimer
            phaseName={activeTimer?.phaseName || ''}
            startTime={activeTimer.startTime}
            deadlineTime={activeTimer.deadlineTime}
            elapsedMinutes={timer.elapsedMinutes}
            totalMinutes={timer.totalMinutes}
            remainingMinutes={timer.remainingMinutes}
            percentage={timer.percentage}
            isOverdue={timer.isOverdue}
            bankMinutes={bankMinutes}
            extraMinutesUsed={extraMinutesUsed}
            overageMinutes={overageMinutes}
          />
        </div>
      )}

      {/* Sélecteur de bris */}
      <div className="px-4 py-3 bg-white border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase text-slate-500">Bris / Problèmes</p>
            <p className="text-sm text-slate-700">
              {problems.length} problème{problems.length > 1 ? 's' : ''} — sélectionne celui à traiter
            </p>
          </div>
          <div className="flex flex-wrap gap-2 justify-end">
            {problems.map((p, idx) => (
              <button
                key={`problem-${idx}-${p.type_bris || p.description || idx}`}
                onClick={async () => {
                  if (idx === activeProblemIndex) return;
                  if (isPoolPhaseState && context?.poolStartTime && !context?.poolPausedTime) {
                    await executeTransition('PAUSE_POOL', {}, techId);
                  }
                  setActiveProblemIndex(idx);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                  idx === activeProblemIndex
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                }`}
              >
                {p.type_bris || p.description || `Problème ${idx + 1}`} {p.resolved ? '✓' : ''}
              </button>
            ))}
          </div>
        </div>
        {activeProblem && (
          <div className="mt-2 text-xs text-slate-600">
            {activeProblem.description || activeProblem.type_bris || '---'}
            {allProblemsResolved && (
              <span className="ml-2 text-green-700 font-semibold">Tous les problèmes sont résolus.</span>
            )}
          </div>
        )}
      </div>

      {/* Timer Compact - Mobile sticky */}
      {timer.isActive && (
        <div className="md:hidden">
          <PhaseTimerCompact
            phaseName={activeTimer?.phaseName || ''}
            elapsedMinutes={timer.elapsedMinutes}
            totalMinutes={timer.totalMinutes}
            remainingMinutes={timer.remainingMinutes}
            percentage={timer.percentage}
            isOverdue={timer.isOverdue}
            bankMinutes={bankMinutes}
            extraMinutesUsed={extraMinutesUsed}
            overageMinutes={overageMinutes}
          />
        </div>
      )}

      {showUrgentBadge && (
        <div className="mx-4 mt-3 flex items-center justify-between rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          <div className="flex items-center gap-2">
            <span className="text-lg animate-pulse">🚨</span>
            <div>
              <p className="font-semibold">Alerte GPS: dérive détectée</p>
              <p className="text-[11px] text-red-700">
                {formattedDistance ? `Distance: ${formattedDistance}` : 'GPS actif'}
                {etaMinutes !== null ? ` • ETA estimé: ${etaMinutes} min` : ''}
              </p>
              {lastHeartbeatAt && (
                <p className="text-[11px] text-red-700">
                  Dernier heartbeat: {lastHeartbeatAt.toLocaleTimeString()}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={() => setUrgentAcked(true)}
            className="rounded bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
          >
            OK
          </button>
        </div>
      )}

      {uiWarnings.length > 0 && (
        <div className="mx-4 mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold">Avertissements</p>
              <ul className="list-disc list-inside space-y-1">
                {uiWarnings.map((warning, idx) => (
                  <li key={`${warning}-${idx}`}>{warning}</li>
                ))}
              </ul>
            </div>
            <button
              onClick={() => setUiWarnings([])}
              className="rounded bg-amber-600 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-700"
            >
              OK
            </button>
          </div>
        </div>
      )}

      <div className="space-y-6 p-4">
        {/* Conversation temps r�el */}
        <div className="space-y-4">
          <IncidentConversationCard
            entries={feedEntries}
            loading={feedLoading}
            error={feedError}
            onRefresh={refreshFeed}
            currentUserId={techId}
            viewerRole="tech"
          />
          <IncidentFeedComposer
            incidentId={incidentId}
            authorId={techId}
            authorRole='tech'
            onPosted={refreshFeed}
          />

          
          {showAssignmentLock && (
            <div className="bg-white rounded-lg border border-amber-200 p-4 space-y-2">
              <div className="flex items-start gap-2 text-sm text-amber-800">
                <span>🔒</span>
                <div>
                  <p className="font-semibold">Actions masquées</p>
                  <p className="text-xs text-amber-700">
                    Intervention assignée à un autre technicien. Les actions rapides restent cachées.
                  </p>
                </div>
              </div>
            </div>
          )}

          {isCompletedPhase && (
            <div className="flex justify-end">
              <button
                onClick={handleResetUi}
                className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Réinitialiser l'UI tech
              </button>
            </div>
          )}

          {showQuickActions && (
          <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Actions rapides</h2>
              <span className="text-xs text-slate-500">Phase: {getPhaseLabel(activePhase)}</span>
            </div>

            {activePhase === 'ASSESSING' && (
              <div className="space-y-2">
                <p className="text-sm text-slate-700">
                  Prends les photos requises puis soumets la prise en charge.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      const nextLabel = missingAssessmentLabels[0];
                      if (!nextLabel) return;
                      startAssessmentCapture(nextLabel);
                    }}
                    disabled={missingAssessmentLabels.length === 0 || captureOpen}
                    className="px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                  >
                    {missingAssessmentLabels.length === 0 ? 'Toutes les photos sont prises' : `Prendre ${missingAssessmentLabels[0]}`}
                  </button>
                  <button
                    onClick={async () => {
                      if (guardUploads()) return;
                      const missing = missingAssessmentLabels;
                      if (missing.length) {
                        alert(`Photos manquantes: ${missing.join(', ')}`);
                        return;
                      }
                      try {
                        const orderedUrls = ASSESSMENT_LABELS.map(
                          (label) => assessingPhotos.find((p) => labelsEqual(p.label || (p.metadata as any)?.label, label))?.url
                        ).filter(Boolean) as string[];
                        await executeTransition(
                          'COMPLETE_ASSESSMENT',
                          {
                            assessmentPhotos: orderedUrls,
                            problemDescription: '',
                          },
                          techId
                        );
                        const startResult = await executeTransition(
                          'START_POOL',
                          {
                            poolTotalMinutes: context?.poolTotalMinutes || 90,
                            diagnosticMinutes: context?.diagnosticMinutes || 30,
                            toleranceMinutes: context?.diagnosticToleranceMinutes || 10,
                          },
                          techId
                        );
                        if (!startResult?.success) {
                          const message =
                            (Array.isArray((startResult as any)?.errors) && (startResult as any).errors.join(', ')) ||
                            (startResult as any)?.error ||
                            'Impossible de démarrer le diagnostic';
                          alert(message);
                          setActivePhase(state);
                          return;
                        }
                        setActivePhase('DIAGNOSING');
                        await refresh();
                      } catch (error: any) {
                        console.error('Error completing assessment:', error);
                        alert(error?.message || 'Erreur lors de la soumission des photos');
                      }
                    }}
                    className="px-3 py-2 rounded-lg border border-green-200 bg-green-50 text-sm font-semibold text-green-700 hover:bg-green-100 disabled:opacity-50"
                    disabled={captureOpen}
                  >
                    Soumettre prise en charge
                  </button>
                </div>
              </div>
            )}

            {activePhase === 'TRAVELING_TO_BASE' && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleCompleteReturn}
                  className="px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                >
                  Terminer l'intervention
                </button>
                {showDebugTools && (
                  <button
                    onClick={async () => {
                      await executeTransition('ARRIVE_AT_BASE', {}, techId);
                      await refresh();
                    }}
                    className="px-3 py-2 rounded-lg border border-purple-200 bg-purple-50 text-sm font-semibold text-purple-700 hover:bg-purple-100"
                  >
                    Debug: simuler arrivée au dépôt
                  </button>
                )}
              </div>
            )}

            {activePhase === 'DIAGNOSING' && (
              <div className="space-y-2">
                <p className="text-sm text-slate-700">Enregistre et soumets la vidéo diagnostic.</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      if (guardUploads()) return;
                      setCaptureTarget('diagnostic');
                      setCaptureMode('video');
                      setCaptureRequiredLabels(undefined);
                      setCaptureMinPhotos(1);
                      setCaptureMaxPhotos(1);
                      setCaptureOpen(true);
                    }}
                    className="px-3 py-2 rounded-lg border border-purple-200 bg-purple-50 text-sm font-semibold text-purple-700 hover:bg-purple-100 disabled:opacity-50"
                    disabled={captureOpen}
                  >
                    Enregistrer vidéo diagnostic
                  </button>
                  {diagnosticVideoUrl && (
                    <button
                      onClick={async () => {
                        if (guardUploads()) return;
                        try {
                          await handleDiagnosticVideoSubmit(diagnosticVideoUrl);
                          await postFeed({
                            entryType: 'media',
                            contentText: 'Vidéo diagnostic soumise.',
                            attachments: [{ type: 'video', url: diagnosticVideoUrl }],
                          });
                          await refresh();
                        } catch (error: any) {
                          console.error('Error submitting diagnostic video:', error);
                          alert(error?.message || 'Erreur lors de la soumission du diagnostic');
                        }
                      }}
                      className="px-3 py-2 rounded-lg border border-green-200 bg-green-50 text-sm font-semibold text-green-700 hover:bg-green-100"
                    >
                      Soumettre vidéo diagnostic
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {activePhase === 'DIAGNOSING' && (
                <button
                  onClick={async () => {
                    const nextMode = context?.poolMode === 'diagnostic' ? 'repair' : 'diagnostic';
                    const result = await executeTransition('SWITCH_MODE', { mode: nextMode }, techId);
                    if (!result?.success) {
                      alert(result?.error || 'Impossible de changer de mode');
                      return;
                    }
                    await refresh();
                    await postFeed({
                      entryType: 'note',
                      contentText: 'Changement mode pool -> ' + (nextMode || 'toggle'),
                    });
                  }}
                  className="px-3 py-2 rounded-lg border border-purple-200 bg-purple-50 text-sm font-semibold text-purple-700 hover:bg-purple-100"
                >
                  Changer mode ({context?.poolMode === 'diagnostic' ? 'Passer en REPAIR' : 'Retour DIAG'})
                </button>
              )}

              {canFinalize && (
                <button
                  onClick={async () => {
                    if (guardUploads()) return;
                    await executeTransition('SOLUTION_FOUND', {}, techId);
                    await postFeed({
                      entryType: 'note',
                      contentText: 'Solution trouvee',
                    });
                  }}
                  className="px-3 py-2 rounded-lg border border-green-200 bg-green-50 text-sm font-semibold text-green-700 hover:bg-green-100"
                >
                  Solution trouvée
                </button>
              )}
            </div>

            {activePhase === 'REPAIRING' && (
              <div className="space-y-3">
                <p className="text-sm text-slate-700">
                  Choisis le statut, enregistre la vidéo, puis continue.
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: 'yes', label: 'Réparation complétée', color: 'green' },
                    { value: 'no', label: 'Non complétée', color: 'amber' },
                    { value: 'fail', label: 'Abandonnée / échec', color: 'red' },
                  ].map((opt) => {
                    const isActive = repairOutcome === opt.value;
                    const base =
                      opt.color === 'green'
                        ? 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100'
                        : opt.color === 'amber'
                        ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                        : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100';
                    const active =
                      opt.color === 'green'
                        ? 'border-green-500 ring-1 ring-green-500/50'
                        : opt.color === 'amber'
                        ? 'border-amber-500 ring-1 ring-amber-500/50'
                        : 'border-red-500 ring-1 ring-red-500/50';
                    return (
                      <button
                        key={opt.value}
                        onClick={() => setRepairOutcome(opt.value as 'yes' | 'no' | 'fail')}
                        className={`px-3 py-2 rounded-lg border text-sm font-semibold transition ${base} ${
                          isActive ? active : ''
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      if (!repairOutcome) {
                        alert('Choisis un statut avant d’enregistrer la vidéo.');
                        return;
                      }
                      if (guardUploads()) return;
                      setCaptureTarget('repair');
                      setCaptureMode('video');
                      setCaptureRequiredLabels(undefined);
                      setCaptureMinPhotos(1);
                      setCaptureMaxPhotos(1);
                      setCaptureOpen(true);
                    }}
                    disabled={captureOpen || !repairOutcome}
                    className="px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                  >
                    Enregistrer la vidéo
                  </button>
                  {repairVideoUrl && (
                    <span className="text-xs font-semibold text-green-700">
                      Vidéo prête
                    </span>
                  )}
                  <button
                    onClick={handleRepairSubmission}
                    disabled={repairSubmitDisabled}
                    className="px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    Continuer
                  </button>
                </div>
              </div>
            )}

            {activePhase === 'FINALIZING' && (
              <div className="flex flex-wrap gap-2">
                {missingFinalLabels.length > 0 && (
                  <>
                    {missingFinalLabels.map((label) => (
                      <button
                        key={label}
                        onClick={() => {
                          if (guardUploads()) return;
                          setCaptureTarget('final');
                          setCaptureMode('photo');
                          setCaptureRequiredLabels([label]);
                          setCaptureMinPhotos(1);
                          setCaptureMaxPhotos(1);
                          setCaptureOpen(true);
                        }}
                        disabled={captureOpen}
                        className="px-3 py-2 rounded-lg border border-green-200 bg-green-50 text-sm font-semibold text-green-700 hover:bg-green-100 disabled:opacity-50"
                      >
                        {label}
                      </button>
                    ))}
                  </>
                )}
                {missingFinalLabels.length === 0 && (
                  <button
                    onClick={async () => {
                      if (guardUploads()) return;
                      const photoUrls = effectiveFinalizationPhotoUrls;
                      await handleFinalize({
                        finalPhotos: photoUrls,
                        finalReport: '',
                      });
                      await refresh();
                    }}
                    disabled={uploadBlocking || queueHasFailures}
                    className="px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    Terminer la finalisation
                  </button>
                )}
                <button
                  onClick={async () => {
                    const result = await executeTransition(
                      'REQUEST_EXTENSION',
                      { additionalMinutes: 5 },
                      techId,
                    );
                    if (!result?.success) {
                      alert(result?.error || 'Extension finalisation impossible');
                    }
                  }}
                  className="px-3 py-2 rounded-lg border border-amber-200 bg-amber-50 text-sm font-semibold text-amber-800 hover:bg-amber-100"
                >
                  Ajouter +5 min à la finalisation
                </button>
              </div>
            )}

          </div>
          )}

          {uploadItems.length > 0 && (
            <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">Uploads en cours</h3>
              {uploadItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-900">
                    <span>{item.label || item.options.type}</span>
                    <span className="text-xs text-slate-500">{item.status}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    Tentatives {item.attempts} � Phase {item.phase || activePhase}
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-[width]"
                      style={{
                        width: `${Math.min(100, Math.max(0, Math.round(item.progress ?? 0))) || 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Contenu de phase (pages) */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
          {activePhase === 'PENDING_ACCEPTANCE' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Client</p>
                  <p className="font-semibold text-slate-900">{incident?.clientName || 'Client inconnu'}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-500 mb-1">Problème</p>
                  <p className="text-sm text-slate-900">{incident?.problemDescription || '---'}</p>
                </div>

                {incident?.locationDescription && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Localisation</p>
                    <p className="text-sm text-slate-900">{incident.locationDescription}</p>
                  </div>
                )}

                {distance !== null && distance !== undefined && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Distance</p>
                    <p className="text-sm font-medium text-slate-800">
                      {(distance / 1000).toFixed(1)} km
                    </p>
                  </div>
                )}
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <span className="text-lg flex-shrink-0">⚠️</span>
                  <div className="text-xs text-amber-900">
                    <p className="font-semibold mb-1">Acceptation de responsabilité</p>
                    <ul className="list-disc list-inside mt-1 space-y-0.5 text-amber-800">
                      <li>Se rendre sur le site dans les délais raisonnables</li>
                      <li>Effectuer diagnostic et réparations</li>
                      <li>Documenter l'intervention (photos, rapport)</li>
                      <li>Respecter les temps standards alloués</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span>📍</span>
                  <p>
                    Le GPS tracking démarrera après acceptation pour calculer le trajet et l'arrivée sur site.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handleAcceptanceRefuse()}
                  disabled={accepting}
                  className="flex-1 px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  ✖️ Refuser
                </button>
                <button
                  onClick={async () => {
                    setAccepting(true);
                    await handleAcceptanceAccept();
                    setAccepting(false);
                  }}
                  disabled={accepting}
                  className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {accepting ? '⏳ Acceptation...' : '✅ Accepter'}
                </button>
              </div>

              <div className="text-xs text-center text-slate-500">
                Votre décision sera horodatée et enregistrée dans le système.
              </div>
            </div>
          )}

          {activePhase === 'PREPARATION' && (
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-slate-900">Préparation</h3>
              <p className="text-sm text-slate-600">Confirme que tu as l’équipement requis.</p>

              {!missingFormOpen && (
                <div className="flex gap-3">
                  <button
                    onClick={handleReadinessReady}
                    className="px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
                  >
                    ✅ Prêt
                  </button>
                  <button
                    onClick={() => setMissingFormOpen(true)}
                    className="px-4 py-3 border border-amber-400 text-amber-800 rounded-lg font-semibold hover:bg-amber-50 transition-colors"
                  >
                    ⚠️ Il me manque quelque chose
                  </button>
                </div>
              )}

              {missingFormOpen && (
                <div className="space-y-3 border border-amber-200 bg-amber-50 rounded-lg p-3">
                  <p className="text-sm font-semibold text-amber-900">Que te manque-t-il ?</p>

                  <div className="grid grid-cols-2 gap-2 text-sm">
                    {[
                      { value: 'tool', label: 'Outils' },
                      { value: 'part', label: 'Pièces' },
                      { value: 'epi', label: 'EPI' },
                      { value: 'documentation', label: 'Infos/Docs' },
                      { value: 'other', label: 'Autre' },
                    ].map((opt) => (
                      <label
                        key={opt.value}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${
                          missingCategory === opt.value ? 'border-amber-500 bg-white' : 'border-amber-200'
                        } cursor-pointer`}
                      >
                        <input
                          type="radio"
                          name="missing-category"
                          value={opt.value}
                          checked={missingCategory === opt.value}
                          onChange={() => setMissingCategory(opt.value as MissingEquipmentData['category'])}
                          className="text-amber-600"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                    <textarea
                      value={missingDescription}
                      onChange={(e) => setMissingDescription(e.target.value)}
                      rows={3}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="Décris ce qui manque (détail précis)..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Source</label>
                      <select
                        value={missingSource}
                        onChange={(e) => setMissingSource(e.target.value as MissingEquipmentData['sourceOption'])}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="store_local">Magasin local</option>
                        <option value="mad_supplier">Fournisseur MAD</option>
                        <option value="client">Client</option>
                        <option value="unknown">Inconnu</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Temps estimé (min)</label>
                      <input
                        type="number"
                        min={5}
                        max={240}
                        value={missingEtaMinutes}
                        onChange={(e) => setMissingEtaMinutes(parseInt(e.target.value || '0', 10))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setMissingFormOpen(false)}
                      className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-100 transition-colors"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={async () => {
                        if (!missingDescription.trim()) {
                          alert('Merci de décrire ce qui manque.');
                          return;
                        }
                        await handleReadinessMissing({
                          category: missingCategory,
                          description: missingDescription.trim(),
                          sourceOption: missingSource,
                          estimatedTimeMinutes: missingEtaMinutes || 30,
                        });
                        setMissingFormOpen(false);
                        setMissingDescription('');
                        setMissingCategory('tool');
                        setMissingSource('store_local');
                        setMissingEtaMinutes(30);
                      }}
                      className="px-4 py-2 bg-amber-600 text-white rounded-lg font-semibold hover:bg-amber-700 transition-colors"
                    >
                      Envoyer la demande
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activePhase === 'TRAVELING_TO_SITE' && (
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-slate-900">Déplacement</h3>
              <p className="text-sm text-slate-600">GPS actif. L’arrivée sera détectée automatiquement par le geofence.</p>
              {showDebugTools && (
                <button
                  onClick={async () => {
                    await executeTransition('ARRIVE_AT_SITE', {}, techId);
                    await refresh();
                  }}
                  className="px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                >
                  📍 Debug: forcer l’arrivée
                </button>
              )}
            </div>
          )}

          {activePhase === 'ASSESSING' && (
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-slate-900">Prise en charge</h3>
              <p className="text-sm text-slate-600">Prends les photos requises avant de passer au diagnostic.</p>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800">
                Requis: 4 coins + VIN/No unité + Odomètre (une par une).
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Capture auto (missions)</p>
                    <p className="text-xs text-slate-500">
                      Auto-start cam/mic, preview → qualité, auto-submit quand tout est en file.
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700">
                    Beta
                  </span>
                </div>
                <div className="mt-3">
                  <MissionCaptureFlow
                    jobId={incidentId}
                    incidentId={incidentId}
                    techId={techId}
                    steps={missionCaptureSteps}
                    title="Check-list terrain"
                    onAutoSubmit={submitCaptureSession}
                  />
                </div>
              </div>

              <div className="space-y-2">
                {ASSESSMENT_LABELS.map((label) => {
                  const captured = assessingPhotos.find((p) => labelsEqual(p.label || (p.metadata as any)?.label, label));
                  return (
                    <div
                      key={label}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{label}</p>
                        {captured && <p className="text-xs text-green-600">Capturée</p>}
                      </div>
                      <button
                        onClick={() => {
                          setCaptureTarget('assessing');
                          setCaptureMode('photo');
                          setCaptureRequiredLabels([label]);
                          setCaptureMinPhotos(1);
                          setCaptureMaxPhotos(1);
                          setCaptureOpen(true);
                        }}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                        disabled={captureOpen}
                      >
                        {captured ? 'Refaire' : 'Prendre'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={async () => {
                    if (guardUploads()) return;
                    const missing = ASSESSMENT_LABELS.filter(
                      (label) => !assessingPhotos.some((p) => labelsEqual(p.label || (p.metadata as any)?.label, label))
                    );
                    if (missing.length) {
                      alert(`Photos manquantes: ${missing.join(', ')}`);
                      return;
                    }
                    try {
                      const orderedUrls = ASSESSMENT_LABELS.map(
                        (label) => assessingPhotos.find((p) => labelsEqual(p.label || (p.metadata as any)?.label, label))?.url
                      ).filter(Boolean) as string[];
                      await executeTransition(
                        'COMPLETE_ASSESSMENT',
                        {
                          assessmentPhotos: orderedUrls,
                          problemDescription: '',
                        },
                        techId
                      );
                      setActivePhase('DIAGNOSING');
                      await refresh();
                    } catch (error: any) {
                      console.error('Error completing assessment:', error);
                      alert(error?.message || 'Erreur lors de la soumission des photos');
                    }
                  }}
                  className="px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                >
                  Continuer vers Diagnostic
                </button>
              </div>
            </div>
          )}

          
          {activePhase === 'DIAGNOSING' && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-slate-900">Diagnostic</h3>
              <p className="text-sm text-slate-600">
                Capture une vidéo (ou importe) puis soumets-la pour passer à la réparation.
              </p>
              <div className="text-sm text-slate-700">
                Problème #{currentProblemNumber} — Cycle #{currentCycleNumber || 1}
              </div>
              <p className="text-xs text-slate-500">
                {(activeProblem as any)?.description || (activeProblem as any)?.type_bris || 'Description manquante'}
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => {
                    if (guardUploads()) return;
                    setCaptureTarget('diagnostic');
                    setCaptureMode('video');
                    setCaptureRequiredLabels(undefined);
                    setCaptureMinPhotos(1);
                    setCaptureMaxPhotos(1);
                    setCaptureOpen(true);
                  }}
                  className="px-4 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors"
                  disabled={uploadBlocking}
                >
                  {uploadBlocking ? 'Uploads...' : '🎥 Enregistrer vidéo diagnostic'}
                </button>

                {diagnosticVideoUrl && (
                  <button
                    onClick={async () => {
                      if (guardUploads()) return;
                      try {
                        await handleDiagnosticVideoSubmit(diagnosticVideoUrl);
                        await postFeed({
                            entryType: 'media',
                            contentText: 'Vidéo diagnostic soumise.',
                            attachments: [{ type: 'video', url: diagnosticVideoUrl }],
                          });
                        await refresh();
                      } catch (error: any) {
                        console.error('Error submitting diagnostic video:', error);
                        alert(error?.message || 'Erreur lors de la soumission du diagnostic');
                      }
                    }}
                    className="px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
                  >
                    🎯 Soumettre et passer en Réparation
                  </button>
                )}
              </div>

              {diagnosticVideoUrl && (
                <div className="rounded border border-slate-200 bg-slate-50 p-3 text-sm">
                  <p className="font-semibold text-slate-800 mb-1">Vidéo prête</p>
                  <video src={diagnosticVideoUrl} controls className="w-full rounded border border-slate-200" />
                </div>
              )}
            </div>
          )}

          {showDebugTools && (
            <div className="bg-slate-700 rounded-lg p-4 mb-6">
              <h3 className="text-white font-semibold mb-3">?? Debug Modals</h3>
              <p className="text-slate-300 text-xs mb-3">
                Ouvre rapidement les modals pour vérifier l'UI ou les transitions (dev only).
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    openModal('acceptance', {
                      incident: incident || {
                        clientName: 'Client Demo',
                        problemDescription: 'Test problème',
                        locationDescription: 'Matagami, QC',
                        distance: 45000,
                      },
                    })
                  }
                  className="px-3 py-1 bg-purple-600 text-white text-xs rounded hover:bg-purple-700"
                >
                  ?? Acceptance
                </button>
                <button
                  onClick={() =>
                    openModal('readiness', {
                      incident: incident || {
                        clientName: 'Client Demo',
                        problemDescription: 'Test readiness',
                      },
                      logbookSubmitted: context?.logbookSubmitted || false,
                    })
                  }
                  className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700"
                >
                  ? Readiness
                </button>
                <button
                  onClick={prompts.triggerArrivalPrompt}
                  className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                >
                  ?? Arrival prompt
                </button>
                <button
                  onClick={() => prompts.triggerPoolPrompt(50)}
                  className="px-3 py-1 bg-amber-600 text-white text-xs rounded hover:bg-amber-700"
                >
                  ?? Pool 50%
                </button>
                <button
                  onClick={() =>
                    openModal('diagnostic', {
                      incidentId,
                      techId,
                      gpsPosition: position,
                    })
                  }
                  className="px-3 py-1 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-700"
                >
                  ?? Diagnostic modal
                </button>
                <button
                  onClick={() =>
                    openModal('repair', {
                      problemNumber: 1,
                      cycleNumber: 1,
                      hypothesis: 'Test hypothèse',
                    })
                  }
                  className="px-3 py-1 bg-pink-600 text-white text-xs rounded hover:bg-pink-700"
                >
                  ?? Repair modal
                </button>
                <button
                  onClick={() =>
                    openModal('finalization', {
                      problemsSummary: [
                        { problemNumber: 1, description: 'Issue', cyclesCount: 1, resolved: true },
                      ],
                    })
                  }
                  className="px-3 py-1 bg-emerald-600 text-white text-xs rounded hover:bg-emerald-700"
                >
                  ?? Finalization modal
                </button>
              </div>
            </div>
          )}

          <CaptureOverlay
            open={captureOpen}
            mode={captureMode}
            onClose={() => setCaptureOpen(false)}
            onMediaReady={handleCaptureReady}
            gpsPosition={position}
            label="Capture plein écran"
            requiredPhotoLabels={captureRequiredLabels}
            minPhotos={captureMinPhotos}
            maxPhotos={captureMaxPhotos}
            videoDuration={{ min: 20, max: 180 }}
          />
        </div>
      </div>
    </>
  );
}

// Wrap with ModalProvider
export function InterventionView(props: InterventionViewProps) {
  return (
    <ModalProvider>
      <InterventionViewContent {...props} />
    </ModalProvider>
  );
}

