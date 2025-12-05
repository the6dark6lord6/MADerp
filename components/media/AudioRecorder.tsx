'use client';

/**
 * AudioRecorder Component
 * 
 * Simple audio recording for final reports
 * Records in webm format, displays timer, supports cancel
 */

import { useState, useRef, useEffect } from 'react';

interface AudioRecorderProps {
  onRecordingComplete: (audioBlob: Blob, metadata: AudioMetadata) => void;
  onCancel: () => void;
  minDuration?: number; // seconds
  maxDuration?: number; // seconds
  label?: string;
  gpsPosition?: { lat: number; lng: number } | null;
  autoStart?: boolean; // Start recording automatically
}

export interface AudioMetadata {
  timestamp: string;
  duration: number; // seconds
  gps?: { lat: number; lng: number } | null;
}

export function AudioRecorder({
  onRecordingComplete,
  onCancel,
  minDuration = 10, // 10 seconds minimum
  maxDuration = 180, // 3 minutes maximum
  label = 'Rapport vocal',
  gpsPosition = null,
  autoStart = false,
}: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMountedRef = useRef(true);
  const autoStartedRef = useRef(false);
  
  // Track mount/unmount
  useEffect(() => {
    console.log('🎤 AudioRecorder: Component mounted');
    console.log('  └─ Label:', label);
    console.log('  └─ Min duration:', minDuration, 's');
    console.log('  └─ Max duration:', maxDuration, 's');
    isMountedRef.current = true;
    
    return () => {
      console.log('🎤 AudioRecorder: Component unmounting, cleaning up...');
      isMountedRef.current = false;
      
      // Stop recording if in progress
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      
      // Clear timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [label, minDuration, maxDuration]);

  useEffect(() => {
    if (autoStart && !autoStartedRef.current && !isRecording) {
      autoStartedRef.current = true;
      startRecording();
    }
  }, [autoStart, isRecording]);

  // Start recording
  const startRecording = async () => {
    console.log('🎤 AudioRecorder: Starting recording...');
    try {
      console.log('  └─ Requesting microphone access...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const metadata: AudioMetadata = {
          timestamp: new Date().toISOString(),
          duration: Math.floor(duration),
          gps: gpsPosition || null,
        };

        onRecordingComplete(audioBlob, metadata);

        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      console.log('  └─ ✅ MediaRecorder started');
      
      // Only update state if component still mounted
      if (isMountedRef.current) {
        setIsRecording(true);
        startTimeRef.current = Date.now();

        // Start timer
        timerRef.current = setInterval(() => {
          if (!isMountedRef.current) {
            if (timerRef.current) clearInterval(timerRef.current);
            return;
          }
          
          const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
          setDuration(elapsed);

          // Auto-stop at max duration
          if (elapsed >= maxDuration) {
            stopRecording();
          }
        }, 100);
      } else {
        console.log('  └─ ⚠️ Component unmounted, skipping state update');
      }

    } catch (err) {
      console.error('❌ AudioRecorder: Microphone access error:', err);
      if (isMountedRef.current) {
        setError('Impossible d\'accéder au microphone');
      }
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  // Upload from files
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // Validate file type
    if (!file.type.startsWith('audio/')) {
      setError('Le fichier doit être un fichier audio');
      return;
    }

    // Check duration using audio element
    const audioElement = document.createElement('audio');
    const audioUrl = URL.createObjectURL(file);
    
    audioElement.onloadedmetadata = () => {
      const duration = Math.floor(audioElement.duration);
      
      // Validate duration
      if (duration < minDuration) {
        setError(`Audio trop court (min: ${minDuration}s)`);
        URL.revokeObjectURL(audioUrl);
        return;
      }
      
      if (duration > maxDuration) {
        setError(`Audio trop long (max: ${maxDuration}s)`);
        URL.revokeObjectURL(audioUrl);
        return;
      }

      // File is valid - submit immediately
      const metadata: AudioMetadata = {
        timestamp: new Date().toISOString(),
        duration: duration,
        gps: gpsPosition || null,
      };

      onRecordingComplete(file, metadata);
      URL.revokeObjectURL(audioUrl);
    };

    audioElement.onerror = () => {
      setError('Erreur lors du chargement du fichier audio');
      URL.revokeObjectURL(audioUrl);
    };

    audioElement.src = audioUrl;

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handle cancel
  const handleCancel = () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      // Stop all tracks
      const stream = mediaRecorderRef.current.stream;
      stream.getTracks().forEach(track => track.stop());
    }
    
    onCancel();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Format duration
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = (duration / maxDuration) * 100;
  const canStop = duration >= minDuration;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col">
      {/* Header */}
      <div className="bg-slate-800 border-b border-slate-700 px-4 py-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            🎤 {label}
          </h2>
          <button
            onClick={handleCancel}
            className="p-2 text-slate-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        {error ? (
          <div className="text-center">
            <div className="text-red-500 text-6xl mb-4">⚠️</div>
            <p className="text-white text-lg mb-2">Erreur</p>
            <p className="text-slate-400 text-sm mb-6">{error}</p>
            <button
              onClick={handleCancel}
              className="px-6 py-3 bg-slate-700 text-white rounded-lg hover:bg-slate-600"
            >
              Retour
            </button>
          </div>
        ) : !isRecording ? (
          <div className="text-center">
            <div className="text-white text-8xl mb-6 animate-pulse">🎤</div>
            <p className="text-white text-xl mb-2">Prêt à enregistrer</p>
            <p className="text-slate-400 text-sm mb-8">
              Durée: {minDuration}s - {maxDuration}s
            </p>
            
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleFileUpload}
              name="audio-upload"
              id="audio-upload"
              className="hidden"
            />

            <div className="flex flex-col gap-3">
              <button
                onClick={startRecording}
                className="px-8 py-4 bg-red-600 text-white rounded-full text-lg font-semibold hover:bg-red-700 transition-colors"
              >
                ● Commencer Enregistrement
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-8 py-4 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Choisir Fichier Audio
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center w-full max-w-md">
            {/* Recording Animation */}
            <div className="relative mb-8">
              <div className="w-32 h-32 mx-auto bg-red-600 rounded-full animate-pulse flex items-center justify-center">
                <span className="text-white text-6xl">🎤</span>
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-40 h-40 border-4 border-red-600 rounded-full animate-ping opacity-50"></div>
              </div>
            </div>

            {/* Timer */}
            <div className="text-white text-5xl font-bold mb-4 font-mono">
              {formatDuration(duration)}
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-slate-700 rounded-full mb-6 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  duration < minDuration ? 'bg-yellow-500' :
                  duration >= maxDuration * 0.9 ? 'bg-red-500' :
                  'bg-green-500'
                }`}
                style={{ width: `${Math.min(100, progress)}%` }}
              />
            </div>

            {/* Status */}
            <p className="text-slate-400 text-sm mb-8">
              {duration < minDuration
                ? `Minimum ${minDuration}s (encore ${minDuration - duration}s)`
                : `Enregistrement en cours...`}
            </p>

            {/* Stop Button */}
            <button
              onClick={stopRecording}
              disabled={!canStop}
              className={`px-8 py-4 rounded-full text-lg font-semibold transition-colors ${
                canStop
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              ■ {canStop ? 'Terminer' : `Attendez ${minDuration - duration}s`}
            </button>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="bg-slate-800 border-t border-slate-700 px-4 py-3">
        <p className="text-center text-slate-400 text-xs">
          Appuyez sur X pour annuler l'enregistrement
        </p>
      </div>
    </div>
  );
}
