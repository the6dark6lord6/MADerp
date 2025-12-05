'use client';
/* eslint-disable @next/next/no-img-element */

import { useState } from 'react';
import { PhotoCapture, type CapturedPhoto } from '@/components/media/PhotoCapture';
import { VideoRecorder } from '@/components/media/VideoRecorder';
import { AudioRecorder } from '@/components/media/AudioRecorder';
import { MediaManager } from '@/components/media/MediaManager';
import type { MediaData } from '@/components/media/MediaItem';
import { MissionCaptureFlow } from '@/components/capture';
import { submitCaptureSession } from '@/lib/services/capture-submit';
import { CaptureOverlayDemo } from './CaptureOverlayDemo';

export default function TestCapturePage() {
  const [testMode, setTestMode] = useState<'photo' | 'video' | 'audio' | 'manager' | null>(null);
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [mediaItems, setMediaItems] = useState<MediaData[]>([]);
  const demoIncidentId = 'demo-incident';
  const demoTechId = 'demo-tech';
  const missionSteps = [
    { key: 'coin-av-g', type: 'photo' as const, label: 'Coin avant gauche', required: true },
    { key: 'coin-av-d', type: 'photo' as const, label: 'Coin avant droit', required: true },
    { key: 'coin-ar-g', type: 'photo' as const, label: 'Coin arrière gauche', required: true },
    { key: 'coin-ar-d', type: 'photo' as const, label: 'Coin arrière droit', required: true },
    { key: 'vin', type: 'photo' as const, label: 'VIN', required: true },
    { key: 'odo', type: 'photo' as const, label: 'Odomètre', required: true },
    { key: 'video-diag', type: 'video' as const, label: 'Vidéo diagnostic', required: false },
    { key: 'audio-note', type: 'audio' as const, label: 'Note vocale', required: false },
  ];

  const photoLabels = [
    { id: 'vin', label: 'VIN' },
    { id: 'odometer', label: 'Odomètre' },
    { id: 'unit', label: 'Numéro Unité' },
    { id: 'damage', label: 'Dommage' },
  ];

  const handlePhotosComplete = (photos: CapturedPhoto[]) => {
    console.info('Photos submitted:', photos);
    setCapturedPhotos(photos);
    setTestMode(null);
    alert(`✅ ${photos.length} photo(s) capturée(s)!`);
  };

  const handleVideoComplete = (videoBlob: Blob, metadata: any) => {
    console.info('Video submitted:', videoBlob, metadata);
    const url = URL.createObjectURL(videoBlob);
    setVideoUrl(url);
    setTestMode(null);
    alert('✅ Vidéo capturée!');
  };

  const handleAudioComplete = (audioBlob: Blob, metadata: any) => {
    console.info('Audio submitted:', audioBlob, metadata);
    const url = URL.createObjectURL(audioBlob);
    setAudioUrl(url);
    setTestMode(null);
    alert('✅ Audio capturé!');
  };

  const handleMediaUpdate = (items: MediaData[]) => {
    console.info('Media items updated:', items);
    setMediaItems(items);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">🧪 Test Capture Média</h1>

        <div className="mb-8 space-y-3">
          <div>
            <h2 className="text-xl font-semibold">Overlay + upload queue</h2>
            <p className="text-sm text-gray-300">
              Capture plein �cran mont�e une seule fois, envoi dans file d&apos;upload
              s�quentielle avec gardes navigation/back.
            </p>
          </div>
          <CaptureOverlayDemo incidentId={demoIncidentId} techId={demoTechId} />
        </div>

        <div className="mb-8 space-y-3">
          <div>
            <h2 className="text-xl font-semibold">Mission mobile-first (auto-submit)</h2>
            <p className="text-sm text-gray-300">
              Flow 1-2 clics: CTA permissions, cam�ra/mic auto-pr�te, auto-submit d�s que tout est
              en file (offline OK) avec preview→qualit�.
            </p>
          </div>
          <MissionCaptureFlow
            jobId={demoIncidentId}
            incidentId={demoIncidentId}
            techId={demoTechId}
            steps={missionSteps}
            onAutoSubmit={submitCaptureSession}
          />
        </div>

        {/* Menu de test */}
        {testMode === null && (
          <div className="space-y-4">
            <div className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Choisir un type de capture</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => setTestMode('photo')}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition"
                >
                  📸 Tester Photos
                </button>
                <button
                  onClick={() => setTestMode('video')}
                  className="bg-green-600 hover:bg-green-700 text-white font-semibold py-4 px-6 rounded-lg transition"
                >
                  📹 Tester Vidéo
                </button>
                <button
                  onClick={() => setTestMode('audio')}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-4 px-6 rounded-lg transition"
                >
                  🎤 Tester Audio
                </button>
                <button
                  onClick={() => setTestMode('manager')}
                  className="bg-orange-600 hover:bg-orange-700 text-white font-semibold py-4 px-6 rounded-lg transition"
                >
                  📂 Tester MediaManager
                </button>
              </div>
            </div>

            {/* Résumé des captures */}
            <div className="bg-gray-800 rounded-lg p-6 space-y-4">
              <h2 className="text-xl font-semibold">Captures effectuées</h2>
              
              {/* Photos */}
              <div className="border-t border-gray-700 pt-4">
                <h3 className="font-semibold mb-2">📸 Photos: {capturedPhotos.length}</h3>
                {capturedPhotos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2">
                    {capturedPhotos.map((photo, idx) => (
                      <div key={idx} className="relative">
                        <img 
                          src={photo.preview} 
                          alt={photo.label || `Photo ${idx + 1}`}
                          className="w-full h-24 object-cover rounded border border-gray-600"
                        />
                        <div className="text-xs text-gray-400 mt-1 truncate">
                          {photo.label || 'Sans label'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Vidéo */}
              <div className="border-t border-gray-700 pt-4">
                <h3 className="font-semibold mb-2">📹 Vidéo</h3>
                {videoUrl ? (
                  <video 
                    src={videoUrl} 
                    controls 
                    className="w-full max-w-md rounded border border-gray-600"
                  />
                ) : (
                  <p className="text-gray-400">Aucune vidéo capturée</p>
                )}
              </div>

              {/* Audio */}
              <div className="border-t border-gray-700 pt-4">
                <h3 className="font-semibold mb-2">🎤 Audio</h3>
                {audioUrl ? (
                  <audio 
                    src={audioUrl} 
                    controls 
                    className="w-full max-w-md"
                  />
                ) : (
                  <p className="text-gray-400">Aucun audio capturé</p>
                )}
              </div>

              {/* MediaManager items */}
              {mediaItems.length > 0 && (
                <div className="border-t border-gray-700 pt-4">
                  <h3 className="font-semibold mb-2">📂 MediaManager: {mediaItems.length} items</h3>
                  <div className="space-y-2">
                    {mediaItems.map((item, idx) => (
                      <div key={idx} className="bg-gray-700 p-3 rounded">
                        <div className="font-medium">{item.type.toUpperCase()}</div>
                        <div className="text-sm text-gray-400">
                          {item.title || 'Sans titre'} - {item.timestamp.toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Instructions */}
            <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-6">
              <h3 className="font-semibold mb-2">📋 Instructions de test</h3>
              <ul className="text-sm space-y-2 list-disc list-inside text-gray-300">
                <li><strong>Photos:</strong> Teste capture multiple, labels, watermarking, upload depuis galerie</li>
                <li><strong>Vidéo:</strong> Teste enregistrement 30-90s, overlay GPS+timestamp, upload fichier</li>
                <li><strong>Audio:</strong> Teste enregistrement 10-180s, timer real-time, upload fichier</li>
                <li><strong>MediaManager:</strong> Teste preview, edit, delete, replace médias</li>
                <li>Chaque composant a un bouton <strong>X</strong> pour sortir facilement</li>
                <li>Option <strong>Upload</strong> disponible sur tous les types</li>
                <li>Permissions nécessaires: 📷 Camera, 🎤 Microphone, 📍 GPS (pour watermarks)</li>
              </ul>
            </div>

            {/* Permissions */}
            <div className="bg-yellow-900/30 border border-yellow-600 rounded-lg p-6">
              <h3 className="font-semibold mb-2">⚠️ Configuration requise</h3>
              <ul className="text-sm space-y-2 list-disc list-inside text-gray-300">
                <li>Pour <strong>desktop</strong>: http://localhost:3001 (permissions limitées)</li>
                <li>Pour <strong>mobile</strong>: HTTPS requis (utiliser ngrok)</li>
                <li>Navigateur moderne avec support MediaDevices API</li>
              </ul>
            </div>
          </div>
        )}

        {/* PhotoCapture */}
        {testMode === 'photo' && (
          <PhotoCapture
            onPhotosComplete={handlePhotosComplete}
            onCancel={() => setTestMode(null)}
            requiredLabels={photoLabels.map(l => l.label)}
            minPhotos={1}
            maxPhotos={6}
            label="Test Capture Média"
          />
        )}

        {/* VideoRecorder */}
        {testMode === 'video' && (
          <VideoRecorder
            onRecordingComplete={handleVideoComplete}
            onCancel={() => setTestMode(null)}
            minDuration={10}
            maxDuration={90}
            label="Test Vidéo"
          />
        )}

        {/* AudioRecorder */}
        {testMode === 'audio' && (
          <AudioRecorder
            onRecordingComplete={handleAudioComplete}
            onCancel={() => setTestMode(null)}
            minDuration={5}
            maxDuration={180}
            label="Test Audio"
          />
        )}

        {/* MediaManager */}
        {testMode === 'manager' && (
          <div className="bg-gray-800 rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">📂 MediaManager Test</h2>
              <button
                onClick={() => setTestMode(null)}
                className="text-gray-400 hover:text-white text-2xl"
              >
                ✕
              </button>
            </div>
            <MediaManager
              medias={mediaItems}
              onMediasChange={handleMediaUpdate}
              onCapture={() => alert('Capture déclenchée - À implémenter')}
              captureLabel="+ Ajouter Média"
              allowMultiple={true}
              maxItems={10}
            />
          </div>
        )}
      </div>
    </div>
  );
}
