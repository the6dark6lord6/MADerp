/**
 * PhotoCapture Component
 * 
 * Captures photos from device camera with:
 * - Multiple photo support
 * - Preview thumbnails
 * - Delete/retake individual photos
 * - GPS + timestamp watermark metadata
 * - Automatic compression
 * 
 * Mobile-first design for tech use in field
 */

'use client';
/* eslint-disable @next/next/no-img-element */

import { useState, useRef, useCallback, useEffect } from 'react';

interface PhotoCaptureProps {
  onPhotosComplete: (photos: CapturedPhoto[]) => void;
  onCancel?: () => void;
  minPhotos?: number; // Minimum required photos
  maxPhotos?: number; // Maximum allowed photos
  gpsPosition?: { lat: number; lng: number } | null;
  label?: string; // e.g., "Photos VIN", "Photos Réparation"
  requiredLabels?: string[]; // e.g., ["VIN", "Odomètre", "Unité"]
  onPhotoCaptured?: (photo: CapturedPhoto) => Promise<void> | void; // Optional hook for live upload
  autoStart?: boolean; // Request camera automatically on mount
  autoSubmitOnCapture?: boolean; // Auto-call onPhotosComplete when requirements met
}

export interface CapturedPhoto {
  clientId: string; // Stable id for uploads/retries
  blob: Blob;
  metadata: PhotoMetadata;
  preview: string; // Data URL for preview
  label?: string; // Optional label (e.g., "VIN", "Odomètre")
  uploadedUrl?: string; // Optional uploaded URL (set by parent)
  uploadStatus?: 'pending' | 'uploaded' | 'failed';
}

export interface PhotoMetadata {
  timestamp: Date;
  gps: { lat: number; lng: number } | null;
  size: number; // bytes
  width: number;
  height: number;
}

type CaptureState = 'idle' | 'requesting-permission' | 'ready' | 'capturing' | 'preview' | 'error';

export function PhotoCapture({
  onPhotosComplete,
  onCancel,
  minPhotos = 1,
  maxPhotos = 10,
  gpsPosition,
  label = 'Photos',
  requiredLabels,
  onPhotoCaptured,
  autoStart = false,
  autoSubmitOnCapture = false,
}: PhotoCaptureProps) {
  const [state, setState] = useState<CaptureState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [currentLabel, setCurrentLabel] = useState<string | undefined>(
    requiredLabels?.[0]
  );
  const lastAutoSubmitRef = useRef<string | null>(null);
  const pickNextLabel = useCallback(
    (existingPhotos: CapturedPhoto[]): string | undefined => {
      if (requiredLabels?.length) {
        const missing = requiredLabels.find(
          (label) => !existingPhotos.some((photo) => photo.label === label)
        );
        return missing ?? requiredLabels[requiredLabels.length - 1];
      }
      return currentLabel;
    },
    [requiredLabels, currentLabel]
  );

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMountedRef = useRef(true);

  // Cleanup function
  const cleanup = useCallback(() => {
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
    console.log('📸 PhotoCapture: Component mounted');
    console.log('  └─ Label:', label);
    console.log('  └─ Min photos:', minPhotos);
    console.log('  └─ Max photos:', maxPhotos);
    isMountedRef.current = true;
    
    return () => {
      console.log('📸 PhotoCapture: Component unmounting, cleaning up...');
      isMountedRef.current = false;
      cleanup();
    };
  }, [cleanup, label, minPhotos, maxPhotos]);

  // Request camera access
  const requestCameraAccess = useCallback(async () => {
    console.log('📸 PhotoCapture: Requesting camera access...');
    setState('requesting-permission');
    setError(null);

    try {
      console.log('  └─ Calling getUserMedia...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // Back camera on mobile
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      mediaStreamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Wait for video to be ready with metadata loaded
        await new Promise<void>((resolve, reject) => {
          if (!videoRef.current) {
            reject(new Error('Video ref lost'));
            return;
          }
          
          const video = videoRef.current;
          
          // If metadata already loaded
          if (video.readyState >= 2) {
            resolve();
            return;
          }
          
          // Wait for metadata
          const onLoadedMetadata = () => {
            video.removeEventListener('loadedmetadata', onLoadedMetadata);
            video.removeEventListener('error', onError);
            resolve();
          };
          
          const onError = (err: Event) => {
            video.removeEventListener('loadedmetadata', onLoadedMetadata);
            video.removeEventListener('error', onError);
            reject(new Error('Video failed to load'));
          };
          
          video.addEventListener('loadedmetadata', onLoadedMetadata);
          video.addEventListener('error', onError);
        });
        
        // Protect play() against unmount - ignore AbortError
        try {
          await videoRef.current.play();
        } catch (playError) {
          // Ignore AbortError if component unmounted during play
          if (playError instanceof Error && playError.name === 'AbortError') {
            console.log('  └─ ⚠️ Play interrupted (component unmounting)');
            return; // Exit gracefully
          }
          throw playError; // Re-throw other errors
        }
      }

      // Only update state if component is still mounted
      if (isMountedRef.current) {
        console.log('  └─ ✅ Camera access granted, stream ready');
        setState('ready');
      } else {
        console.log('  └─ ⚠️ Component unmounted, skipping state update');
      }
    } catch (err) {
      console.error('❌ PhotoCapture: Camera access error:', err);
      // Only update state if component is still mounted
      if (isMountedRef.current) {
        setError(
          'Impossible d\'accéder à la caméra. Veuillez autoriser l\'accès dans les paramètres.'
        );
        setState('error');
      }
    }
  }, []);

  // Capture photo
  const capturePhoto = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;

    setState('capturing');

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Wait for video metadata if not loaded
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        await new Promise((resolve) => {
          video.addEventListener('loadedmetadata', resolve, { once: true });
        });
      }
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      // Validate dimensions
      if (canvas.width === 0 || canvas.height === 0) {
        throw new Error('Invalid video dimensions');
      }

      // Draw video frame to canvas
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context not available');
      
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Draw watermark overlay (GPS + timestamp)
      ctx.font = '16px monospace';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(10, 10, 320, 60);
      ctx.fillStyle = 'white';
      ctx.fillText(
        new Date().toLocaleString('fr-CA', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        20,
        35
      );
      if (gpsPosition) {
        ctx.fillText(
          `📍 ${gpsPosition.lat.toFixed(6)}, ${gpsPosition.lng.toFixed(6)}`,
          20,
          55
        );
      }

      // Convert canvas to blob with compression
      const blob = await new Promise<Blob>((resolve, reject) => {
        try {
          // Check if canvas has valid content
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          if (!imageData || imageData.data.length === 0) {
            throw new Error('Canvas is empty');
          }

          canvas.toBlob(
            (blob) => {
              if (blob && blob.size > 0) {
                resolve(blob);
              } else {
                reject(new Error('Failed to create blob - blob is null or empty'));
              }
            },
            'image/jpeg',
            0.85 // 85% quality for good balance of size/quality
          );
        } catch (err) {
          reject(new Error(`Canvas error: ${err instanceof Error ? err.message : 'Unknown error'}`));
        }
      });

      // Create preview data URL
      const preview = canvas.toDataURL('image/jpeg', 0.85);

      // Create photo object
      const photo: CapturedPhoto = {
        clientId: typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `photo-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        blob,
        metadata: {
          timestamp: new Date(),
          gps: gpsPosition || null,
          size: blob.size,
          width: canvas.width,
          height: canvas.height,
        },
        preview,
        label: currentLabel,
        uploadStatus: 'pending',
      };

      const nextPhotos = [...photos, photo];
      setPhotos(nextPhotos);
      if (onPhotoCaptured) {
        Promise.resolve(onPhotoCaptured(photo)).catch((err) => {
          console.error('PhotoCapture: onPhotoCaptured error', err);
        });
      }

      if (autoSubmitOnCapture) {
        const meetsRequired = requiredLabels
          ? requiredLabels.every((req) => nextPhotos.some((p) => p.label === req))
          : nextPhotos.length >= minPhotos;
        if (meetsRequired && lastAutoSubmitRef.current !== photo.clientId) {
          lastAutoSubmitRef.current = photo.clientId;
          onPhotosComplete(nextPhotos);
        }
      }

      // Move to next required label if applicable
      if (requiredLabels && currentLabel) {
        const currentIndex = requiredLabels.indexOf(currentLabel);
        const nextLabel = requiredLabels[currentIndex + 1];
        setCurrentLabel(nextLabel);
      }

      setState('ready');
    } catch (err) {
      console.error('Photo capture error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(`Erreur lors de la capture: ${errorMessage}`);
      setState('error');
      
      // Auto-clear error after 5 seconds
      setTimeout(() => {
        setError(null);
        setState('ready');
      }, 5000);
    }
  }, [
    gpsPosition,
    currentLabel,
    requiredLabels,
    photos,
    onPhotoCaptured,
    autoSubmitOnCapture,
    minPhotos,
    onPhotosComplete,
  ]);

  // Delete photo
  const deletePhoto = useCallback((index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Upload from gallery/files
  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    try {
      let workingPhotos = [...photos];
      const newPhotos: CapturedPhoto[] = [];

      for (let i = 0; i < files.length && workingPhotos.length < maxPhotos; i++) {
        const file = files[i];
        
        // Validate file type
        if (!file.type.startsWith('image/')) {
          console.warn(`Skipping non-image file: ${file.name}`);
          continue;
        }

        // Create image to get dimensions
        const img = new Image();
        const imageUrl = URL.createObjectURL(file);
        
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = imageUrl;
        });

        // Create canvas and draw watermark
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          URL.revokeObjectURL(imageUrl);
          continue;
        }

        // Draw image
        ctx.drawImage(img, 0, 0);

        // Add watermark
        const watermarkText = `📍 ${new Date().toLocaleString('fr-CA')}${
          gpsPosition ? ` • ${gpsPosition.lat.toFixed(6)}, ${gpsPosition.lng.toFixed(6)}` : ''
        }`;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(10, canvas.height - 50, ctx.measureText(watermarkText).width + 20, 40);
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px monospace';
        ctx.fillText(watermarkText, 20, canvas.height - 20);

        // Convert to blob
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob);
              else reject(new Error('Failed to create blob'));
            },
            'image/jpeg',
            0.85
          );
        });

        // Create preview
        const preview = canvas.toDataURL('image/jpeg', 0.85);

        // Pick label sequentially using breadcrumb order (keeps Avant/Arrière/Gauche/Droite distinct)
        const labelForPhoto = pickNextLabel(workingPhotos);

        // Create photo object
        const photo: CapturedPhoto = {
          clientId: typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `photo-${Date.now()}-${Math.random().toString(16).slice(2)}`,
          blob,
          metadata: {
            timestamp: new Date(),
            gps: gpsPosition || null,
            size: blob.size,
            width: canvas.width,
            height: canvas.height,
          },
          preview,
          label: labelForPhoto,
          uploadStatus: 'pending',
        };

        workingPhotos = [...workingPhotos, photo];
        newPhotos.push(photo);
        if (onPhotoCaptured) {
          Promise.resolve(onPhotoCaptured(photo)).catch((err) => {
            console.error('PhotoCapture: onPhotoCaptured error', err);
          });
        }
        
        // Cleanup
        URL.revokeObjectURL(imageUrl);
      }

      if (newPhotos.length > 0) {
        const nextPhotos = [...photos, ...newPhotos];
        setPhotos(nextPhotos);

        if (autoSubmitOnCapture) {
          const meetsRequired = requiredLabels
            ? requiredLabels.every((req) => nextPhotos.some((p) => p.label === req))
            : nextPhotos.length >= minPhotos;
          const lastId = newPhotos[newPhotos.length - 1]?.clientId;
          if (meetsRequired && lastId && lastAutoSubmitRef.current !== lastId) {
            lastAutoSubmitRef.current = lastId;
            onPhotosComplete(nextPhotos);
          }
        }
      }

      if (requiredLabels?.length) {
        const nextMissing = requiredLabels.find(
          (label) => !workingPhotos.some((photo) => photo.label === label)
        );
        setCurrentLabel(nextMissing);
      }

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      console.error('File upload error:', err);
      setError('Erreur lors du téléversement du fichier');
    }
  }, [
    photos,
    maxPhotos,
    gpsPosition,
    pickNextLabel,
    onPhotoCaptured,
    requiredLabels,
    autoSubmitOnCapture,
    minPhotos,
    onPhotosComplete,
  ]);

  // Submit photos
  const handleSubmit = useCallback(() => {
    onPhotosComplete(photos);
    // Note: Ne pas appeler cleanup() ici car onPhotosComplete est async
    // Le parent gère la fermeture via setShowPhotoCapture(false)
    // cleanup() sera appelé automatiquement lors du unmount
  }, [photos, onPhotosComplete]);

  // Cancel and cleanup
  const handleCancel = useCallback(() => {
    cleanup();
    onCancel?.();
  }, [cleanup, onCancel]);

  const canTakeMore = photos.length < maxPhotos;
  const hasMinimum = photos.length >= minPhotos;
  const hasAllRequired = requiredLabels
    ? requiredLabels.every((label) =>
        photos.some((photo) => photo.label === label)
      )
    : hasMinimum;

  useEffect(() => {
    if (autoStart && state === 'idle') {
      requestCameraAccess();
    }
  }, [autoStart, requestCameraAccess, state]);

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

      {/* Camera Preview */}
      <div className="bg-black flex-1 flex items-center justify-center px-4">
        <div className="relative w-full max-w-4xl aspect-video bg-black rounded-xl overflow-hidden border border-slate-800">
          <video
            ref={videoRef}
            className="w-full h-full object-contain bg-black"
            playsInline
            autoPlay
            muted
          />

          {(state === 'ready' || state === 'capturing') && (
            <>
              {/* Current label indicator */}
              {currentLabel && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold">
                  Photo: {currentLabel}
                </div>
              )}

              {/* GPS + Timestamp preview */}
              <div className="absolute bottom-4 left-4 bg-black/70 text-white text-xs px-3 py-2 rounded-lg font-mono">
                <div className="text-[10px] opacity-80">
                  {new Date().toLocaleString('fr-CA', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
                {gpsPosition && (
                  <div className="text-[10px] opacity-80">
                    📍 {gpsPosition.lat.toFixed(6)}, {gpsPosition.lng.toFixed(6)}
                  </div>
                )}
              </div>

              {/* Photo count */}
              <div className="absolute top-4 right-4 bg-black/70 text-white px-3 py-2 rounded-lg font-semibold">
                {photos.length} / {maxPhotos}
              </div>
            </>
          )}
        </div>

        {/* State Messages */}
        {state === 'idle' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
            <div className="text-center text-white px-6">
              <div className="text-6xl mb-4">📸</div>
              <h3 className="text-xl font-semibold mb-2">{label}</h3>
              <p className="text-sm text-slate-400 mb-2">
                {minPhotos === maxPhotos
                  ? `${minPhotos} photo${minPhotos > 1 ? 's' : ''} requise${minPhotos > 1 ? 's' : ''}`
                  : `${minPhotos} à ${maxPhotos} photos`}
              </p>
              {requiredLabels && (
                <p className="text-xs text-slate-500 mb-6">
                  {requiredLabels.join(', ')}
                </p>
              )}
              <button
                onClick={requestCameraAccess}
                className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
              >
                Accéder à la Caméra
              </button>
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

        {/* Hidden canvas for photo capture */}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Thumbnails */}
      {photos.length > 0 && (
        <div className="bg-slate-800 p-3">
          <div className="flex gap-2 overflow-x-auto">
            {photos.map((photo, index) => (
              <div key={index} className="relative flex-shrink-0">
                <img
                  src={photo.preview}
                  alt={`Photo ${index + 1}`}
                  className="w-20 h-20 object-cover rounded-lg"
                />
                {photo.label && (
                  <div className="absolute top-1 left-1 bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded">
                    {photo.label}
                  </div>
                )}
                <button
                  onClick={() => deletePhoto(index)}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs font-bold transition-colors"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="bg-slate-900 p-6 space-y-4">
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={!canTakeMore || state !== 'ready'}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-md font-semibold transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Galerie
          </button>

          <button
            onClick={capturePhoto}
            disabled={!canTakeMore || state !== 'ready'}
            className="w-20 h-20 bg-white hover:bg-slate-200 disabled:bg-slate-600 rounded-full flex items-center justify-center shadow-2xl transition-colors"
            title="Prendre une photo"
          >
            <div className="w-14 h-14 border-4 border-slate-900 rounded-full" />
          </button>

          <button
            onClick={handleSubmit}
            disabled={!hasAllRequired}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded-md font-semibold transition-colors flex items-center gap-2"
          >
            ✅ Soumettre ({photos.length})
          </button>
        </div>

        {/* Label Selector */}
        {requiredLabels && (
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-wide text-slate-300">
            {requiredLabels.map((reqLabel, idx) => {
              const hasPhoto = photos.some((p) => p.label === reqLabel);
              const isActive = reqLabel === currentLabel;
              return (
                <div
                  key={reqLabel}
                  className={`flex items-center gap-1 transition-colors ${
                    idx === requiredLabels.findIndex((l) => l === currentLabel)
                      ? 'text-white'
                      : 'text-slate-400'
                  }`}
                >
                  <button
                    onClick={() => setCurrentLabel(reqLabel)}
                    disabled={hasPhoto || state !== 'ready'}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                      hasPhoto
                        ? 'bg-green-600 text-white'
                        : isActive
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                    }`}
                  >
                    {hasPhoto ? '✓ ' : ''}{reqLabel}
                  </button>
                  {idx < requiredLabels.length - 1 && (
                    <span className={`text-xs ${hasPhoto ? 'text-slate-500' : 'text-slate-400'}`}>→</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileUpload}
          name="photo-upload"
          id="photo-upload"
          className="hidden"
        />

        {!hasAllRequired && (
          <p className="text-xs text-center text-amber-400">
            {requiredLabels
              ? 'Toutes les photos requises doivent être prises'
              : `Minimum ${minPhotos} photo${minPhotos > 1 ? 's' : ''} requise${minPhotos > 1 ? 's' : ''}`}
          </p>
        )}
      </div>
    </div>
  );
}
