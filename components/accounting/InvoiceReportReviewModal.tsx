/**
 * InvoiceReportReviewModal - Étape 2 du processus de facturation
 * 
 * Permet au comptable de réviser le rapport d'incident complet:
 * - Timeline détaillée de l'intervention (phases)
 * - Médias (photos/vidéos) prises par le tech
 * - Logbook entries (notes chronologiques)
 * - Notes finales du technicien
 * 
 * Objectif: Transparence totale - Le comptable voit TOUT ce que le tech a fait
 */

'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { X, Clock, Camera, FileText, MapPin, ChevronRight, Play } from 'lucide-react';

interface TimelinePhase {
  name: string;
  startTime: Date;
  endTime: Date;
  durationMinutes: number;
  status: 'completed' | 'skipped';
}

interface MediaItem {
  id: string;
  type: 'photo' | 'video';
  url: string;
  capturedAt: Date;
  phase?: string;
}

interface LogbookEntry {
  id: string;
  timestamp: Date;
  type: string;
  content: string;
}

interface ReportData {
  timeline: TimelinePhase[];
  medias: MediaItem[];
  logbookEntries: LogbookEntry[];
  techNotes: string;
  totalDurationMinutes: number;
}

interface InvoiceReportReviewModalProps {
  incidentId: string;
  isOpen: boolean;
  onClose: () => void;
  onBack: () => void;
  onNext: () => void;
}

export function InvoiceReportReviewModal({
  incidentId,
  isOpen,
  onClose,
  onBack,
  onNext,
}: InvoiceReportReviewModalProps) {
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);

  // Load report data when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const fetchReportData = async () => {
      setLoading(true);
      try {
        // Fetch incident avec state context, medias, logbook
        const response = await fetch(`/api/incidents/${incidentId}/report`);
        if (!response.ok) throw new Error('Failed to fetch');
        
        const data = await response.json();
        setReportData(data);
        
      } catch (error) {
        console.error('Error fetching report data:', error);
        // Continue avec données vides si erreur
        setReportData({
          timeline: [],
          medias: [],
          logbookEntries: [],
          techNotes: '',
          totalDurationMinutes: 0,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchReportData();
  }, [isOpen, incidentId]);

  // Format duration
  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins.toString().padStart(2, '0')}min`;
    }
    return `${mins} min`;
  };

  // Format time
  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('fr-CA', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div className="fixed inset-0 bg-black/50" onClick={onClose}></div>

        {/* Modal */}
        <div className="relative bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Révision Rapport d'Incident
                </h2>
                <p className="text-sm text-slate-600">
                  Étape 2/4 - Vérifier le travail effectué
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 space-y-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-slate-600">Chargement du rapport...</p>
              </div>
            ) : reportData ? (
              <>
                {/* Timeline Intervention */}
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-blue-600" />
                    Timeline Intervention
                    <span className="ml-auto text-sm font-normal text-slate-600">
                      Durée totale: {formatDuration(reportData.totalDurationMinutes)}
                    </span>
                  </h3>
                  
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div className="space-y-3">
                      {reportData.timeline.length === 0 ? (
                        <p className="text-sm text-slate-500 text-center py-4">
                          Aucune donnée de timeline disponible
                        </p>
                      ) : (
                        reportData.timeline.map((phase, idx) => (
                          <div key={idx} className="flex items-center gap-4">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-green-100 flex-shrink-0">
                              <ChevronRight className="w-4 h-4 text-green-600" />
                            </div>
                            <div className="flex-1 flex items-center justify-between">
                              <div>
                                <p className="font-medium text-slate-900">{phase.name}</p>
                                <p className="text-xs text-slate-500">
                                  {formatTime(phase.startTime)} - {formatTime(phase.endTime)}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold text-blue-600">
                                  {formatDuration(phase.durationMinutes)}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Médias */}
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                    <Camera className="w-5 h-5 text-purple-600" />
                    Médias Capturés
                    <span className="ml-auto text-sm font-normal text-slate-600">
                      {reportData.medias.length} fichier(s)
                    </span>
                  </h3>
                  
                  {reportData.medias.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-8 text-center">
                      <Camera className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm text-slate-500">
                        Aucun média capturé pour cette intervention
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-3">
                      {reportData.medias.map((media) => (
                        <button
                          key={media.id}
                          onClick={() => setSelectedMedia(media)}
                          className="relative aspect-square rounded-lg overflow-hidden border-2 border-slate-200 hover:border-blue-500 transition-colors group"
                        >
                          {media.type === 'photo' ? (
                            <Image
                              src={media.url}
                              alt="Média intervention"
                              fill
                              sizes="(max-width: 768px) 33vw, 200px"
                              className="object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                              <Play className="w-8 h-8 text-white group-hover:scale-110 transition-transform" />
                            </div>
                          )}
                          <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs px-2 py-1">
                            {media.type === 'photo' ? '📸' : '🎥'} {formatTime(media.capturedAt)}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Logbook Entries */}
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-green-600" />
                    Logbook Entries
                    <span className="ml-auto text-sm font-normal text-slate-600">
                      {reportData.logbookEntries.length} entrée(s)
                    </span>
                  </h3>
                  
                  {reportData.logbookEntries.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-8 text-center">
                      <FileText className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm text-slate-500">
                        Aucune entrée logbook
                      </p>
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg divide-y divide-slate-200">
                      {reportData.logbookEntries.map((entry) => (
                        <div key={entry.id} className="p-3 hover:bg-slate-100 transition-colors">
                          <div className="flex items-start gap-3">
                            <div className="text-xs text-slate-500 font-mono w-16 flex-shrink-0">
                              {formatTime(entry.timestamp)}
                            </div>
                            <div className="flex-1">
                              <p className="text-sm text-slate-700">{entry.content}</p>
                              {entry.type !== 'note' && (
                                <span className="text-xs text-slate-500 mt-1 inline-block">
                                  {entry.type}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tech Notes */}
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">
                    Notes du Technicien
                  </h3>
                  
                  {reportData.techNotes ? (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">
                        {reportData.techNotes}
                      </p>
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-center">
                      <p className="text-sm text-slate-500">
                        Aucune note additionnelle du technicien
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between">
            <button
              onClick={onBack}
              className="flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-100 transition-colors"
            >
              <span className="text-lg">←</span>
              Retour
            </button>
            <button
              onClick={onNext}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold rounded-lg transition-colors"
            >
              Suivant: Facturation
              <span className="text-lg">→</span>
            </button>
          </div>
        </div>

        {/* Media Lightbox */}
        {selectedMedia && (
          <div 
            className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4"
            onClick={() => setSelectedMedia(null)}
          >
            <button
              className="absolute top-4 right-4 text-white/80 hover:text-white"
              onClick={() => setSelectedMedia(null)}
            >
              <X className="w-8 h-8" />
            </button>
            
            {selectedMedia.type === 'photo' ? (
              <div
                className="relative max-w-full max-h-full w-full h-full"
                onClick={(e) => e.stopPropagation()}
              >
                <Image
                  src={selectedMedia.url}
                  alt="Média intervention"
                  fill
                  sizes="100vw"
                  className="object-contain rounded-lg"
                  unoptimized
                />
              </div>
            ) : (
              <video
                src={selectedMedia.url}
                controls
                autoPlay
                className="max-w-full max-h-full rounded-lg"
                onClick={(e) => e.stopPropagation()}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
