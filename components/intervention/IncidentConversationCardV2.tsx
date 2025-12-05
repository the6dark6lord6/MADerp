'use client';

import { FeedEntry } from '@/lib/hooks/useIncidentFeed';
import { MediaViewer, type MediaData } from '@/components/media';
import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';

interface IncidentConversationCardProps {
  entries: FeedEntry[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  currentUserId: string; // ID de l'utilisateur connecté
  incidentInfo?: {
    clientCompany: string;
    locationAddress: string;
    createdAt: Date;
  };
}

const roleConfig: Record<
  FeedEntry['authorRole'],
  { label: string; icon: string; color: string; bgColor: string }
> = {
  tech: {
    label: 'Technicien',
    icon: '🔧',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
  },
  dispatcher: {
    label: 'Dispatcher',
    icon: '📡',
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
  },
  admin: {
    label: 'Admin',
    icon: '👤',
    color: 'text-slate-700',
    bgColor: 'bg-slate-50',
  },
  client: {
    label: 'Client',
    icon: '🏢',
    color: 'text-green-700',
    bgColor: 'bg-green-50',
  },
  system: {
    label: 'Système',
    icon: '⚙️',
    color: 'text-slate-500',
    bgColor: 'bg-slate-100',
  },
};

const entryTypeConfig: Record<FeedEntry['entryType'], { icon: string; label: string }> = {
  note: { icon: '💬', label: 'Note' },
  state_change: { icon: '🔄', label: 'Changement état' },
  media: { icon: '📎', label: 'Média' },
  system_alert: { icon: '🚨', label: 'Alerte' },
  question: { icon: '❓', label: 'Question' },
  answer: { icon: '✅', label: 'Réponse' },
  ai_summary: { icon: '🤖', label: 'Résumé IA' },
};

// Fonction pour formater timestamp relatif
function formatRelativeTime(timestamp: number): string {
  // Convertir en millisecondes si nécessaire
  const timestampMs = timestamp < 10000000000 ? timestamp * 1000 : timestamp;
  
  const entryDate = new Date(timestampMs);
  
  // Vérifier si date valide
  if (isNaN(entryDate.getTime())) {
    return 'Date invalide';
  }
  
  const now = Date.now();
  const diffMs = now - timestampMs;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "À l'instant";
  if (diffMins < 60) return `Il y a ${diffMins} min`;
  if (diffHours < 24) return `Il y a ${diffHours}h`;
  if (diffDays === 1) return 'Hier';
  if (diffDays < 7) return `Il y a ${diffDays} jours`;

  return entryDate.toLocaleDateString('fr-CA', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Fonction pour grouper entries par date
function groupEntriesByDate(entries: FeedEntry[]): Map<string, FeedEntry[]> {
  const groups = new Map<string, FeedEntry[]>();

  entries.forEach((entry) => {
    const date = new Date(entry.createdAt * 1000);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let dateKey: string;
    if (date.toDateString() === today.toDateString()) {
      dateKey = "Aujourd'hui";
    } else if (date.toDateString() === yesterday.toDateString()) {
      dateKey = 'Hier';
    } else {
      dateKey = date.toLocaleDateString('fr-CA', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      });
    }

    if (!groups.has(dateKey)) {
      groups.set(dateKey, []);
    }
    groups.get(dateKey)!.push(entry);
  });

  return groups;
}

export function IncidentConversationCardV2({
  entries,
  loading,
  error,
  onRefresh,
  currentUserId,
  incidentInfo,
}: IncidentConversationCardProps) {
  const [viewerMedia, setViewerMedia] = useState<MediaData | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  // Auto-scroll vers le bas quand nouvelles entries
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, autoScroll]);

  // Désactiver auto-scroll si user scroll manuellement
  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
      setAutoScroll(isAtBottom);
    }
  };

  const groupedEntries = groupEntriesByDate(entries);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-slate-200 rounded animate-pulse w-32" />
            <div className="h-3 bg-slate-100 rounded animate-pulse w-48" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white border border-red-200 rounded-xl shadow-sm p-6">
        <div className="flex items-center gap-3 text-red-600 mb-4">
          <span className="text-2xl">⚠️</span>
          <div>
            <p className="font-semibold">Erreur de chargement</p>
            <p className="text-sm text-red-500">{error}</p>
          </div>
        </div>
        <button
          onClick={onRefresh}
          className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors"
        >
          Réessayer
        </button>
      </div>
    );
  }

  // Format date pour l'en-tête
  const formatIncidentDate = (date: Date) => {
    return date.toLocaleDateString('fr-CA', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col h-full">
      {/* En-tête avec info incident */}
      {incidentInfo && (
        <div className="px-6 py-3 border-b border-slate-200 bg-slate-50">
          <p className="text-sm font-semibold text-slate-900">
            {incidentInfo.clientCompany}
          </p>
          <p className="text-xs text-slate-600">
            {formatIncidentDate(incidentInfo.createdAt)}, {incidentInfo.locationAddress}
          </p>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-xl">
            💬
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Conversation Incident
            </h3>
            <p className="text-xs text-slate-500">
              {entries.length} {entries.length === 1 ? 'message' : 'messages'}
            </p>
          </div>
        </div>
        <button
          onClick={onRefresh}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors group"
          title="Rafraîchir"
        >
          <svg
            className="w-5 h-5 text-slate-500 group-hover:text-slate-700 group-hover:rotate-180 transition-transform duration-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </button>
      </div>

      {/* Messages Container */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-6 space-y-6"
        style={{ maxHeight: 'calc(100vh - 400px)', minHeight: '400px' }}
      >
        {entries.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-3xl mb-4">
              💬
            </div>
            <p className="text-slate-900 font-medium mb-1">Aucun message</p>
            <p className="text-sm text-slate-500">
              Les conversations apparaîtront ici
            </p>
          </div>
        )}

        {Array.from(groupedEntries.entries()).map(([dateKey, dateEntries]) => (
          <div key={dateKey} className="space-y-4">
            {/* Date Separator */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-xs font-medium text-slate-500 px-3 py-1 bg-slate-100 rounded-full">
                {dateKey}
              </span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            {/* Messages */}
            {dateEntries.map((entry) => {
              const roleConf = roleConfig[entry.authorRole];
              const typeConf = entryTypeConfig[entry.entryType];
              const isSystem = entry.authorRole === 'system';
              const isOwnMessage = entry.authorId === currentUserId;

              return (
                <div
                  key={entry.id}
                  className={`flex gap-3 ${
                    isSystem ? 'justify-center' : isOwnMessage ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!isSystem && !isOwnMessage && (
                    <div
                      className={`w-10 h-10 rounded-full ${roleConf.bgColor} flex items-center justify-center text-xl flex-shrink-0`}
                    >
                      {roleConf.icon}
                    </div>
                  )}

                  <div
                    className={`flex-1 ${isSystem ? 'max-w-md mx-auto' : 'max-w-xl'}`}
                  >
                    {/* Message Header */}
                    {!isSystem && (
                      <div className={`flex items-center gap-2 mb-1 ${isOwnMessage ? 'justify-end' : ''}`}>
                        {!isOwnMessage && (
                          <span className={`text-sm font-semibold ${roleConf.color}`}>
                            {entry.authorName || roleConf.label}
                          </span>
                        )}
                        <span className="text-xs text-slate-400">
                          {formatRelativeTime(entry.createdAt)}
                        </span>
                        {isOwnMessage && (
                          <span className="text-sm font-semibold text-blue-700">
                            Vous
                          </span>
                        )}
                        {entry.entryType !== 'note' && (
                          <span className="text-xs text-slate-500">
                            {typeConf.icon} {typeConf.label}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Message Bubble */}
                    <div
                      className={`
                        rounded-2xl p-4 space-y-3
                        ${
                          isSystem
                            ? 'bg-slate-100 text-slate-700 text-center text-sm italic'
                            : isOwnMessage
                            ? 'bg-blue-600 text-white'
                            : entry.entryType === 'system_alert'
                            ? 'bg-red-50 border border-red-200'
                            : entry.entryType === 'question'
                            ? 'bg-yellow-50 border border-yellow-200'
                            : entry.entryType === 'answer'
                            ? 'bg-green-50 border border-green-200'
                            : roleConf.bgColor
                        }
                      `}
                    >
                      {/* Text Content */}
                      {entry.contentText && (
                        <p className={`text-sm whitespace-pre-line leading-relaxed ${
                          isOwnMessage ? 'text-white' : 'text-slate-900'
                        }`}>
                          {entry.contentText}
                        </p>
                      )}

                      {/* State Change */}
                      {entry.contentJson &&
                        entry.entryType === 'state_change' &&
                        entry.contentJson.fromState &&
                        entry.contentJson.toState &&
                        entry.contentJson.fromState !== entry.contentJson.toState && (
                        <div className="flex items-center gap-2 text-xs font-medium">
                          <span className="px-2 py-1 bg-white rounded-full text-slate-700">
                            {entry.contentJson.fromState}
                          </span>
                          <svg
                            className="w-4 h-4 text-slate-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                          <span className="px-2 py-1 bg-white rounded-full text-slate-700">
                            {entry.contentJson.toState}
                          </span>
                        </div>
                      )}

                      {/* Media Attachments */}
                      {Array.isArray(entry.attachments) && entry.attachments.length > 0 && (
                        <div className="grid grid-cols-3 gap-2">
                          {entry.attachments.map((attachment: any, index: number) => (
                            <button
                              key={`${entry.id}-att-${index}`}
                              onClick={() =>
                                setViewerMedia({
                                  id: `${entry.id}-${index}`,
                                  type: attachment.type || 'photo',
                                  url: attachment.url,
                                  title: attachment.label || attachment.name,
                                  timestamp: new Date(entry.createdAt * 1000),
                                })
                              }
                              className="aspect-square rounded-lg bg-white border border-slate-200 hover:border-blue-400 transition-colors overflow-hidden group relative"
                            >
                              {attachment.type === 'video' ? (
                                <div className="w-full h-full flex items-center justify-center bg-slate-900">
                                  <svg
                                    className="w-8 h-8 text-white group-hover:scale-110 transition-transform"
                                    fill="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path d="M8 5v14l11-7z" />
                                  </svg>
                                </div>
                              ) : attachment.type === 'audio' ? (
                                <div className="w-full h-full flex items-center justify-center bg-blue-50">
                                  <svg
                                    className="w-6 h-6 text-blue-600"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
                                    />
                                  </svg>
                                </div>
                              ) : (
                                <Image
                                  src={attachment.url}
                                  alt={attachment.name || 'Photo'}
                                  fill
                                  sizes="(max-width: 768px) 25vw, 160px"
                                  className="object-cover group-hover:scale-105 transition-transform"
                                  unoptimized
                                />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* System message timestamp (centered) */}
                    {isSystem && (
                      <div className="text-center mt-1">
                        <span className="text-xs text-slate-400">
                          {formatRelativeTime(entry.createdAt)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        {/* Scroll to bottom indicator */}
        {!autoScroll && (
          <button
            onClick={() => {
              if (scrollRef.current) {
                scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
                setAutoScroll(true);
              }
            }}
            className="fixed bottom-24 right-8 p-3 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-all hover:scale-110"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 14l-7 7m0 0l-7-7m7 7V3"
              />
            </svg>
          </button>
        )}
      </div>

      <MediaViewer media={viewerMedia} onClose={() => setViewerMedia(null)} />
    </div>
  );
}
