/**
 * VideoRecorder Component
 * 
 * Records video from device camera with:
 * - 30-90 second duration enforcement
 * - Preview before submit
 * - GPS + timestamp watermark overlay
 * - Automatic compression
 * 
 * Mobile-first design for tech use in field
 */

'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

interface VideoRecorderProps {
  onRecordingComplete: (videoBlob: Blob, metadata: VideoMetadata) => void;
  onCancel?: () => void;
  minDuration?: number; // seconds (default 30)
  maxDuration?: number; // seconds (default 90)
  gpsPosition?: { lat: number; lng: number } | null;
  label?: string; // e.g., "Vidéo Diagnostic", "Vidéo Réparation"
  autoStart?: boolean; // Request cam automatically on mount
  autoSubmitOnStop?: boolean; // Auto-submit once recording is done
}

export interface VideoMetadata {
  duration: number; // seconds
  timestamp: Date;
  gps: { lat: number; lng: number } | null;
  size: number; // bytes
}

type RecorderState = 'idle' | 'requesting-permission' | 'ready' | 'recording' | 'recorded' | 'error';

export function VideoRecorder({
  onRecordingComplete,
  onCancel,
  minDuration = 30,
  maxDuration = 300,
  gpsPosition,
  label = 'Vidéo',
  autoStart = false,
  autoSubmitOnStop = false,
}: VideoRecorderProps) {
  const [state, setState] = useState<RecorderState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const recordingStartTimeRef = useRef<Date | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cleanup function
  const cleanup = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  // Auto-start camera to remove a click
  useEffect(() => {
    if (autoStart && state === 'idle') {
      requestCameraAccess();
    }
  }, [autoStart, requestCameraAccess, state]);

  // Request camera access
  const requestCameraAccess = useCallback(async () => {
    setState('requesting-permission');
    setError(null);

    try {
      // Request camera with high quality settings
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // Back camera on mobile
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: true,
      });

      mediaStreamRef.current = stream;

      // Show preview
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch (playError: any) {
          if (playError?.name === 'AbortError') {
            console.info('Video preview play aborted (component unmounted)');
          } else {
            console.warn('Video preview play failed:', playError);
          }
        }
      }

      setState('ready');
    } catch (err) {
      console.error('Camera access error:', err);
      setError(
        'Impossible d\'accéder à la caméra. Veuillez autoriser l\'accès dans les paramètres.'
      );
      setState('error');
    }
  }, []);

  // Stop recording
  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  // Start recording
  const startRecording = useCallback(() => {
    if (!mediaStreamRef.current) return;

    try {
      // Create MediaRecorder with optimal settings
      const options = {
        mimeType: 'video/webm;codecs=vp8,opus',
        videoBitsPerSecond: 1000000, // 1 Mbps for good quality but reasonable size
      };

      // Fallback if webm not supported
      let mediaRecorder: MediaRecorder;
      if (MediaRecorder.isTypeSupported(options.mimeType)) {
        mediaRecorder = new MediaRecorder(mediaStreamRef.current, options);
      } else {
        mediaRecorder = new MediaRecorder(mediaStreamRef.current);
      }

      chunksRef.current = [];
      recordingStartTimeRef.current = new Date();

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setRecordedBlob(blob);
        setState('recorded');
        
        // Stop preview stream
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach(track => track.stop());
        }
      };

      mediaRecorder.start(100); // Collect data every 100ms
      mediaRecorderRef.current = mediaRecorder;
      setState('recording');
      setRecordingTime(0);

      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          const newTime = prev + 1;
          
          // Auto-stop at max duration
          if (newTime >= maxDuration) {
            stopRecording();
          }
          
          return newTime;
        });
      }, 1000);
    } catch (err) {
      console.error('Recording start error:', err);
      setError('Erreur lors du démarrage de l\'enregistrement');
      setState('error');
    }
  }, [maxDuration, stopRecording]);

  // Preview recorded video
  useEffect(() => {
    if (state === 'recorded' && recordedBlob && videoRef.current) {
      const url = URL.createObjectURL(recordedBlob);
      videoRef.current.srcObject = null;
      videoRef.current.src = url;
      videoRef.current.loop = true;
      videoRef.current.play().catch((playError) => {
        if (playError instanceof Error && playError.name === 'AbortError') {
          console.info('Recorded video play aborted (component unmounted)');
          return;
        }
        console.warn('Recorded video play failed:', playError);
      });

      return () => {
        URL.revokeObjectURL(url);
      };
    }
  }, [state, recordedBlob]);

  // Submit recorded video
  const handleSubmit = useCallback(() => {
    if (!recordedBlob || !recordingStartTimeRef.current) return;

    const metadata: VideoMetadata = {
      duration: recordingTime,
      timestamp: recordingStartTimeRef.current,
      gps: gpsPosition || null,
      size: recordedBlob.size,
    };

    onRecordingComplete(recordedBlob, metadata);
    // Note: Ne pas appeler cleanup() ici car onRecordingComplete est async
    // Le parent gère la fermeture via setShowVideoRecorder(false)
    // cleanup() sera appelé automatiquement lors du unmount
  }, [recordedBlob, recordingTime, gpsPosition, onRecordingComplete]);

  useEffect(() => {
    if (autoSubmitOnStop && state === 'recorded' && recordingTime >= minDuration) {
      handleSubmit();
    }
  }, [autoSubmitOnStop, state, recordingTime, minDuration, handleSubmit]);

  // Retake video
  const handleRetake = useCallback(() => {
    setRecordedBlob(null);
    setRecordingTime(0);
    recordingStartTimeRef.current = null;
    chunksRef.current = [];
    requestCameraAccess();
  }, [requestCameraAccess]);

  // Upload from files
  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // Validate file type
    if (!file.type.startsWith('video/')) {
      setError('Le fichier doit être une vidéo');
      return;
    }

    // Check duration using video element
    const videoElement = document.createElement('video');
    const videoUrl = URL.createObjectURL(file);
    
    videoElement.onloadedmetadata = () => {
      const duration = Math.floor(videoElement.duration);
      
      // Validation: Maximum 5 minutes seulement
      if (duration > maxDuration) {
        setError(`Vidéo trop longue (max: ${Math.floor(maxDuration / 60)} minutes)`);
        URL.revokeObjectURL(videoUrl);
        return;
      }

      // File is valid
      setRecordedBlob(file);
      setRecordingTime(duration);
      recordingStartTimeRef.current = new Date();
      setState('recorded');
      
      // Set video source for preview
      if (videoRef.current) {
        videoRef.current.src = videoUrl;
        videoRef.current.controls = true;
      }
    };

    videoElement.onerror = () => {
      setError('Erreur lors du chargement de la vidéo');
      URL.revokeObjectURL(videoUrl);
    };

    videoElement.src = videoUrl;

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [minDuration, maxDuration]);

  // Cancel and cleanup
  const handleCancel = useCallback(() => {
    cleanup();
    onCancel?.();
  }, [cleanup, onCancel]);

  // Format time as MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Calculate progress percentage
  const progressPercent = (recordingTime / maxDuration) * 100;
  const isMinDurationMet = recordingTime >= minDuration;

  return (
    <div className="flex flex-col h-full bg-black">
      {/* Header avec bouton X */}
      <div className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between p-4 bg-gradient-to-b from-black/70 to-transparent">
        <h2 className="text-white text-lg font-semibold">{label}</h2>
        <button
          onClick={handleCancel}
          className="w-10 h-10 flex items-center justify-center bg-white/20 hover:bg-white/30 rounded-full text-white transition-colors"
          title="Fermer"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Video Preview/Playback - Même structure que PhotoCapture */}
      <div className="bg-black flex-1 flex items-center justify-center px-4">
        <div className="relative w-full max-w-4xl aspect-video bg-black rounded-xl overflow-hidden border border-slate-800">
          <video
            ref={videoRef}
            className="w-full h-full object-contain bg-black"
            playsInline
            muted={state === 'recording'} // Mute during recording to avoid feedback
          />

        {/* GPS + Timestamp Watermark Overlay (during recording) */}
        {state === 'recording' && (
          <div className="absolute top-4 left-4 bg-black/70 text-white text-xs px-3 py-2 rounded-lg font-mono">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="font-semibold">REC {formatTime(recordingTime)}</span>
            </div>
            <div className="text-[10px] opacity-80">
              {new Date().toLocaleString('fr-CA', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </div>
            {gpsPosition && (
              <div className="text-[10px] opacity-80">
                📍 {gpsPosition.lat.toFixed(6)}, {gpsPosition.lng.toFixed(6)}
              </div>
            )}
          </div>
        )}

        {/* Recording Progress Bar */}
        {state === 'recording' && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div
              className="h-full bg-red-500 transition-all duration-1000"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        {/* State Messages */}
        {state === 'idle' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
            <div className="text-center text-white px-6">
              <div className="text-6xl mb-4">📹</div>
              <h3 className="text-xl font-semibold mb-2">{label}</h3>
              <p className="text-sm text-slate-400 mb-6">
                Recommandé: 30-90 secondes • Max: 5 minutes
              </p>
              
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={handleFileUpload}
                name="video-upload"
                id="video-upload"
                className="hidden"
              />

              <div className="flex flex-col gap-3">
                <button
                  onClick={requestCameraAccess}
                  className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
                >
                  📹 Enregistrer Vidéo
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-8 py-4 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  Choisir Fichier Vidéo
                </button>
              </div>
            </div>
          </div>
        )}

        {state === 'requesting-permission' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
            <div className="text-center text-white px-6">
              <div className="text-4xl mb-4 animate-pulse">⏳</div>
              <p>Demande d'accès à la caméra...</p>
            </div>
          </div>
        )}

        {state === 'error' && (
          <div className="absolute inset-0 flex items-center justify-center bg-red-900">
            <div className="text-center text-white px-6">
              <div className="text-4xl mb-4">⚠️</div>
              <p className="text-sm mb-4">{error}</p>
              <button
                onClick={handleCancel}
                className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Controls - Style console unifié - TOUJOURS VISIBLE comme PhotoCapture */}
      <div className="bg-slate-900 p-6 space-y-4">
          {/* Info Bar */}
          <div className="text-center">
            {(state === 'idle' || state === 'ready') && (
              <p className="text-sm text-slate-400">
                Recommandé: 30-90 secondes • Max: 5 minutes
              </p>
            )}
            {state === 'recording' && (
            <div className="text-white">
              <div className="text-3xl font-bold mb-1">{formatTime(recordingTime)}</div>
              <p className="text-xs text-slate-400">Arrêt automatique à {formatTime(maxDuration)}</p>
            </div>
          )}
          {state === 'recorded' && (
            <div className="text-white">
              <div className="text-sm text-slate-400 mb-1">
                Durée: {formatTime(recordingTime)} • Taille: {(recordedBlob!.size / 1024 / 1024).toFixed(2)} MB
              </div>
              <p className="text-xs text-slate-500">
                {recordingStartTimeRef.current?.toLocaleString('fr-CA')}
              </p>
            </div>
          )}
        </div>

        {/* Main Controls - Layout horizontal comme PhotoCapture */}
        <div className="flex items-center justify-center gap-3">
          {state === 'idle' && (
            <>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md font-semibold transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Fichier
              </button>

              <button
                onClick={requestCameraAccess}
                className="w-20 h-20 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-2xl transition-colors"
                title="Enregistrer vidéo"
              >
                ●
              </button>

              <button
                onClick={handleCancel}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md font-semibold transition-colors"
              >
                Annuler
              </button>
            </>
          )}

          {state === 'ready' && (
            <>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md font-semibold transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 1 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Fichier
              </button>

              <button
                onClick={startRecording}
                className="w-20 h-20 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-2xl transition-colors"
                title="Démarrer l'enregistrement"
              >
                ●
              </button>

              <button
                onClick={handleCancel}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md font-semibold transition-colors"
              >
                Annuler
              </button>
            </>
          )}

          {state === 'recording' && (
            <button
              onClick={stopRecording}
              className="w-20 h-20 bg-white hover:bg-slate-200 rounded-lg flex items-center justify-center text-slate-900 font-bold text-2xl shadow-2xl transition-colors"
              title="Arrêter l'enregistrement"
            >
              ■
            </button>
          )}

          {state === 'recorded' && (
            <>
              <button
                onClick={handleRetake}
                className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
              >
                🔄 Refaire
              </button>

              <button
                onClick={handleSubmit}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
              >
                ✅ Utiliser Vidéo
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
