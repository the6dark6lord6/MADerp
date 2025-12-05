'use client';

import { FeedEntry } from '@/lib/hooks/useIncidentFeed';
import { MediaViewer, type MediaData } from '@/components/media';
import { renderFriendlyText, type ViewerRole } from '@/lib/utils/feedRenderer';
import { useState } from 'react';

interface IncidentConversationCardProps {
  entries: FeedEntry[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  currentUserId: string; // ID de l'utilisateur connecté pour align messages
  viewerRole?: ViewerRole;
  // Info incident pour l'en-tête
  incidentInfo?: {
    clientCompany: string;
    locationAddress: string;
    createdAt: Date;
  };
}

// Labels de contexte de rôle (affiché après le nom)
const roleContextLabels: Record<FeedEntry['authorRole'], string> = {
  tech: 'Tech',
  dispatcher: 'Dispatch',
  admin: 'Admin',
  client: 'Client',
  system: 'Système',
};

const entryIcons: Record<FeedEntry['entryType'], string> = {
  note: '💬',
  state_change: '⚙️',
  media: '📎',
  system_alert: '🚨',
  question: '❓',
  answer: '✅',
  ai_summary: '🤖',
};

const normalizeAttachments = (attachments?: any[]) => {
  if (!Array.isArray(attachments)) return [];
  const seen = new Set<string>();
  return attachments
    .map((att, idx) => {
      if (!att) return null;
      if (typeof att === 'string') {
        return { type: 'photo', url: att, title: `Media ${idx + 1}` };
      }
      const type = att.type || att.kind || 'photo';
      const url = att.url || att.href;
      if (!url) return null;
      const title = att.title || att.label || att.name || `Media ${idx + 1}`;
      const key = `${type}-${url}-${title}`;
      if (seen.has(key)) return null;
      seen.add(key);
      return { ...att, type, url, title };
    })
    .filter(Boolean) as Array<{ type: string; url: string; title?: string; label?: string }>;
};


export function IncidentConversationCard({
  entries,
  loading,
  error,
  onRefresh,
  currentUserId,
  viewerRole = 'dispatcher',
  incidentInfo,
}: IncidentConversationCardProps) {
  const [viewerMedia, setViewerMedia] = useState<MediaData | null>(null);

  // Format date pour l'en-tête
  const formatIncidentDate = (date: Date) => {
    return date.toLocaleDateString('fr-CA', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="text-slate-500 text-sm">Chargement du fil...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white border border-red-200 rounded-lg p-4">
        <div className="text-red-600 text-sm mb-2">Erreur: {error}</div>
        <button
          onClick={onRefresh}
          className="text-sm text-blue-600 hover:text-blue-700"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg">
      {/* En-tête avec info incident */}
      {incidentInfo && (
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
          <p className="text-sm font-semibold text-slate-900">
            {incidentInfo.clientCompany}
          </p>
          <p className="text-xs text-slate-600">
            {formatIncidentDate(incidentInfo.createdAt)}, {incidentInfo.locationAddress}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Conversation incident
          </p>
          <p className="text-xs text-slate-500">
            Journal partagé entre tous les rôles
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="text-xs text-blue-600 hover:text-blue-700"
        >
          Rafraîchir
        </button>
      </div>

      <div className="max-h-[480px] overflow-y-auto divide-y divide-slate-100">
        {entries.length === 0 && (
          <div className="px-4 py-6 text-sm text-slate-500">
            Aucun évènement enregistré pour l'instant.
          </div>
        )}

        {entries.map((entry) => {
          // Format date/heure lisible
          // createdAt peut être en secondes (timestamp Unix) ou millisecondes
          // Si < 10000000000, c'est en secondes (avant an 2286), sinon millisecondes
          const timestamp = entry.createdAt < 10000000000 
            ? entry.createdAt * 1000 
            : entry.createdAt;
          
          const entryDate = new Date(timestamp);
          
          // Vérifier si date valide
          const formattedDate = isNaN(entryDate.getTime())
            ? 'Date invalide'
            : entryDate.toLocaleString('fr-CA', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

          // Construire le label d'auteur (Nom + Contexte de rôle)
          const authorLabel = entry.authorId
            ? `${entry.authorName || 'Inconnu'} ${roleContextLabels[entry.authorRole]}`
            : 'Système';

          // Déterminer si c'est le message de l'utilisateur connecté
          const isOwnMessage = entry.authorId === currentUserId;
          const isSystem = entry.authorRole === 'system';
          const friendly = renderFriendlyText(entry, viewerRole);
          const attachmentsSource =
            Array.isArray(entry.attachments) && entry.attachments.length
              ? entry.attachments
              : Array.isArray(entry.contentJson?.attachments)
              ? entry.contentJson.attachments
              : Array.isArray(entry.contentJson?.photos)
              ? entry.contentJson.photos
              : [];
          const attachments = normalizeAttachments(attachmentsSource);
          const fromState = entry.contentJson?.fromState;
          const toState = entry.contentJson?.toState || entry.contentJson?.state || entry.contentJson?.to;
          const hasDistinctStates =
            entry.entryType === 'state_change' &&
            fromState &&
            toState &&
            fromState !== toState;
          const showStateBadges = hasDistinctStates;
          const hasContent = Boolean(friendly) || showStateBadges || attachments.length > 0;

          // Éviter d'afficher une bulle vide (ex. state_change sans template ni données)
          if (!hasContent) {
            return null;
          }

          return (
            <div
              key={entry.id}
              className={`px-4 py-3 ${
                isSystem ? 'flex justify-center' : isOwnMessage ? 'flex justify-end' : 'flex justify-start'
              }`}
            >
              <div
                className={`space-y-1 ${
                  isSystem ? 'max-w-sm text-center' : 'max-w-[70%]'
                }`}
              >
                {/* Header avec auteur et date */}
                <div
                  className={`flex items-center gap-2 text-xs ${
                    isOwnMessage ? 'justify-end' : 'justify-start'
                  } ${isSystem ? 'justify-center' : ''}`}
                >
                  {!isOwnMessage && !isSystem && (
                    <>
                      <span>{entryIcons[entry.entryType] || '•'}</span>
                      <span className="font-semibold text-slate-700">{authorLabel}</span>
                      <span>•</span>
                    </>
                  )}
                  <span className="text-slate-500">{formattedDate}</span>
                  {isOwnMessage && !isSystem && (
                    <>
                      <span>•</span>
                      <span className="font-semibold text-slate-700">Vous</span>
                      <span>{entryIcons[entry.entryType] || '•'}</span>
                    </>
                  )}
                </div>

                {/* Bulle de message */}
                <div
                  className={`rounded-2xl px-4 py-3 space-y-2 ${
                    isSystem
                      ? 'bg-slate-100 text-slate-700 italic text-sm'
                      : isOwnMessage
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-900'
                  }`}
                >
                  {friendly ? (
                    <p className="text-sm whitespace-pre-line">
                      {friendly}
                    </p>
                  ) : null}

                  {showStateBadges && (
                    <div className="text-xs flex items-center gap-2 justify-center">
                      <span className="px-2 py-1 bg-white bg-opacity-20 rounded-full">
                        {fromState}
                      </span>
                      <span>→</span>
                      <span className="px-2 py-1 bg-white bg-opacity-20 rounded-full">
                        {toState}
                      </span>
                    </div>
                  )}

                  {attachments.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {attachments.map((attachment: any, index: number) => {
                        const attType = attachment.type || 'photo';
                        const isImg = attType === 'photo' || attType === 'image';
                        const attTitle = attachment.title || attachment.label || `Media ${index + 1}`;
                        const ts = entry.createdAt < 10000000000 ? entry.createdAt * 1000 : entry.createdAt;
                        return (
                          <button
                            key={`${entry.id}-att-${index}`}
                            onClick={() =>
                              setViewerMedia({
                                id: `${entry.id}-att-${index}`,
                                type: attType,
                                url: attachment.url,
                                title: attTitle,
                                timestamp: new Date(ts),
                              })
                            }
                            className={`aspect-square border rounded-lg overflow-hidden relative ${
                              isOwnMessage
                                ? 'border-blue-400 bg-blue-500 bg-opacity-10'
                                : 'border-slate-200 bg-white'
                            }`}
                            title={attTitle}
                          >
                            {isImg && attachment.url ? (
                              <img
                                src={attachment.url}
                                alt={attTitle}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-slate-600">
                                {attType === 'video'
                                  ? '🎥'
                                  : attType === 'audio'
                                  ? '🎧'
                                  : '📎'}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <MediaViewer media={viewerMedia} onClose={() => setViewerMedia(null)} />
    </div>
  );
}

